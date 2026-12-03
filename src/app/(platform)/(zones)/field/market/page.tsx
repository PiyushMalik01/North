import type { Metadata } from 'next';
import { FieldView } from '@/components/field/FieldView';

export const metadata: Metadata = { title: 'skill demand - field - North' };

/** Renders the zone view; it reads the pathname to pick the right section. */
export default function Page() {
  return <FieldView />;
}
