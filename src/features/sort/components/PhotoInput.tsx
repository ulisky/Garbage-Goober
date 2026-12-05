import { useId, useRef, useState } from 'react';
import { Button } from '@/shared/ui';
import { ImageError, resizeImage } from '../lib/resizeImage';

/** Owns file selection + local JPEG preview. The resized data URL is handed up via onChange. */
export default function PhotoInput({
  dataUrl,
  onChange,
  onSubmit,
  disabled,
}: {
  dataUrl: string | null;
  onChange: (dataUrl: string | null) => void;
  onSubmit: () => void;
  disabled: boolean;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const token = useRef(0);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const mine = ++token.current;
    setError(null);
    setPreparing(true);
    try {
      const url = await resizeImage(file);
      if (mine === token.current) onChange(url);
    } catch (e) {
      if (mine === token.current) {
        onChange(null);
        setError(e instanceof ImageError ? e.message : 'Something went wrong reading that photo. Try another one.');
      }
    } finally {
      if (mine === token.current) setPreparing(false);
      if (inputRef.current) inputRef.current.value = ''; // allow re-picking the same file
    }
  }

  function remove() {
    token.current++;
    setPreparing(false);
    setError(null);
    onChange(null);
  }

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700">
        {dataUrl ? 'Replace photo' : 'Take or choose a photo'}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={disabled || preparing}
        onChange={(e) => void handleFile(e.target.files?.[0])}
        className="block w-full rounded-xl border border-slate-300 bg-white p-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-3 file:py-2 file:font-semibold file:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      />
      {preparing && (
        <p role="status" className="text-sm text-slate-500">
          Preparing photo…
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-rose-200">
          {error}
        </p>
      )}
      {dataUrl && (
        <div className="space-y-2">
          <img src={dataUrl} alt="Preview of the item you chose" className="max-h-64 w-full rounded-xl object-contain ring-1 ring-slate-200" />
          <Button type="button" variant="ghost" onClick={remove} disabled={disabled} className="w-full">
            Remove photo
          </Button>
        </div>
      )}
      <Button type="button" onClick={onSubmit} disabled={disabled || preparing || !dataUrl} className="w-full">
        Sort photo
      </Button>
    </div>
  );
}
