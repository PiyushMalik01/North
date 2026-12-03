const key = (slug: string) => `north:exercise-draft:${slug}`;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Keeps the learner's files, so a reload gets them back if their own code hangs the tab. */
export function saveDraft(store: Store, slug: string, values: Record<string, string>): void {
  try {
    store.setItem(key(slug), JSON.stringify(values));
  } catch {
    // Storage full or blocked: the draft is a convenience, never a requirement.
  }
}

/** Only files the exercise has, and only text; anything else in storage is ignored. */
export function loadDraft(
  store: Store,
  slug: string,
  filenames: string[],
): Record<string, string> | null {
  try {
    const raw: unknown = JSON.parse(store.getItem(key(slug)) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return null;
    const saved = raw as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const name of filenames) {
      const v = saved[name];
      if (typeof v === 'string') out[name] = v;
    }
    return Object.keys(out).length > 0 ? out : null;
  } catch {
    return null;
  }
}
