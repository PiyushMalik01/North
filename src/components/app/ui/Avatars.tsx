import { cn } from '@/lib/utils';
import { INK, PASTEL, hueOf } from './palette';

interface AvatarsProps {
  /** Names — rendered as pastel initials chips (no photo assets needed). */
  names: string[];
  max?: number;
  size?: number;
  className?: string;
  /** Border colour of each chip — match the surface it sits on. */
  ring?: string;
}

/** An overlapping stack of initials avatars, each tinted from its own name. */
export function Avatars({
  names,
  max = 3,
  size = 26,
  className,
  ring = 'var(--panel)',
}: AvatarsProps) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;

  return (
    <div className={cn('flex items-center', className)} aria-label={`${names.length} people`}>
      {shown.map((name, i) => (
        <span
          key={name + i}
          className="flex items-center justify-center rounded-full font-bold"
          style={{
            width: size,
            height: size,
            fontSize: size * 0.38,
            marginLeft: i === 0 ? 0 : -size * 0.34,
            zIndex: i,
            background: PASTEL[hueOf(name)].fill,
            color: INK,
            border: `2px solid ${ring}`,
          }}
          title={name}
        >
          {(name[0] ?? '?').toUpperCase()}
        </span>
      ))}
      {extra > 0 && (
        <span
          className="flex items-center justify-center rounded-full font-bold text-[var(--ink-2)]"
          style={{
            width: size,
            height: size,
            fontSize: size * 0.34,
            marginLeft: -size * 0.34,
            zIndex: shown.length,
            background: 'var(--panel-2)',
            border: `2px solid ${ring}`,
          }}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
