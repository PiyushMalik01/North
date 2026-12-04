import type { Metadata } from 'next';
import NewsletterView from '@/components/newsletter/NewsletterView';

export const metadata: Metadata = { title: 'newsletter - ping - North' };

export default function Page() {
  return <NewsletterView />;
}
