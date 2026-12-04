export type ChallengeState = 'upcoming' | 'open' | 'judging' | 'closed';
export type ReviewStatus = 'SUBMITTED' | 'ACCEPTED' | 'REJECTED';

interface Named {
  name: string;
  slug: string;
}

export interface ChallengeItem {
  slug: string;
  id: string;
  title: string;
  brief: string;
  sponsor: string | null;
  prize: string | null;
  college: Named | null;
  opensAt: string;
  closesAt: string;
  judgedAt: string | null;
  state: ChallengeState;
  /** Null while it would show the field to an entrant. */
  submissionCount: number | null;
  mySubmission: ReviewStatus | null;
}

export interface ChallengePage {
  items: ChallengeItem[];
  nextCursor: string | null;
}

export interface Entry {
  id: string;
  repoUrl: string | null;
  demoUrl: string | null;
  note: string | null;
  status: ReviewStatus;
  winner: boolean;
  reviewedAt: string | null;
  author: { id: string; name: string | null };
  votes: number | null;
  iVoted: boolean;
}

export interface ChallengeFull extends Omit<ChallengeItem, 'id' | 'submissionCount' | 'mySubmission'> {
  isPoster: boolean;
  canEnter: boolean;
  submissions: Entry[];
}

export const STATE_LABEL: Record<ChallengeState, string> = {
  upcoming: 'Opens soon',
  open: 'Open for entries',
  judging: 'Judging',
  closed: 'Closed',
};

export const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** What the phase means for whoever is reading. */
export function phaseText(c: Pick<ChallengeFull, 'state' | 'opensAt' | 'closesAt' | 'judgedAt' | 'isPoster'>): string {
  if (c.state === 'upcoming') return `Opens ${when(c.opensAt)}. Entries are taken until ${when(c.closesAt)}.`;
  if (c.state === 'open') return `Taking entries until ${when(c.closesAt)}. ${c.isPoster ? 'You see every entry as it arrives.' : 'You see only your own entry until judging starts.'}`;
  if (c.state === 'judging') return 'Entries are closed. Verified members vote, and the poster decides which entries are accepted and which win.';
  return `Judging finished ${c.judgedAt ? when(c.judgedAt) : ''}. Accepted entries are dated proof of work on the entrant's record.`;
}
