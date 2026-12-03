import LessonReviewQueue from '@/components/admin/LessonReviewQueue';

export const metadata = {
  title: 'Lessons - Admin - North',
  description: 'Review AI-drafted and flagged lessons.',
};

export default function LessonsPage() {
  return <LessonReviewQueue />;
}
