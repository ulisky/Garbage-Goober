export const EXAMPLES = [
  'hair dryer without battery',
  'greasy pizza box',
  'AA batteries',
  'plastic grocery bag',
  'yogurt cup #5',
  'old t-shirt',
] as const;

export default function ExampleChips({ onPick, disabled }: { onPick: (text: string) => void; disabled?: boolean }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-600">Try an example</p>
      <ul className="flex flex-wrap gap-2">
        {EXAMPLES.map((text) => (
          <li key={text}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(text)}
              className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
