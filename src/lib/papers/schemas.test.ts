import { describe, expect, it } from 'vitest';

import { paperCreateBody } from '@/lib/papers/schemas';

const slugIssue = (slug: string) => {
  const r = paperCreateBody.safeParse({ slug });
  return !r.success && r.error.issues.some((i) => i.path[0] === 'slug');
};

describe('paper slug', () => {
  it('refuses the slugs that are route segments', () => {
    expect(slugIssue('attempt')).toBe(true);
    expect(slugIssue('attempts')).toBe(true);
    expect(slugIssue('dsa-practice-1')).toBe(false);
  });
});
