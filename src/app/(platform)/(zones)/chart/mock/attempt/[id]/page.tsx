import type { Metadata } from 'next';
import SittingRunner from '@/components/mock/SittingRunner';

export const metadata: Metadata = { title: 'timed sitting - chart - North' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SittingRunner id={id} />;
}
