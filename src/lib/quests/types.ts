/** Wire shapes for /api/quests, /api/submissions and /api/review. */

export type QuestStatus = 'in_progress' | 'ready' | 'claimed' | 'open' | 'pending' | 'rejected';
export type SubmissionCategory = 'QUEST' | 'PROJECT' | 'OPEN_SOURCE' | 'GSSOC' | 'HACKATHON';
export type SubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface SubmissionDTO {
  id: string;
  category: SubmissionCategory;
  questId: string | null;
  periodKey: string | null;
  title: string;
  url: string;
  description: string;
  status: SubmissionStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  xpAwarded: number;
  createdAt: string;
}

export interface QuestDTO {
  id: string;
  key: string;
  title: string;
  description: string;
  reward: number;
  verification: 'AUTO' | 'EVIDENCE';
  period: 'DAILY' | 'WEEKLY' | 'ONCE';
  periodKey: string;
  evidenceHint: string | null;
  /** AUTO only: measured by the server from what you actually did. */
  progress: { current: number; target: number; action: string | null } | null;
  status: QuestStatus;
  /** EVIDENCE only: your latest submission for this period. */
  submission: SubmissionDTO | null;
}

export interface ReviewItemDTO extends SubmissionDTO {
  student: {
    name: string | null;
    email: string | null;
    college: string | null;
    year: number | null;
  };
  questTitle: string | null;
  xp: number;
  reviewerName: string | null;
  isOwn: boolean;
}

export const CATEGORY_LABEL: Record<SubmissionCategory, string> = {
  QUEST: 'Quest proof',
  PROJECT: 'Shipped project',
  OPEN_SOURCE: 'Open-source contribution',
  GSSOC: 'GSSoC contributor',
  HACKATHON: 'Hackathon win',
};
