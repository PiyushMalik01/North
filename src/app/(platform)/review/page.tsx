import { redirect } from 'next/navigation';
import { currentUser, REVIEWER_ROLES } from '@/lib/api/guard';
import { ReviewQueue } from '@/components/review/ReviewQueue';

export const metadata = {
  title: 'proof reviews - North',
  description: 'Approve or reject the proof students submit for XP.',
};

export const dynamic = 'force-dynamic';

/** Reviewers only. The route gate and every review handler check this too. */
export default async function ReviewPage() {
  const user = await currentUser();
  if (!user) redirect('/login?callbackUrl=/review');
  if (!REVIEWER_ROLES.includes(user.role)) redirect('/dashboard');
  return <ReviewQueue />;
}
