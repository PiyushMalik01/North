import { DraftQueue } from '@/components/admin/papers/DraftQueue';

export const metadata = { title: 'AI question queue - Admin - North', description: 'Review AI-written practice questions.' };

export default async function DraftsPage({ searchParams }: { searchParams: Promise<{ paperId?: string | string[] }> }) {
  const { paperId } = await searchParams;
  const id = Array.isArray(paperId) ? paperId[0] : paperId;
  return <DraftQueue key={id ?? 'all'} paperId={id || undefined} />;
}
