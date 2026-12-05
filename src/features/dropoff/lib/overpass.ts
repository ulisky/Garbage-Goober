import type { DropoffLocation, LatLng } from '@/shared/types';
import {
  cacheLocation,
  getCachedArea,
  makeAreaCacheKey,
  setCachedArea,
} from './cache';
import { extractAcceptedCategories } from './categoryTags';
import { haversineKm } from './geo';

const OVERPASS_ENDPOINTS = [
  { url: 'https://overpass-api.de/api/interpreter', timeoutMs: 10_000 },
  { url: 'https://overpass.private.coffee/api/interpreter', timeoutMs: 6_000 },
] as const;

interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OsmElement[];
}

const inflightAreaRequests = new Map<string, Promise<DropoffLocation[] | null>>();

export function buildOverpassQuery(center: LatLng, radiusM: number): string {
  return `[out:json][timeout:10];
(
  nwr["amenity"="recycling"](around:${radiusM},${center.lat},${center.lng});
  nwr["amenity"="waste_transfer_station"](around:${radiusM},${center.lat},${center.lng});
  nwr["shop"~"second_hand|charity"](around:${radiusM},${center.lat},${center.lng});
);
out center 80;`;
}

export function parseOsmId(
  id: string,
): { osmType: 'node' | 'way' | 'relation'; osmId: string } | null {
  const match = /^osm-(node|way|relation)-(\d+)$/.exec(id);
  if (!match) return null;
  return {
    osmType: match[1] as 'node' | 'way' | 'relation',
    osmId: match[2],
  };
}

function formatOsmAddress(tags: Record<string, string>): string | undefined {
  const streetLine = [tags['addr:housenumber'], tags['addr:street']]
    .filter(Boolean)
    .join(' ')
    .trim();
  const city = tags['addr:city']?.trim();
  if (streetLine && city) return `${streetLine}, ${city}`;
  if (streetLine) return streetLine;
  if (city) return city;
  return undefined;
}

function inferType(tags: Record<string, string>): DropoffLocation['type'] {
  if (tags.recycling_type === 'centre' || tags.amenity === 'waste_transfer_station') {
    return 'center';
  }
  if (tags.shop === 'second_hand' || tags.shop === 'charity') {
    return 'donation';
  }
  if (tags.recycling_type === 'container') {
    return 'container';
  }
  return 'container';
}

function inferName(tags: Record<string, string>, type: DropoffLocation['type']): string {
  const rawName = tags.name?.trim() || tags.operator?.trim() || tags.brand?.trim();
  if (rawName) return rawName;
  if (type === 'center') return 'Recycling center';
  if (type === 'donation') return 'Thrift & donation shop';
  return 'Recycling point';
}

export function mapOsmElement(
  el: OsmElement,
  referenceCenter?: LatLng,
): DropoffLocation | null {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  const tags = el.tags ?? {};
  const type = inferType(tags);
  const loc: DropoffLocation = {
    id: `osm-${el.type}-${el.id}`,
    name: inferName(tags, type),
    type,
    lat,
    lng,
    address: formatOsmAddress(tags),
    accepts: extractAcceptedCategories(tags),
    hours: tags.opening_hours?.trim() || undefined,
    url: tags.website?.trim() || tags['contact:website']?.trim() || undefined,
    notes: tags.description?.trim() || tags.note?.trim() || undefined,
    distanceKm: referenceCenter ? haversineKm(referenceCenter, { lat, lng }) : undefined,
    source: 'osm',
  };

  return loc;
}

async function postOverpass(query: string): Promise<OverpassResponse | null> {
  const body = `data=${encodeURIComponent(query)}`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), endpoint.timeoutMs);

    try {
      const res = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body,
        signal: controller.signal,
      });

      if (!res.ok) continue;

      const text = await res.text();
      if (!text.trim().startsWith('{')) continue;

      const parsed = JSON.parse(text) as OverpassResponse;
      if (Array.isArray(parsed.elements)) {
        return parsed;
      }
    } catch {
      // Try next mirror or fall back cleanly.
    } finally {
      window.clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Fetch OSM recycling points around a center within `radiusKm`.
 * Returns `null` if Overpass is unreachable or errors (never throws).
 */
export async function fetchOverpassArea(
  center: LatLng,
  radiusKm: number,
): Promise<DropoffLocation[] | null> {
  const cached = getCachedArea(center, radiusKm);
  if (cached) {
    return cached.map((loc) => ({
      ...loc,
      distanceKm: haversineKm(center, { lat: loc.lat, lng: loc.lng }),
    }));
  }

  const key = makeAreaCacheKey(center, radiusKm);
  const existing = inflightAreaRequests.get(key);
  if (existing) return existing;

  const task = (async (): Promise<DropoffLocation[] | null> => {
    const radiusM = Math.round(radiusKm * 1000);
    const query = buildOverpassQuery(center, radiusM);
    const json = await postOverpass(query);
    if (!json || !Array.isArray(json.elements)) return null;

    const seen = new Set<string>();
    const mapped: DropoffLocation[] = [];

    for (const el of json.elements) {
      const loc = mapOsmElement(el, center);
      if (!loc || seen.has(loc.id)) continue;
      seen.add(loc.id);
      mapped.push(loc);
    }

    setCachedArea(center, radiusKm, mapped);
    return mapped;
  })();

  inflightAreaRequests.set(key, task);
  try {
    return await task;
  } finally {
    inflightAreaRequests.delete(key);
  }
}

/** Fetch a single OSM element by its `osm-<type>-<id>` identifier on cache miss. Never throws. */
export async function fetchOverpassElement(
  id: string,
  referenceCenter?: LatLng,
): Promise<DropoffLocation | undefined> {
  const parsed = parseOsmId(id);
  if (!parsed) return undefined;

  const query = `[out:json][timeout:10];${parsed.osmType}(${parsed.osmId});out center 1;`;
  const json = await postOverpass(query);
  const el = json?.elements?.[0];
  if (!el) return undefined;

  const mapped = mapOsmElement(el, referenceCenter);
  if (!mapped) return undefined;

  cacheLocation(mapped);
  return mapped;
}
