/** The fields of a stored submission a ghost is built from. */
export interface GhostRow {
  passedCount: number | null;
  total: number | null;
  elapsedMs: number | null;
  createdAt: string;
}

export interface GhostMark {
  /** How many tests the ghost had passed by `atMs`, and how many the challenge had then. */
  passed: number;
  total: number | null;
  atMs: number;
}

export interface Ghost {
  marks: GhostMark[];
}

/** Two rows are one sitting when the server-clock moments it began, derived from them, are this close. */
const SAME_SITTING_MS = 2 * 60_000;

interface Sitting {
  start: number;
  rows: GhostRow[];
}

/** Rows grouped by when their sitting began (createdAt minus elapsedMs). Rows without a time are skipped. */
function sittings(history: GhostRow[]): Sitting[] {
  const out: Sitting[] = [];
  for (const row of [...history].reverse()) {
    if (row.elapsedMs === null || row.passedCount === null) continue;
    const start = Date.parse(row.createdAt) - row.elapsedMs;
    const own = out.find((s) => Math.abs(s.start - start) <= SAME_SITTING_MS);
    if (own) own.rows.push(row);
    else out.push({ start, rows: [row] });
  }
  return out;
}

/**
 * The learner's own best earlier sitting, as the moments each higher pass count was first
 * reached. `history` is newest first, as the history endpoint returns it. `currentStart` is when
 * this sitting began on the server clock, or null; the sitting that began then is never its own
 * ghost. Null when no earlier sitting passed a test.
 */
export function ghostOf(history: GhostRow[], currentStart: number | null): Ghost | null {
  let best: GhostMark[] | null = null;
  for (const sitting of sittings(history)) {
    if (currentStart !== null && Math.abs(sitting.start - currentStart) <= SAME_SITTING_MS) continue;
    const marks: GhostMark[] = [];
    for (const row of sitting.rows) {
      const passed = row.passedCount ?? 0;
      if (passed > (marks.at(-1)?.passed ?? 0)) {
        marks.push({ passed, total: row.total, atMs: row.elapsedMs ?? 0 });
      }
    }
    const last = marks.at(-1);
    if (!last) continue;
    const top = best?.at(-1);
    if (!top || last.passed > top.passed || (last.passed === top.passed && last.atMs < top.atMs)) {
      best = marks;
    }
  }
  return best && { marks: best };
}
