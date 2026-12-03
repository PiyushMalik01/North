/** Wire shapes for /api/submissions and /api/review. */

export type SubmissionCategory = 'PROJECT' | 'OPEN_SOURCE' | 'GSSOC' | 'HACKATHON';
export type SubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface SubmissionDTO {
  id: string;
  category: SubmissionCategory;
  title: string;
  url: string;
  description: string;
  status: SubmissionStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  xpAwarded: number;
  createdAt: string;
}

export interface ReviewItemDTO extends SubmissionDTO {
  student: {
    name: string | null;
    email: string | null;
    college: string | null;
    year: number | null;
  };
  xp: number;
  reviewerName: string | null;
  isOwn: boolean;
}

export const CATEGORY_LABEL: Record<SubmissionCategory, string> = {
  PROJECT: 'Shipped project',
  OPEN_SOURCE: 'Open-source contribution',
  GSSOC: 'GSSoC contributor',
  HACKATHON: 'Hackathon win',
};
