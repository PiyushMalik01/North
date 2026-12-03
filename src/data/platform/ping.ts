/**
 * ping - the inbox.
 *
 * Only the shapes live here. Messages come from the server
 * (`/api/notifications`: notices sent by `notify()` and admin announcements)
 * and from the learner's own activity log (`lib/platform/notifications.ts`).
 * The fixed list of broadcasts that used to sit in this file is gone: admins
 * now publish real announcements from `/admin/announcements`.
 */

export type PingKind = 'system' | 'social' | 'streak' | 'achievement' | 'event' | 'reminder';

export interface Ping {
  id: string;
  kind: PingKind;
  title: string;
  body: string;
  ago: string;
  read: boolean;
}

export const pingKinds: { id: PingKind; label: string }[] = [
  { id: 'reminder', label: 'Reminders' },
  { id: 'streak', label: 'Streak' },
  { id: 'achievement', label: 'Progress' },
  { id: 'event', label: 'Events' },
  { id: 'social', label: 'Community' },
  { id: 'system', label: 'System' },
];
