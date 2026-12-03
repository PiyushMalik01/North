import { cache } from 'react';
import { HttpError } from '@/lib/api/errors';
import { readNode } from '@/lib/skills/service';
import type { SkillNodeDetail } from '@/lib/skills/types';

/**
 * A skill as a signed-out visitor sees it, or null when there is no such
 * skill. Cached for the length of one request, so the page and its metadata
 * share a single read.
 */
export const loadPublicSkill = cache(async (slug: string): Promise<SkillNodeDetail | null> => {
  try {
    return await readNode(null, slug);
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return null;
    throw err;
  }
});
