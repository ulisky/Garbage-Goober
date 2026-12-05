import { Link } from 'react-router-dom';
import { ChevronRight, Clock } from 'lucide-react';
import clsx from 'clsx';
import type { DropoffLocation } from '@/shared/types';
import { Pill } from '@/shared/ui';
import { CATEGORY_META, DROPOFF_TYPE_META } from '../lib/categoryTags';
import { formatDistance } from '../lib/geo';

interface DropoffCardProps {
  location: DropoffLocation;
  compact?: boolean;
}

export function DropoffCard({ location, compact = false }: DropoffCardProps) {
  const typeMeta = DROPOFF_TYPE_META[location.type];
  const distanceText = formatDistance(location.distanceKm);
  const isSampleSpot = location.id.startsWith('sample-');
  const shownCategories = location.accepts.slice(0, compact ? 4 : 6);
  const overflowCount = Math.max(0, location.accepts.length - shownCategories.length);

  return (
    <Link
      to={`/dropoff/${encodeURIComponent(location.id)}`}
      className={clsx(
        'flex items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition hover:ring-emerald-200 active:scale-[0.99]',
        compact ? 'p-3' : 'p-3.5',
      )}
    >
      <div
        className={clsx(
          'flex shrink-0 items-center justify-center rounded-xl text-xl',
          compact ? 'h-10 w-10 text-lg' : 'h-12 w-12',
          location.type === 'center' && 'bg-emerald-100',
          location.type === 'container' && 'bg-sky-100',
          location.type === 'donation' && 'bg-rose-100',
          location.type === 'retailer' && 'bg-amber-100',
          location.type === 'event' && 'bg-violet-100',
        )}
        aria-hidden="true"
      >
        {typeMeta.emoji}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className={clsx('truncate font-bold text-slate-900', compact ? 'text-sm' : 'text-[15px]')}>
            {location.name}
          </p>
          {distanceText && (
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              {distanceText}
            </span>
          )}
        </div>

        {!compact && location.address && (
          <p className="truncate text-xs text-slate-500">{location.address}</p>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {shownCategories.length > 0 && (
            <span className="inline-flex items-center gap-1 text-sm leading-none" aria-label="Accepted materials">
              {shownCategories.map((cat) => (
                <span key={cat} title={CATEGORY_META[cat].label}>
                  {CATEGORY_META[cat].emoji}
                </span>
              ))}
              {overflowCount > 0 && (
                <span className="text-[11px] font-semibold text-slate-400">+{overflowCount}</span>
              )}
            </span>
          )}

          {location.hours && (
            <span className="inline-flex items-center gap-1 truncate text-xs text-slate-500">
              <Clock className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate">{location.hours}</span>
            </span>
          )}

          {isSampleSpot && <Pill color="amber">Sample</Pill>}
        </div>
      </div>

      <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
    </Link>
  );
}
