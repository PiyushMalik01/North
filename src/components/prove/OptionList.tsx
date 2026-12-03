import { cn } from '@/lib/utils';

interface OptionListProps {
  number: number;
  name: string;
  prompt: string;
  options: string[];
  value: number | null;
  disabled?: boolean;
  onChange: (index: number) => void;
}

/** One question as a native radio group: arrow keys move and select, Tab leaves the group. */
export function OptionList({ number, name, prompt, options, value, disabled, onChange }: OptionListProps) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-3 w-full break-words text-[15px] font-bold leading-[1.45] text-[var(--ink)]">
        <span className="mr-2 tabular-nums text-[var(--ink-3)]">{number}.</span>
        {prompt}
      </legend>
      <div className="space-y-2">
        {options.map((option, j) => (
          <label
            key={j}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-[14px] border px-3.5 py-3 text-[13.5px] leading-[1.5] transition-colors',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ink)]',
              'has-[:disabled]:cursor-default',
              value === j
                ? 'border-[var(--ink)] bg-[var(--panel-2)] font-semibold text-[var(--ink)]'
                : 'border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--line-2)] hover:bg-[var(--panel-2)]'
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === j}
              onChange={() => onChange(j)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2',
                value === j ? 'border-[var(--ink)]' : 'border-[var(--line-2)]'
              )}
            >
              {value === j && <span className="h-2 w-2 rounded-full bg-[var(--ink)]" />}
            </span>
            <span className="min-w-0 break-words">{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
