import { HttpError, badRequest, conflict } from '@/lib/api/errors';
import { grader } from '@/lib/grader';
import { graderEnabled } from '@/lib/grader/enabled';
import type { Language } from '@/lib/grader/languages';
import { CHALLENGES, findChallenge } from '@/lib/grader/testbank';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { RunnerError, type CodingChallenge, type GraderResult } from '@/lib/grader/types';
import type { CodeVerdict } from '@/lib/assessments/types';

/**
 * The challenge a new attempt is given for a skill, drawn at random, or null
 * when the attempt gets no coding section: the runner is off, or the test bank
 * has nothing for the skill.
 */
export function drawChallenge(node: { slug: string; treeSlug: string }): CodingChallenge | null {
  if (!graderEnabled()) return null;
  // A challenge names its skill by slug within a tree, the primary tree unless it says otherwise.
  const pool = CHALLENGES.filter(
    (c) => c.skill === node.slug && (c.tree ?? PRIMARY_TREE_SLUG) === node.treeSlug
  );
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

/** The challenge an attempt's coding section was dealt. */
export function dealtChallenge(section: { questionIds: string[] }): CodingChallenge {
  const challenge = findChallenge(section.questionIds[0] ?? '');
  if (!challenge) throw conflict('This coding challenge is no longer available.');
  return challenge;
}

/** The starter proves the language is one the challenge is offered in. */
export function starterFor(challenge: CodingChallenge, language: Language): string {
  const starter = challenge.starters[language];
  if (starter === undefined) throw badRequest('This challenge is not offered in that language');
  return starter;
}

/** Run code in the runner. A runner failure is not a verdict: 503, and the caller writes nothing. */
export async function gradeCode(
  source: string,
  language: Language,
  challenge: CodingChallenge
): Promise<GraderResult> {
  if (!graderEnabled())
    throw new HttpError(503, 'Code grading is switched off on this deployment.');
  try {
    return await grader.grade(source, language, challenge);
  } catch (err) {
    if (!(err instanceof RunnerError)) throw err;
    console.error('[assessments] the code runner failed', err);
    throw new HttpError(503, 'The code runner is unavailable right now. Try again in a moment.');
  }
}

/** What the learner may see of a result: detail on sample tests only, which the grader already guarantees. */
export function verdictOf(result: GraderResult): CodeVerdict {
  const { passedCount, total, results, compileError } = result;
  return { passedCount, total, results, ...(compileError ? { compileError } : {}) };
}
