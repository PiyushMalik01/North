import { redirect } from 'next/navigation';

/**
 * `/profile` used to render a hardcoded page ("Student Name",
 * "student@college.edu", a 3-day streak that contradicted every other screen)
 * and was unreachable from the navigation.
 *
 * The public-facing profile is `/halo`; account editing is `/settings`. This
 * route stays as a redirect so existing links and bookmarks keep working.
 */
export default function ProfilePage() {
  redirect('/settings');
}
