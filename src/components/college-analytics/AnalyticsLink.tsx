import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import { btnQuiet } from '@/components/college-content/ui';

/** The way into the placement dashboard from the college page. */
export default function AnalyticsLink({ staff }: { staff: boolean }) {
  return (
    <Panel as="section" className="min-w-0">
      <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em]">
        <BarChart3 size={16} aria-hidden /> Placement dashboard
      </h2>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">
        {staff
          ? 'Placement records, plus how your students are doing: readiness, pass rates and skills proven, with CSV export.'
          : 'Which companies came, what they paid and how each branch did, from the placement cell’s records.'}
      </p>
      <Link href={ROUTES.HUDDLE_COLLEGE_ANALYTICS} className={cn(btnQuiet, 'mt-3')}>
        Open dashboard
      </Link>
    </Panel>
  );
}
