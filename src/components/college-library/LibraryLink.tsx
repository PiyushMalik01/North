import Link from 'next/link';
import { LibraryBig } from 'lucide-react';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import { btnQuiet } from '@/components/college-content/ui';

/** The way into the study library from the college page. */
export default function LibraryLink() {
  return (
    <Panel as="section" className="min-w-0">
      <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em]">
        <LibraryBig size={16} aria-hidden /> Study library
      </h2>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">
        Syllabus, past exam papers, notes, slides and books for every subject in years 1 to 3.
      </p>
      <Link href={ROUTES.HUDDLE_COLLEGE_LIBRARY} className={cn(btnQuiet, 'mt-3')}>
        Open library
      </Link>
    </Panel>
  );
}
