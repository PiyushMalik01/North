import type { Metadata } from 'next';
import RolesView from '@/components/field/RolesView';

export const metadata: Metadata = { title: 'roles - field - North' };

export default function Page() {
  return <RolesView />;
}
