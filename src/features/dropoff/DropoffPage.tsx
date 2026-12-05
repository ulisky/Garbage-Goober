import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, Loader2 } from 'lucide-react';
import type { DropoffLocation, MaterialCategory } from '@/shared/types';
import { LOCAL_RULES_DISCLAIMER } from '@/shared/rules';
import { Button, Card, PageHeader } from '@/shared/ui';
import { findDropoffs } from './api';
import { CategoryFilter } from './components/CategoryFilter';
import { DropoffCard } from './components/DropoffCard';
import { DropoffMap } from './components/DropoffMap';
import { LocationBar } from './components/LocationBar';
import { CATEGORY_META, isMaterialCategory } from './lib/categoryTags';
import { useUserLocation } from './lib/useUserLocation';

export default function DropoffPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCategory = searchParams.get('category');
  const selectedCategory: MaterialCategory | undefined = isMaterialCategory(rawCategory)
    ? rawCategory
    : undefined;

  const {
    coords,
    source,
    label,
    locating,
    searching,
    error,
    requestGps,
    searchPlace,
    resetToDemoCity,
  } = useUserLocation();

  const [locations, setLocations] = useState<DropoffLocation[]>([]);
  const [loading, setLoading] = useState(true);

  const { lat, lng } = coords;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    void findDropoffs({
      category: selectedCategory,
      center: { lat, lng },
    }).then((results) => {
      if (cancelled) return;
      setLocations(results);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, lat, lng]);

  function handleCategoryChange(next?: MaterialCategory) {
    const params = new URLSearchParams(searchParams);
    if (next) {
      params.set('category', next);
    } else {
      params.delete('category');
    }
    setSearchParams(params, { replace: true });
  }

  const allFallback = locations.length > 0 && locations.every((loc) => loc.source === 'sample');
  const hasGeneratedSamples = locations.some((loc) => loc.id.startsWith('sample-'));

  return (
    <div className="space-y-4">
      <PageHeader title="Drop it off right" subtitle="Recycling spots near you" />

      <LocationBar
        label={label}
        source={source}
        locating={locating}
        searching={searching}
        error={error}
        onRequestGps={requestGps}
        onSearch={searchPlace}
        onResetDemo={resetToDemoCity}
      />

      <CategoryFilter selected={selectedCategory} onChange={handleCategoryChange} />

      <DropoffMap
        center={coords}
        locations={locations}
        userLocation={coords}
        userLabel={label}
        zoom={12}
      />

      {!loading && allFallback && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 ring-1 ring-amber-200/70">
          <Info className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {hasGeneratedSamples
              ? 'Showing sample data (offline or no tagged OpenStreetMap spots nearby).'
              : 'Showing demo data for Philadelphia (offline fallback).'}
          </span>
        </div>
      )}

      <section className="space-y-2.5" aria-label="Nearby drop-off locations">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            {selectedCategory
              ? `${CATEGORY_META[selectedCategory].emoji} ${CATEGORY_META[selectedCategory].label}`
              : 'All nearby spots'}
          </h2>
          {loading ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Searching…
            </span>
          ) : (
            <span className="text-xs font-semibold text-slate-400">
              {locations.length} {locations.length === 1 ? 'spot' : 'spots'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-2.5" aria-busy="true">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-100"
              >
                <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : locations.length === 0 ? (
          <Card className="space-y-3 py-8 text-center">
            <div className="text-3xl">🗺️</div>
            <p className="text-sm font-semibold text-slate-700">
              Nothing tagged nearby for this material. Try a bigger area or check your city&apos;s
              website.
            </p>
            {selectedCategory && (
              <div>
                <Button variant="secondary" onClick={() => handleCategoryChange(undefined)}>
                  Show all nearby spots
                </Button>
              </div>
            )}
          </Card>
        ) : (
          <div className="space-y-2.5">
            {locations.map((loc) => (
              <DropoffCard key={loc.id} location={loc} />
            ))}
          </div>
        )}
      </section>

      <p className="pb-2 text-center text-xs text-slate-400">{LOCAL_RULES_DISCLAIMER}</p>
    </div>
  );
}
