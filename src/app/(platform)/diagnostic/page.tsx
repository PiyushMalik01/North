import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants';

/** The skip checks moved into the real skill tests, so the old address goes to them. */
export default function DiagnosticPage() {
  redirect(ROUTES.PROVE);
}
