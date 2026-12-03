import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { loadProfile } from '@/lib/profile/service';
import { SettingsView } from '@/components/settings/SettingsView';

export const metadata = {
  title: 'settings - North',
  description: 'Your account and preferences.',
};

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?callbackUrl=/settings');

  const profile = await loadProfile(session.user.id);
  return <SettingsView profile={profile} />;
}
