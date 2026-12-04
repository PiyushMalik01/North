/** The resume key of a chat stream: the newest message seen, as `iso|id`. Pure. */
export interface StreamPoint {
  at: Date;
  id: string;
}

export function streamKey(p: StreamPoint): string {
  return `${p.at.toISOString()}|${p.id}`;
}

const KEY_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\|([A-Za-z0-9_-]{1,40})$/;

export function parseStreamKey(value: string | null | undefined): StreamPoint | null {
  const m = value ? KEY_RE.exec(value) : null;
  if (!m) return null;
  const at = new Date(m[1]);
  return Number.isNaN(at.getTime()) ? null : { at, id: m[2] };
}

/** True when `a` comes after `b` in (createdAt, id) order; anything is newer than nothing. */
export function isNewer(a: StreamPoint, b: StreamPoint | null): boolean {
  if (!b) return true;
  const d = a.at.getTime() - b.at.getTime();
  return d > 0 || (d === 0 && a.id > b.id);
}
