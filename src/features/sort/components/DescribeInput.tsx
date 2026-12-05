import { useId } from 'react';
import { Button } from '@/shared/ui';

export default function DescribeInput({
  value,
  onChange,
  onSubmit,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  disabled: boolean;
}) {
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-3"
    >
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700">
        Describe the item
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        maxLength={300}
        placeholder="e.g. old phone charger, glass pickle jar…"
        className="w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      />
      <Button type="submit" disabled={disabled || !value.trim()} className="w-full">
        Sort it
      </Button>
    </form>
  );
}
