import { ROUTES } from '@/constants';
import type { PaperScreenConfig } from '@/components/admin/papers/config';
import { MAX_PAPER_SLUG } from '@/lib/papers/schemas';
import { slugLengthProblem, slugRemaining, storedSlug, type StaffCollege } from '@/lib/college-content/logic';
import { papersUrl } from './api';

/** The admin paper screens, set up for one college's staff. */
export function collegePapersConfig(college: StaffCollege, onStatus: (status: number) => void): PaperScreenConfig {
  return {
    base: papersUrl(college.slug),
    listHref: `${ROUTES.HUDDLE_COLLEGE_CONTENT}/papers`,
    ai: false,
    fixedExam: true,
    publishedLabel: 'Published (verified members of your college can see and sit it)',
    collegeSlug: college.slug,
    dialogClass: 'napp',
    onStatus,
    slugProblem: (typed) => slugLengthProblem(college.slug, typed, MAX_PAPER_SLUG),
    slugHint: (typed) => {
      const left = slugRemaining(college.slug, typed, MAX_PAPER_SLUG);
      return <>Stored as <code className="break-all font-bold">{storedSlug(college.slug, typed || '...')}</code>. {left >= 0 ? `${left} characters left.` : `${-left} characters too many.`} It cannot change later.</>;
    },
    header: ({ title, description, actions }) => !actions ? (
      <p className="mb-3.5 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{description}</p>
    ) : (
      <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[var(--ink)]">{title}</h2>
          <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    ),
  };
}
