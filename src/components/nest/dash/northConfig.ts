import type { RegionRect, RegionState } from '@/components/shared/mosaic/regionEngine';
import type { PastelKey } from '@/components/app/ui/palette';
import type { Snapshot } from '@/lib/dashboard/metrics';

/** The painting. It will be swapped for a dedicated panorama, so every consumer reads it from here. */
export const NORTH_IMAGE = '/images/story/scene1.webp';
export const NORTH_ALT = 'A penguin walking toward a glowing star under the northern lights.';
/** Where the camera rests on the painting, as image fractions (desktop, then phone). */
export const NORTH_FOCUS = { x: 0.5, y: 0.44 };
export const NORTH_FOCUS_MOBILE = { x: 0.42, y: 0.42 };
/** The star on the frame: the first cells are earned around it. */
export const NORTH_STAR = { x: 0.37, y: 0.4 };

/**
 * Six regions tile the picture, one per branch (by order). Fractions of the
 * frame: the star, two skies, the colony ridge, the ice and the lit path.
 * More branches than regions share the last ones; fewer leave the rest as
 * paper cells at the lowest resolution.
 */
export const NORTH_REGIONS: RegionRect[] = [
  { x: 0.3, y: 0, w: 0.24, h: 0.5 },
  { x: 0, y: 0, w: 0.3, h: 0.5 },
  { x: 0.54, y: 0, w: 0.46, h: 0.4 },
  { x: 0.54, y: 0.4, w: 0.46, h: 0.6 },
  { x: 0, y: 0.5, w: 0.3, h: 0.5 },
  { x: 0.3, y: 0.5, w: 0.24, h: 0.5 },
];

export const REGION_COUNT = NORTH_REGIONS.length;
/** One colour per region, shared by its label, its phone chip and its row in the branch list. */
export const REGION_HUES = ['gold', 'pink', 'blue', 'purple', 'mint', 'salmon'] as const satisfies readonly PastelKey[];
/** Region owned by the branch at this position in the snapshot. */
export const regionOf = (branchIndex: number) => Math.min(branchIndex, REGION_COUNT - 1);

/** Cell size in CSS px at each proof level: a clear step per level, down to the plain painting. */
const LEVELS = [13, 9, 6, 4, 2.5, 1.5, 1];
const COARSE = LEVELS[0];
export function cellFor(done: number, total: number): number {
  if (total <= 0) return COARSE;
  const p = Math.min(1, done / total);
  return LEVELS[Math.round(p * (LEVELS.length - 1))];
}

/**
 * Share of cells that are painted. XP comes from the server, so this only
 * draws what the server already decided. Even 0 XP gets a first cluster around the star of cells and
 * an invitation, never an empty box.
 */
export function fillFor(xp: number): number {
  return 0.15 + 0.85 * (1 - Math.exp(-Math.max(0, xp) / 1400));
}

export function targetsOf(snap: Snapshot): { cells: number[]; fill: number } {
  const cells = Array.from({ length: REGION_COUNT }, () => COARSE);
  snap.branches.forEach((b, i) => {
    const r = regionOf(i);
    // Shared regions show the finer of their branches.
    cells[r] = Math.min(cells[r], cellFor(b.done, b.total));
  });
  return { cells, fill: fillFor(snap.xp) };
}

export function stateOf(snap: Snapshot): RegionState {
  const t = targetsOf(snap);
  return { cells: t.cells, fill: t.fill, resolve: 0, sweep: t.cells.map(() => -1), shimmer: 0 };
}
