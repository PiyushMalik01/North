/**
 * Grader entry point. Callers depend only on these functions and the `Grader`
 * interface, so the sandbox backend can be swapped without changes elsewhere.
 */
import type { CodingChallenge, Grader, GraderResult, TestCase } from './types';
import { runInSandbox } from './sandbox';
import { CHALLENGES, findChallenge } from './testbank';

/** The active grader. Today: worker + vm sandbox. Swap here to upgrade the backend. */
export const grader: Grader = {
  grade: (source, challenge) => runInSandbox(source, challenge),
};

/** A client-safe view of a challenge: no hidden tests, no hidden expected values. */
export interface PublicChallenge {
  id: string;
  title: string;
  prompt: string;
  entry: string;
  starter: string;
  xp: number;
  sampleTests: { name: string; args: unknown[]; expected: unknown }[];
  hiddenTestCount: number;
}

function toPublic(c: CodingChallenge): PublicChallenge {
  const sample = c.tests.filter((t) => t.sample);
  return {
    id: c.id,
    title: c.title,
    prompt: c.prompt,
    entry: c.entry,
    starter: c.starter,
    xp: c.xp ?? 100,
    sampleTests: sample.map((t: TestCase) => ({
      name: t.name,
      args: t.args,
      expected: t.expected,
    })),
    hiddenTestCount: c.tests.length - sample.length,
  };
}

export function listChallengesPublic(): PublicChallenge[] {
  return CHALLENGES.map(toPublic);
}

export function getChallengePublic(id: string): PublicChallenge | null {
  const c = findChallenge(id);
  return c ? toPublic(c) : null;
}

/** Grade a submission against the server-held challenge. Returns null for a bad id. */
export async function gradeSubmission(
  id: string,
  source: string
): Promise<{ challenge: CodingChallenge; result: GraderResult } | null> {
  const challenge = findChallenge(id);
  if (!challenge) return null;
  const result = await grader.grade(source, challenge);
  return { challenge, result };
}
