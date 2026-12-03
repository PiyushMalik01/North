import type { Metadata } from 'next';
import { TraceView } from '@/components/trace/TraceView';

export const metadata: Metadata = { title: 'skill map - trace - North' };

/** Renders the zone view; it reads the pathname to pick the right section. */
export default function Page() {
  return <TraceView />;
}
