import { NestDashboard } from '@/components/nest/dash/NestDashboard';

export const metadata = {
  title: 'nest - North',
  description: 'Your home in the cold. Find your north.',
};

export default function NestPage() {
  return <NestDashboard />;
}
