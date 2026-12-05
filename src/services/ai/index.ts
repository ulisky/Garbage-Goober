import type { SortInput, SortResult } from '@/shared/types';
import { mockClassify } from './mockRules';
import { guessFromPhoto, photoGuessResult } from './photoGuess';
import { normalizeResult } from './normalize';
import { callAnthropic, callOpenAI } from './providers';
import { getUserKey, setAiFailure } from './userKey';

const TIMEOUT_MS = 12_000;

type Provider = 'openai' | 'anthropic';
interface Config {
  provider: Provider;
  apiKey: string;
  model?: string;
}

/** Remote provider config, or null when AI is off. A key the user connected in the page wins over the build env. */
function readConfig(): Config | null {
  const user = getUserKey();
  if (user) return { provider: user.provider, apiKey: user.apiKey };
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const provider = (env.VITE_AI_PROVIDER ?? '').trim().toLowerCase();
  const apiKey = (env.VITE_AI_KEY ?? '').trim();
  const model = (env.VITE_AI_MODEL ?? '').trim();
  if ((provider !== 'openai' && provider !== 'anthropic') || !apiKey) return null;
  return { provider, apiKey, model: model || undefined };
}

export function isAiEnabled(): boolean {
  return readConfig() !== null;
}

/** Offline answer. Photo-only input gets the experimental color guess, else the "describe it" prompt. */
async function offlineClassify(input: SortInput): Promise<Omit<SortResult, 'source'>> {
  if (!input?.text?.trim() && input?.imageDataUrl) {
    const guess = await guessFromPhoto(input.imageDataUrl);
    if (guess) return photoGuessResult(guess);
  }
  return mockClassify(input ?? {});
}

/** NEVER throws. Falls back to the offline rules on any failure. */
export async function classifyItem(input: SortInput): Promise<SortResult> {
  const cfg = readConfig();
  try {
    const hasInput = Boolean(input?.text?.trim() || input?.imageDataUrl);
    if (cfg && hasInput) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS); // one deadline: fetch + body decoding
      try {
        const call = { apiKey: cfg.apiKey, model: cfg.model, signal: ctrl.signal };
        const raw = cfg.provider === 'openai' ? await callOpenAI(input, call) : await callAnthropic(input, call);
        const normalized = normalizeResult(raw);
        if (normalized) {
          setAiFailure(null);
          return { ...normalized, source: 'ai' };
        }
        setAiFailure('other');
      } finally {
        clearTimeout(timer);
      }
    }
  } catch (e) {
    // network, timeout, HTTP, parse or shape error: fall through to offline rules
    if (cfg) setAiFailure(/^HTTP (401|403)$/.test(e instanceof Error ? e.message : '') ? 'auth' : 'other');
  }
  try {
    return { ...(await offlineClassify(input)), source: 'mock' };
  } catch {
    return { ...mockClassify({}), source: 'mock' };
  }
}
