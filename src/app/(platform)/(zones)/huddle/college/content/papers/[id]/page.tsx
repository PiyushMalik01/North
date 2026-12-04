import { CollegePaperScreen } from '@/components/college-content/CollegePaperScreen';

export const metadata = { title: 'edit past paper · huddle - North' };

export default async function EditCollegePaperPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CollegePaperScreen id={id} />;
}
