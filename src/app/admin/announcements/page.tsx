import AnnouncementsManager from '@/components/admin/AnnouncementsManager';

export const metadata = {
  title: 'Announcements - Admin - North',
  description: 'Send a message to every learner on North.',
};

export default function AnnouncementsPage() {
  return <AnnouncementsManager />;
}
