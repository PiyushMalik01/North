import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants';

// The papers list lives on the content home; this is where a deleted paper lands.
export default function CollegePapersPage() {
  redirect(ROUTES.HUDDLE_COLLEGE_CONTENT);
}
