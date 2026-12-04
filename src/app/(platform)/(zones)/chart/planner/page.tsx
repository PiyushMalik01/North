import type { Metadata } from 'next';
import LifePlanner from '@/components/planner/LifePlanner';

export const metadata: Metadata = { title: 'life planner - chart - North' };

export default function Page() {
  return <LifePlanner />;
}
