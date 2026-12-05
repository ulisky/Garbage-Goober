import type { DropoffLocation, LatLng } from '@/shared/types';

const locationCache = new Map<string, DropoffLocation>();

interface AreaCacheEntry {
  locations: DropoffLocation[];
  cachedAt: number;
}

const AREA_TTL_MS = 5 * 60 * 1000;
const areaCache = new Map<string, AreaCacheEntry>();

export function cacheLocation(loc: DropoffLocation): void {
  locationCache.set(loc.id, loc);
}

export function cacheLocations(locs: readonly DropoffLocation[]): void {
  for (const loc of locs) {
    locationCache.set(loc.id, loc);
  }
}

export function getCachedLocation(id: string): DropoffLocation | undefined {
  return locationCache.get(id);
}

export function makeAreaCacheKey(center: LatLng, radiusKm: number): string {
  // Round to ~110m so nearby/repeated filter taps reuse the Overpass response.
  return `${center.lat.toFixed(3)},${center.lng.toFixed(3)}:${radiusKm}`;
}

export function getCachedArea(center: LatLng, radiusKm: number): DropoffLocation[] | undefined {
  const key = makeAreaCacheKey(center, radiusKm);
  const entry = areaCache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.cachedAt > AREA_TTL_MS) {
    areaCache.delete(key);
    return undefined;
  }
  return entry.locations;
}

export function setCachedArea(
  center: LatLng,
  radiusKm: number,
  locations: DropoffLocation[],
): void {
  const key = makeAreaCacheKey(center, radiusKm);
  areaCache.set(key, { locations, cachedAt: Date.now() });
  cacheLocations(locations);
}
