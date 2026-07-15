import { cn } from '@/lib/utils';
import { POP, type PopHue } from '../nav';

const HUES: PopHue[] = ['blue', 'gold', 'green', 'purple', 'orange', 'pink', 'cyan'];

/** Deterministic hue from a name so an avatar keeps its color. */
function hueOf(seed: string): PopHue {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}

interface AvatarsProps {
  /** Names — rendered as tinted initials chips (no photo assets needed). */
  names: string[];
  max?: number;
  size?: number;
  className?: string;
  /** Border color of each chip (match the card it sits on). */
  ring?: string;
}

/** An overlapping stack of initials avatars, each tinted from its name. */
export function Avatars({ names, max = 3, size = 28, className, ring = 'var(--card-bg)' }: AvatarsProps) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;

  return (
    <div className={cn('flex items-center', className)}>
      {shown.map((name, i) => {
        const pop = POP[hueOf(name)];
        return (
          <span
            key={name + i}
            className="flex items-center justify-center rounded-full text-[11px] font-bold"
            style={{
              width: size,
              height: size,
              marginLeft: i === 0 ? 0 : -size * 0.32,
              zIndex: i,
              background: pop.soft,
              color: pop.color,
              border: `2px solid ${ring}`,
            }}
            title={name}
          >
            {(name[0] ?? '?').toUpperCase()}
          </span>
        );
      })}
      {extra > 0 && (
        <span
          className="flex items-center justify-center rounded-full text-[10px] font-bold text-[var(--text-secondary)]"
          style={{
            width: size,
            height: size,
            marginLeft: -size * 0.32,
            zIndex: shown.length,
            background: 'var(--surface-3)',
            border: `2px solid ${ring}`,
          }}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
