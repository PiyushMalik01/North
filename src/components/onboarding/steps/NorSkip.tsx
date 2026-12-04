import { cn } from '@/lib/utils';

interface NorSkipProps {
  onSkip: () => void;
  saving: boolean;
  error: string | null;
  className?: string;
}

/** "Skip for now" plus the save error it can raise, for the Nor step. */
export function NorSkip({ onSkip, saving, error, className }: NorSkipProps) {
  return (
    <div className={cn('flex flex-col items-end', className)}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSkip();
        }}
        disabled={saving}
        className="px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
      >
        {saving ? 'saving…' : 'Skip for now'}
      </button>
      {error && (
        <p className="mt-1 max-w-[14rem] text-right text-[13px] text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The chat header, with the skip link while the chat is still going. */
export function NorHeader({ skip }: { skip: React.ReactNode }) {
  return (
    <div className="flex min-h-16 items-center gap-2.5 px-5 py-4 border-b border-[var(--border-color)]/70">
      <div className="flex items-baseline gap-2.5">
        <span className="font-[family-name:var(--font-oswald)] text-xl font-semibold text-[var(--text-primary)] tracking-wide">
          nor
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">your guide · knows you already</span>
      </div>
      {skip}
    </div>
  );
}
