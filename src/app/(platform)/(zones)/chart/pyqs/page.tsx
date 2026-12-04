import { Suspense } from 'react';
import type { Metadata } from 'next';
import PaperList from '@/components/papers/PaperList';

export const metadata: Metadata = { title: 'past papers - chart - North' };

export default function Page() {
  // PaperList reads ?tree with useSearchParams; the boundary keeps the rest prerendered.
  return (
    <Suspense>
      <PaperList />
    </Suspense>
  );
}
