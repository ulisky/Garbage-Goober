import { useEffect } from 'react';
import { create } from 'zustand';
import type { LatLng } from '@/shared/types';
import { DEFAULT_CENTER, geocodePlace, getBrowserLocation } from './geo';

export type LocationSource = 'gps' | 'search' | 'default';

interface StoredLocation {
  coords: LatLng;
  source: LocationSource;
  label: string;
}

const STORAGE_KEY = 'ecoquest-dropoff-location-v1';

const DEFAULT_LOCATION: StoredLocation = {
  coords: DEFAULT_CENTER,
  source: 'default',
  label: 'Demo city: Philadelphia',
};

function loadStoredLocation(): StoredLocation | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLocation>;
    if (
      parsed.coords &&
      typeof parsed.coords.lat === 'number' &&
      typeof parsed.coords.lng === 'number' &&
      typeof parsed.label === 'string' &&
      (parsed.source === 'gps' || parsed.source === 'search' || parsed.source === 'default')
    ) {
      return {
        coords: { lat: parsed.coords.lat, lng: parsed.coords.lng },
        source: parsed.source,
        label: parsed.label,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function persistLocation(loc: StoredLocation): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

interface UserLocationState extends StoredLocation {
  locating: boolean;
  searching: boolean;
  error: string | null;
  initialized: boolean;
  initAutoGps: () => void;
  requestGps: () => Promise<boolean>;
  searchPlace: (query: string) => Promise<boolean>;
  resetToDemoCity: () => void;
  clearError: () => void;
}

const initialStored = loadStoredLocation();

const useLocationStore = create<UserLocationState>((set, get) => ({
  ...(initialStored ?? DEFAULT_LOCATION),
  locating: false,
  searching: false,
  error: null,
  initialized: Boolean(initialStored),

  initAutoGps: () => {
    if (get().initialized) return;
    set({ initialized: true, locating: true, error: null });

    void getBrowserLocation(5000).then((coords) => {
      // Only overwrite if user hasn't already picked another location while GPS resolved.
      const current = get();
      if (coords && current.source === 'default') {
        const next: StoredLocation = {
          coords,
          source: 'gps',
          label: 'Near you',
        };
        persistLocation(next);
        set({ ...next, locating: false, error: null });
      } else {
        set({ locating: false });
      }
    });
  },

  requestGps: async () => {
    set({ locating: true, error: null });
    const coords = await getBrowserLocation(5000);
    if (!coords) {
      set({
        locating: false,
        error: 'Location access unavailable. Search a city or use Philadelphia.',
      });
      return false;
    }
    const next: StoredLocation = {
      coords,
      source: 'gps',
      label: 'Near you',
    };
    persistLocation(next);
    set({ ...next, locating: false, initialized: true, error: null });
    return true;
  },

  searchPlace: async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return false;

    set({ searching: true, error: null });
    const result = await geocodePlace(trimmed);
    if (!result) {
      set({
        searching: false,
        error: `Couldn't find "${trimmed}". Try a city name or ZIP code.`,
      });
      return false;
    }

    const next: StoredLocation = {
      coords: result.coords,
      source: 'search',
      label: `Near ${result.label}`,
    };
    persistLocation(next);
    set({ ...next, searching: false, initialized: true, error: null });
    return true;
  },

  resetToDemoCity: () => {
    persistLocation(DEFAULT_LOCATION);
    set({
      ...DEFAULT_LOCATION,
      locating: false,
      searching: false,
      initialized: true,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));

/** Read the currently resolved map center synchronously (used as default in findDropoffs). */
export function getCurrentCenter(): LatLng {
  return useLocationStore.getState().coords;
}

/**
 * Shared user location hook:
 * 1) saved localStorage location (if previously set)
 * 2) browser geolocation (5s timeout)
 * 3) typed city/address via Nominatim
 * 4) demo city fallback: Philadelphia
 */
export function useUserLocation() {
  const coords = useLocationStore((s) => s.coords);
  const source = useLocationStore((s) => s.source);
  const label = useLocationStore((s) => s.label);
  const locating = useLocationStore((s) => s.locating);
  const searching = useLocationStore((s) => s.searching);
  const error = useLocationStore((s) => s.error);
  const initAutoGps = useLocationStore((s) => s.initAutoGps);
  const requestGps = useLocationStore((s) => s.requestGps);
  const searchPlace = useLocationStore((s) => s.searchPlace);
  const resetToDemoCity = useLocationStore((s) => s.resetToDemoCity);
  const clearError = useLocationStore((s) => s.clearError);

  useEffect(() => {
    initAutoGps();
  }, [initAutoGps]);

  return {
    coords,
    source,
    label,
    locating,
    searching,
    error,
    requestGps,
    searchPlace,
    resetToDemoCity,
    clearError,
  };
}
