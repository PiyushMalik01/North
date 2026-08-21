import { redirect } from 'next/navigation';

/**
 * `/profile` used to be a separate page showing "Student Name",
 * "student@college.edu" and "5 of 17 skills" — none of it real, and all of it
 * duplicating halo. One profile, one route.
 */
export default function ProfilePage() {
  redirect('/halo');
}
