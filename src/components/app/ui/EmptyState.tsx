import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { INK, PASTEL, type PastelKey } from './palette';

interface EmptyStateProps {
  icon?: LucideIcon;
  hue?: PastelKey;
  /** What is not here - stated plainly, never "No data". */
  title: string;
  /** Why it is empty and what to do about it. */
  body: string;
  action?: { label: string; href: string } | { label: string; onClick: () => void };
  /** `page` fills a whole zone, `inline` sits inside a card. */
  size?: 'page' | 'inline';
  className?: string;
}

const ACTION = 'mt-5 rounded-full px-5 py-2.5 text-[13px] font-bold transition-transform hover:scale-[1.03]';
const ACTION_STYLE = { background: 'var(--active)', color: 'var(--active-fg)' };

/**
 * The standard nothing-here state. Every list in the app has one, because a
 * blank screen tells a new user that the product is broken rather than that
 * they have not started yet.
 */
export function EmptyState({
  icon: Icon,
  hue = 'gold',
  title,
  body,
  action,
  size = 'page',
  className,
}: EmptyStateProps) {
  const pal = PASTEL[hue];
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[24px] text-center',
        size === 'page' ? 'px-6 py-16' : 'px-5 py-9',
        className,
      )}
      style={{ background: 'var(--panel)', border: '1px dashed var(--line-2)' }}
    >
      {Icon && (
        <span
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-[16px]"
          style={{ background: pal.fill, color: INK }}
        >
          <Icon size={20} strokeWidth={1.9} />
        </span>
      )}
      <p className="text-[16px] font-bold text-[var(--ink)]">{title}</p>
      <p className="mt-1.5 max-w-[42ch] text-[13px] leading-[1.55] text-[var(--ink-2)]">{body}</p>
      {action && (
        'href' in action ? (
          <Link href={action.href} className={ACTION} style={ACTION_STYLE}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={ACTION} style={ACTION_STYLE}>
            {action.label}
          </button>
        )
      )}
    </div>
  );
}
