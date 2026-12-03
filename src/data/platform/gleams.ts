/**
 * gleams — badges.
 *
 * Every gleam here is one North can actually award, and the rule that awards it
 * is stated as data rather than prose. The previous list included badges for
 * things the product does not measure (acing a rapid-fire, studying after
 * midnight, helping a flockmate), so they could never light up no matter what
 * you did — a permanently locked trophy case reads as a broken feature.
 *
 * Earned state is derived, not stored: `earnedGleams()` in
 * `lib/platform/gleam-rules.ts` evaluates these against real progress.
 */

export type GleamRule =
  | { kind: 'nodes'; count: number }
  | { kind: 'streak'; days: number }
  | { kind: 'xp'; amount: number }
  | { kind: 'courses'; count: number }
  | { kind: 'proves'; count: number }
  | { kind: 'branch'; branchId: string }
  | { kind: 'quests'; count: number }
  | { kind: 'minutes'; amount: number };

export interface GleamDef {
  id: string;
  name: string;
  /** What having it says about you. */
  desc: string;
  /** Exactly what unlocks it, in plain terms. */
  how: string;
  rule: GleamRule;
}

export const gleams: GleamDef[] = [
  {
    id: 'first-breach',
    name: 'First breach',
    desc: 'You proved your first skill.',
    how: 'Pass the assessment for any skill.',
    rule: { kind: 'nodes', count: 1 },
  },
  {
    id: 'first-course',
    name: 'Finisher',
    desc: 'You saw a course all the way through.',
    how: 'Complete every lesson in one course and mark it done.',
    rule: { kind: 'courses', count: 1 },
  },
  {
    id: 'streak-7',
    name: 'Seven straight',
    desc: 'A full week without missing a day.',
    how: 'Reach a 7-day streak.',
    rule: { kind: 'streak', days: 7 },
  },
  {
    id: 'streak-30',
    name: 'Thirty straight',
    desc: 'A month of showing up.',
    how: 'Reach a 30-day streak.',
    rule: { kind: 'streak', days: 30 },
  },
  {
    id: 'collector',
    name: 'Collector',
    desc: 'A thousand XP, all of it earned.',
    how: 'Bank 1,000 total xp.',
    rule: { kind: 'xp', amount: 1000 },
  },
  {
    id: 'web-foundations',
    name: 'Foundation laid',
    desc: 'The whole web foundations branch is proven.',
    how: 'Prove every skill in the web foundations branch.',
    rule: { kind: 'branch', branchId: 'core' },
  },
  {
    id: 'examined',
    name: 'Examined',
    desc: 'Five assessments passed.',
    how: 'Pass any five assessments.',
    rule: { kind: 'proves', count: 5 },
  },
  {
    id: 'deep-hours',
    name: 'Ten hours in',
    desc: 'Ten hours of lessons behind you.',
    how: 'Log 600 minutes of completed lessons.',
    rule: { kind: 'minutes', amount: 600 },
  },
];
