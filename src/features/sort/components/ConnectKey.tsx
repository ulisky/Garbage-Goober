import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { Button } from '@/shared/ui';
import {
  clearUserKey,
  getAiConfigVersion,
  getAiFailure,
  getUserKey,
  maskKey,
  saveUserKey,
  subscribeAiConfig,
  validateKey,
  type KeyProvider,
} from '@/services/ai/userKey';

const PROVIDERS: { id: KeyProvider; label: string; billing: string }[] = [
  { id: 'openai', label: 'OpenAI', billing: 'platform.openai.com' },
  { id: 'anthropic', label: 'Anthropic', billing: 'console.anthropic.com' },
];

/** "Use your own AI key": the user connects their own provider key and pays their own usage. */
export default function ConnectKey() {
  useSyncExternalStore(subscribeAiConfig, getAiConfigVersion);
  const connected = getUserKey();
  const failure = getAiFailure();

  const [provider, setProvider] = useState<KeyProvider>('openai');
  const [apiKey, setApiKey] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const providerId = useId();
  const keyId = useId();
  const rememberId = useId();
  const current = PROVIDERS.find((p) => p.id === (connected?.provider ?? provider))!;

  useEffect(() => {
    if (failure === 'auth') setOpen(true); // surface a rejected key, then leave the panel under the user's control
  }, [failure]);

  function connect(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateKey(provider, apiKey);
    if (problem) {
      setError(problem);
      return;
    }
    saveUserKey(provider, apiKey, remember);
    setApiKey(''); // never keep the key in component state once saved
    setError(null);
  }

  return (
    <details className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-bold text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
        {connected ? `Your ${current.label} key is connected` : 'Use your own AI key (optional)'}
      </summary>

      <div className="mt-3 space-y-3 text-sm text-slate-700">
        <p>
          Connect your own key and your sorts use <b>your</b> {current.label} account and billing ({current.billing}). The key stays in
          this browser and is sent only to {current.label}. Use a key with a spend cap, and not on a shared device.
        </p>

        {failure === 'auth' && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-900 ring-1 ring-rose-200">
            {current.label} rejected the key. Check it, or disconnect and add a new one. Sorting keeps working offline meanwhile.
          </p>
        )}
        {failure === 'other' && connected && (
          <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900 ring-1 ring-amber-200">
            The last AI request didn&apos;t work, so the offline guide answered instead.
          </p>
        )}

        {connected ? (
          <div className="flex items-center justify-between gap-3">
            <p>
              <span className="font-mono">{maskKey(connected.apiKey)}</span>{' '}
              <span className="text-slate-500">({connected.remembered ? 'remembered on this device' : 'this tab only'})</span>
            </p>
            <Button type="button" variant="secondary" onClick={() => clearUserKey()}>
              Disconnect
            </Button>
          </div>
        ) : (
          <form onSubmit={connect} className="space-y-3" autoComplete="off">
            <div>
              <label htmlFor={providerId} className="mb-1 block font-semibold">
                Provider
              </label>
              <select
                id={providerId}
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value as KeyProvider);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={keyId} className="mb-1 block font-semibold">
                Your API key
              </label>
              <input
                id={keyId}
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder={provider === 'openai' ? 'sk-…' : 'sk-ant-…'}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>
            <div className="flex items-center gap-2">
              <input id={rememberId} type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4" />
              <label htmlFor={rememberId}>Remember on this device</label>
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-900 ring-1 ring-rose-200">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={!apiKey.trim()}>
              Connect my key
            </Button>
          </form>
        )}
      </div>
    </details>
  );
}
