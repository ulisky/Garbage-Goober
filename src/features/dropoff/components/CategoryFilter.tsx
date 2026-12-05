import clsx from 'clsx';
import type { MaterialCategory } from '@/shared/types';
import { CATEGORY_META, FILTER_CATEGORIES } from '../lib/categoryTags';

interface CategoryFilterProps {
  selected?: MaterialCategory;
  onChange: (category?: MaterialCategory) => void;
}

export function CategoryFilter({ selected, onChange }: CategoryFilterProps) {
  // If linked from Sort with a category outside the primary 8 chips, include it so it stays visible.
  const categories: MaterialCategory[] =
    selected && !FILTER_CATEGORIES.includes(selected)
      ? [selected, ...FILTER_CATEGORIES]
      : [...FILTER_CATEGORIES];

  return (
    <div
      role="tablist"
      aria-label="Filter by material"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={!selected}
        onClick={() => onChange(undefined)}
        className={clsx(
          'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95',
          !selected
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
        )}
      >
        All
      </button>

      {categories.map((cat) => {
        const meta = CATEGORY_META[cat];
        const active = selected === cat;
        return (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(active ? undefined : cat)}
            className={clsx(
              'inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95',
              active
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
            )}
          >
            <span>{meta.emoji}</span>
            <span>{meta.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
