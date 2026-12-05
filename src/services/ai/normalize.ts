import type { SortResult } from '@/shared/types';
import { CATEGORIES, METHODS } from './prompt';

const DEFAULT_CONFIDENCE = 0.5;

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}
function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter(Boolean) : [];
}

/**
 * Coerce unknown LLM JSON into a SortResult (without `source`).
 * Returns null when the value has no meaningful classification content, so the caller falls back.
 */
export function normalizeResult(raw: unknown): Omit<SortResult, 'source'> | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;

  const itemName = str(o.itemName);
  const summary = str(o.summary);
  const steps = strList(o.steps);
  if (!itemName && !summary && steps.length === 0) return null;

  const category = (CATEGORIES as readonly string[]).includes(str(o.category))
    ? (str(o.category) as SortResult['category'])
    : 'landfill';
  const method = (METHODS as readonly string[]).includes(str(o.method))
    ? (str(o.method) as SortResult['method'])
    : 'trash';

  const c = typeof o.confidence === 'number' && Number.isFinite(o.confidence) ? o.confidence : DEFAULT_CONFIDENCE;
  const confidence = Math.min(1, Math.max(0, c));

  const warnings = strList(o.warnings);
  return {
    itemName: itemName || 'Item',
    category,
    method,
    confidence,
    summary,
    steps,
    ...(warnings.length ? { warnings } : {}),
  };
}
