import type { Metadata } from 'next';
import FirmsView from '@/components/field/FirmsView';

export const metadata: Metadata = { title: 'companies - field - North' };

export default function Page() {
  return <FirmsView />;
}
