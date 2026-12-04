import type { Metadata } from 'next';
import PaperScreen from '@/components/papers/PaperScreen';

export const metadata: Metadata = { title: 'paper - chart - North' };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // The key resets every piece of state when the learner moves from one paper to another.
  return <PaperScreen key={slug} slug={slug} />;
}
