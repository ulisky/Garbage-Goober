import type { LatLng } from '@/shared/types';

/** Demo / default city center (Philadelphia). */
export const PHILADELPHIA_CENTER: LatLng = { lat: 39.9526, lng: -75.1652 };
export const DEFAULT_CENTER: LatLng = PHILADELPHIA_CENTER;

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Great-circle distance between two coordinates in kilometers. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistance(km?: number): string {
  if (km == null || Number.isNaN(km)) return '';
  if (km < 0.1) return '< 100 m';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

/** Attempt browser geolocation with a strict timeout. Never throws. */
export function getBrowserLocation(timeoutMs = 5000): Promise<LatLng | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }

    let settled = false;
    const finish = (value: LatLng | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs + 250);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        finish({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => finish(null),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    );
  });
}

interface NominatimItem {
  lat: string;
  lon: string;
  display_name?: string;
}

export interface GeocodedPlace {
  coords: LatLng;
  label: string;
}

/** Geocode a city or address with OpenStreetMap Nominatim (call only on submit). Never throws. */
export async function geocodePlace(query: string): Promise<GeocodedPlace | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const items = (await res.json()) as NominatimItem[];
    const first = items[0];
    if (!first) return null;

    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const parts = (first.display_name ?? trimmed)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const label = parts.slice(0, 2).join(', ') || trimmed;

    return { coords: { lat, lng }, label };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}
