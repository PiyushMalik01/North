import { norm } from '@/lib/papers/draft-schemas';
import { SLUG } from '@/lib/papers/schemas';

export const RESERVED_SLUGS = ['attempt', 'attempts'];

export interface DraftEdit { prompt: string; options: string[]; answerIndex: number; explanation: string }

/** First problem the server would refuse in an edited draft (mirrors `draftItem`), or null. */
export function validateDraftEdit(e: DraftEdit): string | null {
  const prompt = e.prompt.trim();
  if (prompt.length < 10 || prompt.length > 1500) return 'The question must be 10 to 1500 characters.';
  const opts = e.options.map((o) => o.trim());
  if (opts.length !== 4 || opts.some((o) => !o || o.length > 300)) return 'Fill in all four options (up to 300 characters each).';
  if (new Set(opts.map(norm)).size !== 4) return 'The four options must be different from each other.';
  if (!Number.isInteger(e.answerIndex) || e.answerIndex < 0 || e.answerIndex > 3) return 'Mark the correct option.';
  const x = e.explanation.trim();
  if (!x || x.length > 800) return 'The explanation must be 1 to 800 characters.';
  return null;
}

export function validateSlug(slug: string): string | null {
  if (!slug || slug.length > 80 || !SLUG.test(slug)) return 'The slug must be lowercase words joined by dashes, for example "maths-2023".';
  if (RESERVED_SLUGS.includes(slug)) return 'That slug is reserved. Choose another.';
  return null;
}
