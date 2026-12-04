import Link from 'next/link';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import { btnQuiet } from './ui';

/** The way in from the college page, shown to its teachers and college admins. */
export default function ContentLink() {
  return (
    <Panel as="section" className="min-w-0">
      <h2 className="text-[15px] font-bold tracking-[-0.01em]">Subjects and past papers</h2>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">
        Add your college&apos;s own subjects and exam papers. Verified members see them once you publish.
      </p>
      <Link href={ROUTES.HUDDLE_COLLEGE_CONTENT} className={cn(btnQuiet, 'mt-3')}>
        Manage content
      </Link>
    </Panel>
  );
}
