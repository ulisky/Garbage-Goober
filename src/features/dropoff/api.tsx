import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { DropoffLocation, DropoffQuery, LatLng, MaterialCategory } from '@/shared/types';
import seedPhiladelphiaRaw from './data/seed-philadelphia.json';
import { DropoffCard } from './components/DropoffCard';
import { cacheLocations, getCachedLocation } from './lib/cache';
import { haversineKm, PHILADELPHIA_CENTER } from './lib/geo';
import { fetchOverpassArea, fetchOverpassElement } from './lib/overpass';
import { makeSampleSpots } from './lib/samples';
import { getCurrentCenter, useUserLocation } from './lib/useUserLocation';

const SEED_PHILADELPHIA = seedPhiladelphiaRaw as DropoffLocation[];
const PHILLY_MERGE_RADIUS_KM = 30;
const DEDUP_DISTANCE_KM = 0.1; // 100 m

function getPhillySeedSpots(center: LatLng): DropoffLocation[] {
  const spots = SEED_PHILADELPHIA.map((loc) => ({
    ...loc,
    accepts: [...loc.accepts],
    distanceKm: haversineKm(center, { lat: loc.lat, lng: loc.lng }),
  }));
  cacheLocations(spots);
  return spots;
}

function mergePhillySeed(osmSpots: DropoffLocation[], center: LatLng): DropoffLocation[] {
  const seedSpots = getPhillySeedSpots(center);
  const filteredOsm = osmSpots.filter(
    (osm) =>
      !seedSpots.some(
        (seed) =>
          haversineKm({ lat: osm.lat, lng: osm.lng }, { lat: seed.lat, lng: seed.lng }) <=
          DEDUP_DISTANCE_KM,
      ),
  );
  return [...seedSpots, ...filteredOsm];
}

function filterAndSort(
  locations: DropoffLocation[],
  center: LatLng,
  category?: MaterialCategory,
): DropoffLocation[] {
  const matching = category
    ? locations.filter((loc) => loc.accepts.includes(category))
    : locations;

  return matching
    .map((loc) => ({
      ...loc,
      distanceKm: loc.distanceKm ?? haversineKm(center, { lat: loc.lat, lng: loc.lng }),
    }))
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
}

function applyLimit(locations: DropoffLocation[], limit?: number): DropoffLocation[] {
  return limit != null && limit > 0 ? locations.slice(0, limit) : locations;
}

/**
 * Find recycling / drop-off locations near a center, sorted by distance.
 * Uses OpenStreetMap (Overpass API) with Philadelphia seed merge & offline sample fallback.
 * Never throws.
 */
export async function findDropoffs(q: DropoffQuery = {}): Promise<DropoffLocation[]> {
  const center = q.center ?? getCurrentCenter();
  const radiusKm = q.radiusKm ?? 8;
  const nearPhilly = haversineKm(center, PHILADELPHIA_CENTER) <= PHILLY_MERGE_RADIUS_KM;

  try {
    let osmSpots = await fetchOverpassArea(center, radiusKm);

    if (osmSpots !== null) {
      let combined = nearPhilly ? mergePhillySeed(osmSpots, center) : osmSpots;
      let results = filterAndSort(combined, center, q.category);

      // Spec: default radius 8 km; if fewer than 3 results for a category, retry once at 20 km.
      if (q.category && results.length < 3 && radiusKm < 20) {
        const widerOsm = await fetchOverpassArea(center, 20);
        if (widerOsm !== null) {
          osmSpots = widerOsm;
          combined = nearPhilly ? mergePhillySeed(widerOsm, center) : widerOsm;
          results = filterAndSort(combined, center, q.category);
        }
      }

      if (results.length > 0) {
        cacheLocations(results);
        return applyLimit(results, q.limit);
      }

      // Zero OSM results for this query: fall back to sample spots filtered the same way.
      const fallbackSamples = filterAndSort(makeSampleSpots(center), center, q.category);
      cacheLocations(fallbackSamples);
      return applyLimit(fallbackSamples, q.limit);
    }

    // Overpass failed / offline: prefer Philly seed centers when near Philly, else sample spots.
    if (nearPhilly) {
      const phillyResults = filterAndSort(getPhillySeedSpots(center), center, q.category);
      if (phillyResults.length > 0) {
        return applyLimit(phillyResults, q.limit);
      }
    }

    const offlineSamples = filterAndSort(makeSampleSpots(center), center, q.category);
    cacheLocations(offlineSamples);
    return applyLimit(offlineSamples, q.limit);
  } catch {
    const emergency = filterAndSort(
      nearPhilly ? getPhillySeedSpots(center) : makeSampleSpots(center),
      center,
      q.category,
    );
    return applyLimit(emergency, q.limit);
  }
}

/**
 * Look up a single drop-off location by ID (cache -> seed/sample -> single Overpass element).
 * Never throws.
 */
export async function getDropoff(id: string): Promise<DropoffLocation | undefined> {
  if (!id) return undefined;

  const cached = getCachedLocation(id);
  if (cached) return cached;

  const center = getCurrentCenter();

  if (id.startsWith('seed-')) {
    return getPhillySeedSpots(center).find((loc) => loc.id === id);
  }

  if (id.startsWith('sample-')) {
    return makeSampleSpots(center).find((loc) => loc.id === id);
  }

  try {
    return await fetchOverpassElement(id, center);
  } catch {
    return undefined;
  }
}

/**
 * Compact drop-off list embedded by P3 inside Sort results.
 * Handles location and loading itself; renders no outer page header or padding.
 */
export function DropoffMiniList({
  category,
  limit = 2,
}: {
  category: MaterialCategory;
  limit?: number;
}) {
  const { coords } = useUserLocation();
  const { lat, lng } = coords;
  const [locations, setLocations] = useState<DropoffLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    void findDropoffs({ category, center: { lat, lng }, limit }).then((res) => {
      if (cancelled) return;
      setLocations(res);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [category, lat, lng, limit]);

  const mapUrl = `/dropoff?category=${encodeURIComponent(category)}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          📍 Nearby drop-off spots
        </p>
        <Link
          to={mapUrl}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <span>See all on map</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading nearby drop-offs">
          {Array.from({ length: Math.min(limit, 2) }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-2xl bg-slate-100 ring-1 ring-slate-100"
            />
          ))}
        </div>
      ) : locations.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 ring-1 ring-slate-100">
          No special drop-off spots tagged nearby for this material.{' '}
          <Link to={mapUrl} className="font-semibold text-emerald-700 underline">
            Browse the map
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {locations.map((loc) => (
            <DropoffCard key={loc.id} location={loc} compact />
          ))}
        </div>
      )}
    </div>
  );
}
