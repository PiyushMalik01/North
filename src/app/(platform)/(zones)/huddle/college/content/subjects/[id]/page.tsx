import { SubjectEditor } from '@/components/college-content/SubjectEditor';

export const metadata = { title: 'edit subject · huddle - North' };

export default async function EditSubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SubjectEditor id={id} />;
}
