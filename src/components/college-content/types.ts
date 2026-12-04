/** What every editing panel gets: whether a write is running, and a way to make one change. */
export interface Ops {
  busy: boolean;
  op: (body: unknown) => Promise<boolean>;
}
export const salt = () => Math.random().toString(36).slice(2, 6);
