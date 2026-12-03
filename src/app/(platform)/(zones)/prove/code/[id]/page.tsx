import { notFound } from 'next/navigation';
import { getChallengePublic } from '@/lib/grader';
import { graderEnabled } from '@/lib/grader/enabled';
import { CodeChallenge } from '@/components/prove/CodeChallenge';

export const dynamic = 'force-dynamic';

export default async function CodeChallengePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const challenge = getChallengePublic(id);
  if (!challenge) notFound();
  return <CodeChallenge key={challenge.id} challenge={challenge} gradingEnabled={graderEnabled()} />;
}
