import type { Metadata } from 'next';
import SubjectsView from '@/components/chart/SubjectsView';

export const metadata: Metadata = {
  title: 'chart - North',
};

export default function ChartPage() {
  return <SubjectsView />;
}
