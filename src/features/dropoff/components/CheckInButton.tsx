import { useState } from 'react';
import { CheckCircle2, MapPin } from 'lucide-react';
import clsx from 'clsx';
import { awardPoints } from '@/game';
import type { DropoffLocation, MaterialCategory } from '@/shared/types';
import { Button, Card } from '@/shared/ui';
import { CATEGORY_META, FILTER_CATEGORIES } from '../lib/categoryTags';

const CHECKIN_STORAGE_KEY = 'ecoquest-dropoff-checkins-v1';

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hasCheckedInToday(locationId: string): boolean {
  try {
    const raw = window.localStorage.getItem(CHECKIN_STORAGE_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[locationId] === todayKey();
  } catch {
    return false;
  }
}

function recordCheckInToday(locationId: string): void {
  try {
    const raw = window.localStorage.getItem(CHECKIN_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[locationId] = todayKey();
    window.localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors.
  }
}

interface CheckInButtonProps {
  location: DropoffLocation;
  defaultCategory?: MaterialCategory;
}

export function CheckInButton({ location, defaultCategory }: CheckInButtonProps) {
  const choices: MaterialCategory[] =
    location.accepts.length > 0 ? location.accepts : [...FILTER_CATEGORIES];

  const [checkedIn, setCheckedIn] = useState(() => hasCheckedInToday(location.id));
  const [picking, setPicking] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory>(
    defaultCategory && choices.includes(defaultCategory) ? defaultCategory : choices[0],
  );
  const [earnedPoints, setEarnedPoints] = useState<number | null>(null);

  function handleConfirm() {
    const result = awardPoints('DROPOFF_CHECKIN', {
      refId: location.id,
      label: `Dropped off at ${location.name}`,
      category: selectedCategory,
    });
    recordCheckInToday(location.id);
    setEarnedPoints(result.awarded);
    setCheckedIn(true);
    setPicking(false);
  }

  if (checkedIn) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3.5 text-emerald-800 ring-1 ring-emerald-200">
        <div className="flex items-center gap-2 font-bold">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>✓ Checked in today</span>
        </div>
        <span className="text-xs font-semibold text-emerald-700">
          {earnedPoints && earnedPoints > 0 ? `+${earnedPoints} ⭐ earned` : 'Nice work!'}
        </span>
      </div>
    );
  }

  if (!picking) {
    return (
      <Button
        type="button"
        variant="primary"
        onClick={() => setPicking(true)}
        className="w-full py-3.5 text-base shadow-sm"
      >
        <MapPin className="h-5 w-5" />
        <span>I dropped stuff off here</span>
        <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-bold">+50 ⭐</span>
      </Button>
    );
  }

  return (
    <Card className="space-y-3 bg-emerald-50/70 ring-emerald-200">
      <div>
        <p className="text-sm font-bold text-slate-900">What did you drop off?</p>
        <p className="text-xs text-slate-500">Pick a material to earn +50 pts and badge progress.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {choices.map((cat) => {
          const meta = CATEGORY_META[cat];
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={clsx(
                'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95',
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

      <div className="flex gap-2">
        <Button type="button" variant="primary" onClick={handleConfirm} className="flex-1">
          Confirm check-in (+50 ⭐)
        </Button>
        <Button type="button" variant="ghost" onClick={() => setPicking(false)}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
