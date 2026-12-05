/**
 * Bring-your-own-key: lets a user connect their OWN provider key so they pay their own usage.
 * The key lives only in this browser (sessionStorage by default, localStorage if the user opts to
 * remember it) and is sent only to the chosen provider's API. It is never logged, never rendered in
 * full, and never part of the build.
 */
export type KeyProvider = 'openai' | 'anthropic';

export interface UserKey {
  provider: KeyProvider;
  apiKey: string;
  remembered: boolean;
}

export type AiFailure = 'auth' | 'other' | null;

const STORAGE_KEY = 'p3.ai.userKey';

function stores(): Storage[] {
  try {
    return [window.sessionStorage, window.localStorage];
  } catch {
    return [];
  }
}

export function getUserKey(): UserKey | null {
  for (const store of stores()) {
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) continue;
      const o = JSON.parse(raw) as Partial<UserKey>;
      if ((o.provider === 'openai' || o.provider === 'anthropic') && typeof o.apiKey === 'string' && o.apiKey.trim()) {
        return { provider: o.provider, apiKey: o.apiKey.trim(), remembered: store === window.localStorage };
      }
    } catch {
      // ignore corrupt entries
    }
  }
  return null;
}

/** Returns an error message, or null when the key looks usable. Does not call the network. */
export function validateKey(provider: KeyProvider, apiKey: string): string | null {
  const k = apiKey.trim();
  if (!k) return 'Paste your API key first.';
  if (/\s/.test(k)) return 'A key has no spaces or line breaks. Check what you pasted.';
  if (k.length < 20) return 'That looks too short to be an API key.';
  if (provider === 'openai' && !k.startsWith('sk-')) return 'OpenAI keys start with "sk-".';
  if (provider === 'anthropic' && !k.startsWith('sk-ant-')) return 'Anthropic keys start with "sk-ant-".';
  return null;
}

export function saveUserKey(provider: KeyProvider, apiKey: string, remember: boolean): void {
  clearUserKey(false);
  const [session, local] = stores();
  const target = remember ? local : session;
  target?.setItem(STORAGE_KEY, JSON.stringify({ provider, apiKey: apiKey.trim() }));
  failure = null;
  notify();
}

export function clearUserKey(announce = true): void {
  for (const store of stores()) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  failure = null;
  if (announce) notify();
}

/** "sk-…abcd": enough to recognise a key, never enough to reuse it. */
export function maskKey(apiKey: string): string {
  return `${apiKey.slice(0, 3)}…${apiKey.slice(-4)}`;
}

/* ───── tiny external store so the page can react to key / failure changes ───── */
let version = 0;
let failure: AiFailure = null;
const listeners = new Set<() => void>();

function notify(): void {
  version++;
  listeners.forEach((l) => l());
}

export function subscribeAiConfig(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function getAiConfigVersion(): number {
  return version;
}
export function getAiFailure(): AiFailure {
  return failure;
}
export function setAiFailure(next: AiFailure): void {
  if (next === failure) return;
  failure = next;
  notify();
}
