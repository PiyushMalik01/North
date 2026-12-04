import DiveView from '@/components/dive/DiveView';
import { listChallengesPublic } from '@/lib/grader';
import { graderEnabled } from '@/lib/grader/enabled';

export const metadata = { title: 'dive - North' };
export const dynamic = 'force-dynamic';

export default function DivePage() {
  // Only the public view of each challenge: starters and sample tests, never a hidden test.
  return <DiveView challenges={listChallengesPublic()} enabled={graderEnabled()} />;
}
