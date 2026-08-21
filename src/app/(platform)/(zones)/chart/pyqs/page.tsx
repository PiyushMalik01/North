import type { Metadata } from 'next';
import { ChartView } from '@/components/chart/ChartView';

export const metadata: Metadata = { title: 'past papers — chart — North' };

/** Renders the zone view; it reads the pathname to pick the right section. */
export default function Page() {
  return <ChartView />;
}
