import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants';

/** The mock editor is gone; the real challenges are the practice list. */
export default function CodeSpacesPage() {
  redirect(ROUTES.PROVE_CODE);
}
