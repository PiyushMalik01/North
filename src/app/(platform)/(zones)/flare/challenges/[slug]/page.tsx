import { ChallengeDetail } from '@/components/flare/ChallengeDetail';

export const metadata = { title: 'challenge - North' };

type Props = { params: Promise<{ slug: string }> };

export default async function ChallengePage({ params }: Props) {
  const { slug } = await params;
  // Keyed by slug: two challenges never share state.
  return <ChallengeDetail key={slug} slug={slug} />;
}
