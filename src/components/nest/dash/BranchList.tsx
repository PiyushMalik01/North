import { Meter } from '@/components/app/ui/Meter';
import { cn } from '@/lib/utils';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { PASTEL } from '@/components/app/ui/palette';
import { REGION_COUNT, REGION_HUES, regionOf } from './northConfig';

/** The rail's branch list. Each row carries the swatch of its patch of the painting and lights it on hover. */
export function BranchList({
  branches,
  active,
  onActive,
}: {
  branches: Snapshot['branches'];
  active: string | null;
  onActive?: (id: string | null) => void;
}) {
  return (
    <div className="mt-2.5 flex flex-col gap-1 rounded-[16px] bg-[var(--panel)] p-1.5">
      {branches.map((b, i) => (
        <div
          key={b.id}
          onMouseEnter={() => onActive?.(b.id)}
          onMouseLeave={() => onActive?.(null)}
          className={cn(
            'flex items-center gap-3 rounded-[12px] px-2 py-1.5 transition-colors',
            active === b.id && 'bg-[var(--panel-2)]',
          )}
        >
          {/* the colour of this branch's area on the painting */}
          <span
            aria-hidden
            className={cn(
              'h-3.5 w-3.5 shrink-0 rounded-[4px]',
              i >= REGION_COUNT && 'opacity-40',
            )}
            style={{ background: PASTEL[REGION_HUES[regionOf(i)]].deco }}
          />
          <Meter
            value={b.pct}
            hue={b.pct === 100 ? 'mint' : 'blue'}
            height={5}
            label={b.name}
            caption={`${b.done}/${b.total}`}
          />
        </div>
      ))}
    </div>
  );
}
