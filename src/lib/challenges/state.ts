export type ChallengeState = 'upcoming' | 'open' | 'judging' | 'closed';

interface Timed {
  opensAt: Date;
  closesAt: Date;
  judgedAt: Date | null;
}

export function deriveState(c: Timed, now = new Date()): ChallengeState {
  if (c.judgedAt) return 'closed';
  if (now < c.opensAt) return 'upcoming';
  return now < c.closesAt ? 'open' : 'judging';
}
