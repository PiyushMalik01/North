import { Suspense } from 'react';
import type { Metadata } from 'next';
import MockView from '@/components/mock/MockView';

export const metadata: Metadata = { title: 'mock exams - chart - North' };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <MockView />
    </Suspense>
  );
}
