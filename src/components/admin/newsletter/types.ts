import type { IssueInput, IssueView } from '@/lib/newsletter/types';

export interface AdminIssue extends IssueView {
  deliveries: Partial<Record<'SENT' | 'FAILED' | 'SKIPPED', number>>;
}

export interface AdminNewsletter {
  issues: AdminIssue[];
  nodes: { id: string; name: string; subscribers: number }[];
  transport: string;
}

export type IssueDraft = IssueInput;
