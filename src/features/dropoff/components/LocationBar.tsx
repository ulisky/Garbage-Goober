import { useState, type FormEvent } from 'react';
import { Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import type { LocationSource } from '../lib/useUserLocation';

interface LocationBarProps {
  label: string;
  source: LocationSource;
  locating: boolean;
  searching: boolean;
  error: string | null;
  onRequestGps: () => Promise<boolean>;
  onSearch: (query: string) => Promise<boolean>;
  onResetDemo: () => void;
}

export function LocationBar({
  label,
  source,
  locating,
  searching,
  error,
  onRequestGps,
  onSearch,
  onResetDemo,
}: LocationBarProps) {
  const [query, setQuery] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim() || searching) return;
    const ok = await onSearch(query);
    if (ok) setQuery('');
  }

  return (
    <div className="space-y-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-700">
          <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
          <span className="truncate">{label}</span>
        </div>

        <button
          type="button"
          onClick={() => void onRequestGps()}
          disabled={locating}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-95 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          Use my location
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a city or address"
            aria-label="Search a city or address"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>
        <button
          type="submit"
          disabled={searching || !query.trim()}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Go'}
        </button>
      </form>

      {error && (
        <div className="flex items-center justify-between gap-2 text-xs text-rose-600">
          <span>{error}</span>
          {source !== 'default' && (
            <button
              type="button"
              onClick={onResetDemo}
              className="shrink-0 font-semibold underline hover:text-rose-700"
            >
              Use Philly
            </button>
          )}
        </div>
      )}
    </div>
  );
}
