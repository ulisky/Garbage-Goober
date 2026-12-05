import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import clsx from 'clsx';
import type { SortInput, SortResult } from '@/shared/types';
import { Card, PageHeader, Pill } from '@/shared/ui';
import { awardPoints } from '@/game';
import { classifyItem, isAiEnabled } from '@/services/ai';
import { isNeedDescription } from '@/services/ai/mockRules';
import { isPhotoGuess } from '@/services/ai/photoGuess';
import { getAiConfigVersion, subscribeAiConfig } from '@/services/ai/userKey';
import ConnectKey from './components/ConnectKey';
import DescribeInput from './components/DescribeInput';
import ExampleChips from './components/ExampleChips';
import PhotoInput from './components/PhotoInput';
import SortResultCard from './components/SortResultCard';

type Tab = 'describe' | 'snap';
type Modality = 'text' | 'photo';
interface Entry {
  id: number;
  modality: Modality;
  result: SortResult;
}

const MAX_RECENT = 5;
/** Keep the loading state (and the in-flight guard) up briefly so instant offline answers can't be double-tapped. */
const MIN_BUSY_MS = 500;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const TABS: { id: Tab; label: string }[] = [
  { id: 'describe', label: 'Describe' },
  { id: 'snap', label: 'Snap' },
];

export default function SortPage() {
  const [tab, setTab] = useState<Tab>('describe');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState<Entry | null>(null);
  const [recent, setRecent] = useState<Entry[]>([]);

  const inFlight = useRef(false); // synchronous guard against rapid double taps
  const latest = useRef(0); // only the newest request may touch state
  const nextId = useRef(1);
  const resultRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ describe: null, snap: null });

  useEffect(() => {
    return () => {
      latest.current = -1; // ignore any completion after unmount
    };
  }, []);

  useEffect(() => {
    if (current) resultRef.current?.focus();
  }, [current]);

  /** The one submission path. Snapshots the input, blocks duplicates, awards points exactly once. */
  const submit = useCallback(async (input: SortInput, modality: Modality) => {
    if (inFlight.current) return;
    inFlight.current = true;
    const mine = ++latest.current;
    setBusy(true);
    try {
      const [result] = await Promise.all([classifyItem(input), sleep(MIN_BUSY_MS)]);
      if (latest.current !== mine) return;
      const entry: Entry = { id: nextId.current++, modality, result };
      setCurrent(entry);
      setRecent((r) => [entry, ...r].slice(0, MAX_RECENT));
      // One attempt per completed submission (an unidentified photo or an offline photo guess earns nothing). Repeat-item policy (daily de-dup) belongs to P5's engine.
      if (!isNeedDescription(result) && !isPhotoGuess(result)) {
        try {
          awardPoints(modality === 'photo' ? 'PHOTO_SORT' : 'SORT_ITEM', {
            refId: result.itemName,
            label: `${modality === 'photo' ? 'Photo-sorted' : 'Sorted'} ${result.itemName}`,
            category: result.category,
          });
        } catch {
          // a points problem must never hide the result
        }
      }
    } finally {
      inFlight.current = false;
      if (latest.current === mine) setBusy(false);
    }
  }, []);

  const submitText = (value: string) => {
    const t = value.trim();
    if (t) void submit({ text: t }, 'text');
  };

  function onTabKey(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next: Tab = e.key === 'ArrowLeft' || e.key === 'Home' ? 'describe' : 'snap';
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  useSyncExternalStore(subscribeAiConfig, getAiConfigVersion); // re-render when a key is connected or removed
  const ai = isAiEnabled();

  return (
    <div className="space-y-4 pb-4">
      <PageHeader
        title="What's this trash?"
        subtitle="Describe it or snap a photo."
        right={<Pill color={ai ? 'emerald' : 'slate'}>{ai ? 'AI on ✨' : 'Offline mode'}</Pill>}
      />

      <Card className="space-y-4">
        <div role="tablist" aria-label="How do you want to sort?" onKeyDown={onTabKey} className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              type="button"
              onClick={() => setTab(t.id)}
              className={clsx(
                'rounded-lg px-3 py-2 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600',
                tab === t.id ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Both panels stay mounted so a tab switch never loses the typed text or chosen photo. */}
        <div role="tabpanel" id="panel-describe" aria-labelledby="tab-describe" hidden={tab !== 'describe'} className="space-y-4">
          <DescribeInput value={text} onChange={setText} onSubmit={() => submitText(text)} disabled={busy} />
          <ExampleChips
            disabled={busy}
            onPick={(t) => {
              setText(t);
              submitText(t);
            }}
          />
        </div>
        <div role="tabpanel" id="panel-snap" aria-labelledby="tab-snap" hidden={tab !== 'snap'}>
          <PhotoInput
            dataUrl={photo}
            onChange={setPhoto}
            onSubmit={() => photo && void submit({ imageDataUrl: photo }, 'photo')}
            disabled={busy}
          />
        </div>
      </Card>

      <ConnectKey />

      {busy && (
        <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 p-3 text-center font-medium text-emerald-800">
          Consulting the recycling oracle... ♻️
        </p>
      )}

      {current && !busy && (
        <SortResultCard
          key={current.id}
          ref={resultRef}
          result={current.result}
          onDescribe={() => {
            setTab('describe');
          }}
        />
      )}

      {recent.length > 0 && (
        <section aria-label="Recently sorted">
          <h2 className="mb-2 text-sm font-bold text-slate-700">Recently sorted</h2>
          <ul className="space-y-2">
            {recent.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setCurrent(e)}
                  className="w-full rounded-xl bg-white p-3 text-left text-sm shadow-sm ring-1 ring-slate-100 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <span className="font-semibold text-slate-900">{e.result.itemName}</span>
                  <span className="text-slate-500"> · {e.result.method.replace('-', ' ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
