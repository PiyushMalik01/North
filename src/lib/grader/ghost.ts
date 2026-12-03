/** The fields of a stored submission a ghost is built from. */
export interface GhostRow {
  passedCount: number | null;
  total: number | null;
  elapsedMs: number | null;
  createdAt: string;
}

export interface GhostMark {
  /** How many tests the ghost had passed by `atMs`. */
  passed: number;
  atMs: number;
}

export interface Ghost {
  marks: GhostMark[];
  total: number | null;
}

/** Oldest first; a sitting ends where the time drops back. Rows without a time are skipped. */
function sittings(history: GhostRow[]): GhostRow[][] {
  const out: GhostRow[][] = [];
  let last = -1;
  for (const row of [...history].reverse()) {
    if (row.elapsedMs === null || row.passedCount === null) continue;
    if (row.elapsedMs < last || out.length === 0) out.push([]);
    out[out.length - 1].push(row);
    last = row.elapsedMs;
  }
  return out;
}

/**
 * The learner's own best earlier sitting, as the moments each higher pass count was first
 * reached. `history` is newest first, as the history endpoint returns it. `sittingStart` is
 * when this sitting began (epoch ms): the newest stored sitting is this one, and never its
 * own ghost, only if it has a row from then on. Null when no earlier sitting passed a test.
 */
export function ghostOf(history: GhostRow[], sittingStart: number): Ghost | null {
  const all = sittings(history);
  const newest = all[all.length - 1];
  const current = newest && Date.parse(newest[newest.length - 1].createdAt) >= sittingStart;
  let best: { top: number; end: number; marks: GhostMark[]; total: number | null } | null = null;
  for (const sitting of current ? all.slice(0, -1) : all) {
    const marks: GhostMark[] = [];
    for (const row of sitting) {
      const n = row.passedCount ?? 0;
      if (n > (marks.at(-1)?.passed ?? 0)) marks.push({ passed: n, atMs: row.elapsedMs ?? 0 });
    }
    const last = marks.at(-1);
    if (!last) continue;
    const better = !best || last.passed > best.top || (last.passed === best.top && last.atMs < best.end);
    if (better) best = { top: last.passed, end: last.atMs, marks, total: sitting[0].total };
  }
  return best && { marks: best.marks, total: best.total };
}
