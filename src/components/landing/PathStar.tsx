import { cn } from '@/lib/utils';

/** The star at the end of the How-it-works path: a 5x5 pixel cross that glows once the path arrives. */
export function PathStar({ className }: { className?: string }) {
  return (
    <svg
      data-path-star
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn('h-8 w-8 text-[var(--accent)] drop-shadow-[0_0_10px_var(--accent)]', className)}
    >
      {[[2, 0], [2, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [2, 3], [2, 4]].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="0.9" height="0.9" fill="currentColor" />
      ))}
    </svg>
  );
}
