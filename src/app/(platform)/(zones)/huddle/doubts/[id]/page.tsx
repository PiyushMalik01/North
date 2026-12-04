import DoubtView from '@/components/doubts/DoubtView';

export const metadata = { title: 'huddle · doubt — North' };

export default async function HuddleDoubtPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DoubtView key={id} id={id} />;
}
