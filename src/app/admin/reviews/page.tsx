import ReviewQueue from '@/components/admin/ReviewQueue';

export const metadata = {
  title: 'Reviews - Admin - North',
  description: 'Mark written answers that need a person.',
};

export default function ReviewsPage() {
  return <ReviewQueue />;
}
