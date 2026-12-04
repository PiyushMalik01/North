import type { Metadata } from 'next';
import AttemptScreen from '@/components/papers/AttemptScreen';

export const metadata: Metadata = { title: 'attempt - chart - North' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AttemptScreen key={id} id={id} />;
}
