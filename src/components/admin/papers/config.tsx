import { AdminHeader } from '@/components/admin/AdminHeader';
import { ROUTES } from '@/constants';

/**
 * Everything that differs between the platform admin's paper screens and a
 * college's staff screens. The defaults below are the admin behaviour.
 */
export interface PaperScreenConfig {
  /** API base without a trailing slash. */
  base: string;
  /** Page path of the list; an editor lives at `${listHref}/<id>` and `${listHref}/new`. */
  listHref: string;
  header: (a: { title: string; description: string; actions?: React.ReactNode }) => React.ReactNode;
  /** Show the AI question panel and the AI queue link. */
  ai: boolean;
  /** The paper is always a college exam: no source select. */
  fixedExam: boolean;
  publishedLabel: string;
  /** Set for a college: the slug is stored as `<college slug>-<typed>`. */
  collegeSlug?: string;
  /** The hint under the slug field while creating, given what was typed. */
  slugHint?: (typed: string) => React.ReactNode;
  /** A problem with the typed slug beyond the shared rules, or null. */
  slugProblem?: (typed: string) => string | null;
  /** Extra class for portal content (a dialog), so it takes the app palette. */
  dialogClass?: string;
  /** Called with the status of any failed call (a college screen drops to its sign-in or not-staff state). */
  onStatus?: (status: number) => void;
}

export const ADMIN_PAPERS_CONFIG: PaperScreenConfig = {
  base: '/api/admin/papers',
  listHref: ROUTES.ADMIN_PAPERS,
  header: ({ title, description, actions }) => <AdminHeader title={title} description={description}>{actions}</AdminHeader>,
  ai: true,
  fixedExam: false,
  publishedLabel: 'Published (learners can see and sit it)',
};
