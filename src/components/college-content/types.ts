import type { Fail } from './api';

/** What every editing panel gets: whether a write is running, and a way to make one change. */
export interface Ops {
  busy: boolean;
  op: (body: unknown) => Promise<boolean>;
  /** The failure of the last write, if it belongs to this scope (see `scopeOf`). */
  failIn: (scope: string) => Fail | null;
}
export const salt = () => Math.random().toString(36).slice(2, 6);
