import { forwardRef } from 'react';
import clsx from 'clsx';
import type { DisposalMethod, MaterialCategory, SortResult } from '@/shared/types';
import { Card } from '@/shared/ui';
import { DropoffMiniList } from '@/features/dropoff/api';
import { isNeedDescription } from '@/services/ai/mockRules';
import { isPhotoGuess } from '@/services/ai/photoGuess';

const EMOJI: Record<MaterialCategory, string> = {
  plastic: '🧴', paper: '📰', cardboard: '📦', glass: '🫙', metal: '🥫', carton: '🧃',
  electronics: '🔌', batteries: '🔋', textiles: '👕', organics: '🍌', hazardous: '☣️',
  bulky: '🛋️', 'plastic-film': '🛍️', styrofoam: '🥡', landfill: '🗑️',
};

const METHOD: Record<DisposalMethod, { label: string; cls: string }> = {
  curbside: { label: 'Curbside recycling', cls: 'bg-emerald-100 text-emerald-900' },
  dropoff: { label: 'Drop-off', cls: 'bg-sky-100 text-sky-900' },
  'special-event': { label: 'Special collection event', cls: 'bg-amber-100 text-amber-900' },
  'retailer-takeback': { label: 'Store take-back', cls: 'bg-violet-100 text-violet-900' },
  donate: { label: 'Donate', cls: 'bg-pink-100 text-pink-900' },
  compost: { label: 'Compost', cls: 'bg-lime-100 text-lime-900' },
  trash: { label: 'Trash', cls: 'bg-slate-200 text-slate-800' },
};

/** The drop-off list is matched by material category only, so it cannot say who takes propane. */
function isPropane(r: SortResult): boolean {
  return /\b(propane|butane|fuel canister|gas cylinder)\b/i.test(r.itemName);
}

const WITH_DESTINATIONS: DisposalMethod[] = ['dropoff', 'special-event', 'retailer-takeback'];

interface Props {
  result: SortResult;
  onDescribe?: () => void;
}

const SortResultCard = forwardRef<HTMLDivElement, Props>(function SortResultCard({ result, onDescribe }, ref) {
  const needInfo = isNeedDescription(result);
  const m = METHOD[result.method];
  const pct = Math.round(result.confidence * 100);

  if (needInfo) {
    return (
      <div ref={ref} tabIndex={-1} className="focus:outline-none">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">📷 Tell me what it is</h2>
          <p className="text-slate-700">{result.summary}</p>
          <ol className="list-decimal space-y-1 pl-5 text-slate-700">
            {result.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {onDescribe && (
            <button
              type="button"
              onClick={onDescribe}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              Go to Describe
            </button>
          )}
          <p className="text-xs text-slate-500">via offline guide</p>
        </Card>
      </div>
    );
  }

  return (
    <div ref={ref} tabIndex={-1} className="focus:outline-none">
      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <span aria-hidden className="text-4xl leading-none">{EMOJI[result.category]}</span>
          <div className="min-w-0">
            <h2 className="break-words text-xl font-extrabold text-slate-900">{result.itemName}</h2>
            <span className={clsx('mt-1 inline-block rounded-full px-3 py-1 text-sm font-bold', m.cls)}>
              <span className="sr-only">Disposal method: </span>
              {m.label}
            </span>
          </div>
        </div>

        <p className="text-slate-800">{result.summary}</p>

        {result.steps.length > 0 && (
          <ol className="list-decimal space-y-1 pl-5 text-slate-700">
            {result.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        )}

        {result.warnings && result.warnings.length > 0 && (
          <div role="note" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900 ring-1 ring-rose-200">
            <p className="mb-1 font-bold">⚠️ Heads up</p>
            <ul className="list-disc space-y-0.5 pl-5">
              {result.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {result.method === 'curbside' && (
          <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
            <p className="font-bold">Philly blue bin ✅</p>
            <p>Loose, not bagged. Caps on.</p>
          </div>
        )}

        {WITH_DESTINATIONS.includes(result.method) && (
          <section aria-label="Where to take it nearby">
            <h3 className="mb-2 text-sm font-bold text-slate-700">Where to take it nearby</h3>
            {isPropane(result) ? (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                Confirm that a collection event or retailer accepts propane before you go. This list can&apos;t tell which sites take cylinders.
              </p>
            ) : (
              <DropoffMiniList category={result.category} />
            )}
          </section>
        )}

        {isPhotoGuess(result) && onDescribe && (
          <button
            type="button"
            onClick={onDescribe}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            Describe it to be sure
          </button>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
            <span>Confidence: {pct}%</span>
            <span>{result.source === 'ai' ? 'via AI' : 'via offline guide'}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Confidence"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="h-2 overflow-hidden rounded-full bg-slate-200"
          >
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </Card>
    </div>
  );
});

export default SortResultCard;
