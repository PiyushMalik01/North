import { SubjectView } from '@/components/college-library/SubjectView';

export const metadata = { title: 'subject · study library - North' };

export default async function CollegeSubjectPage({
  params,
}: {
  params: Promise<{ subject: string }>;
}) {
  const { subject } = await params;
  return <SubjectView slug={subject} />;
}
