import { cn } from '@/lib/utils';

/** The button that replaces the message box once the conversation has ended. */
export function NorEnter({ onEnter, saving, error }: { onEnter: () => void; saving: boolean; error: string | null }) {
  return (
    <div className="space-y-2">
      {error && (
        <p className="text-[13px] text-destructive" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={onEnter}
        disabled={saving}
        className={cn(
          'w-full h-12 rounded-xl font-semibold text-sm cursor-pointer',
          'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors duration-150',
          'disabled:opacity-60 disabled:cursor-not-allowed',
        )}
      >
        {saving ? 'saving…' : 'enter →'}
      </button>
    </div>
  );
}
