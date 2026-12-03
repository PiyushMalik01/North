import { cn } from '@/lib/utils';

type PrimaryButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  quiet?: boolean;
};

/** The one pill button of the test screens: ink when it is the main action, cream when it is not. */
export function PrimaryButton({ quiet, type = 'button', ...props }: PrimaryButtonProps) {
  return (
    <button
      type={type}
      {...props}
      className={cn(
        'rounded-full px-5 py-2.5 text-[13px] font-bold transition-[transform,opacity] hover:scale-[1.03]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]',
        'disabled:pointer-events-none disabled:opacity-50',
        quiet
          ? 'bg-[var(--panel-2)] text-[var(--ink)]'
          : 'bg-[var(--active)] text-[var(--active-fg)]'
      )}
    />
  );
}
