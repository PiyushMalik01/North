import type { Metadata } from 'next';
import MissesSheet from '@/components/mock/MissesSheet';

export const metadata: Metadata = { title: 'what you missed - chart - North' };

export default async function Page({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  return <MissesSheet attemptId={attemptId} />;
}
