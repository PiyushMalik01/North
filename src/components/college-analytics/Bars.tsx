import { PASTEL, type PastelKey } from '@/components/app/ui/palette';

export interface Bar {
  label: string;
  value: number;
  /** Shown after the bar instead of the bare value. */
  note?: string;
}

/**
 * A labelled horizontal bar list. Values are always printed, so the chart reads
 * the same to a screen reader and in print.
 */
export function Bars({
  items,
  hue = 'blue',
  label,
}: {
  items: Bar[];
  hue?: PastelKey;
  label: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul aria-label={label} className="flex flex-col gap-2">
      {items.map((i) => (
        <li
          key={i.label}
          className="grid grid-cols-[minmax(84px,34%)_1fr] items-center gap-3 text-[12.5px]"
        >
          <span className="truncate text-[var(--ink-2)]" title={i.label}>
            {i.label}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden
              className="h-3 rounded-full"
              style={{
                width: `${Math.max(2, (i.value / max) * 100)}%`,
                background: PASTEL[hue].fill,
              }}
            />
            <span className="shrink-0 font-semibold tabular-nums">
              {i.note ?? i.value.toLocaleString('en-IN')}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
