import { PaperEditor } from '@/components/admin/papers/PaperEditor';

export const metadata = { title: 'Edit paper - Admin - North' };

export default async function EditPaperPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaperEditor key={id} id={id} />;
}
