/**
 * Grader entry point. Callers depend only on these functions and the `Grader`
 * interface, so the runner behind it can be swapped without changes elsewhere.
 */
import type { CodingChallenge, Grader } from './types';
import type { Language } from './languages';
import { pistonGrader } from './piston';
import { CHALLENGES, findChallenge } from './testbank';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';

/** The active grader: submitted code runs in the Piston runner, never in this process. */
export const grader: Grader = pistonGrader;

/** A client-safe view of a challenge: no hidden tests, no hidden expected values. */
export interface PublicChallenge {
  id: string;
  title: string;
  prompt: string;
  starters: Partial<Record<Language, string>>;
  xp: number;
  sampleTests: { name: string; stdin: string; expected: string }[];
  hiddenTestCount: number;
}

function toPublic(c: CodingChallenge): PublicChallenge {
  const sample = c.tests.filter((t) => t.sample);
  return {
    id: c.id,
    title: c.title,
    prompt: c.prompt,
    starters: c.starters,
    xp: c.xp ?? 100,
    sampleTests: sample.map(({ name, stdin, expected }) => ({ name, stdin, expected })),
    hiddenTestCount: c.tests.length - sample.length,
  };
}

export function listChallengesPublic(): PublicChallenge[] {
  return CHALLENGES.map(toPublic);
}

/** Just the id and title of the challenges that belong to a skill, for links. */
export function challengesForSkill(
  slug: string,
  tree: string = PRIMARY_TREE_SLUG
): { id: string; title: string }[] {
  return CHALLENGES.filter((c) => c.skill === slug && (c.tree ?? PRIMARY_TREE_SLUG) === tree).map(
    ({ id, title }) => ({ id, title })
  );
}

export function getChallengePublic(id: string): PublicChallenge | null {
  const c = findChallenge(id);
  return c ? toPublic(c) : null;
}
