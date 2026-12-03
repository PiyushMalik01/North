/**
 * ping - the inbox.
 *
 * This file holds only messages that genuinely come from outside the learner:
 * announcements, event notices, and things other people did. Anything that
 * asserts a fact about *you* - "7-day streak", "gleam earned", "you placed in
 * the top 30%" - used to be hardcoded here too, which meant the inbox happily
 * congratulated a brand new account on a streak it had never run. Those are now
 * generated from the activity log in `lib/platform/notifications.ts`.
 */

export type PingKind = 'system' | 'social' | 'streak' | 'achievement' | 'event';

export interface Ping {
  id: string;
  kind: PingKind;
  title: string;
  body: string;
  ago: string;
  read: boolean;
}

/** Broadcasts. Same for everybody, and none of them claim to know you. */
export const pings: Ping[] = [
  {
    id: 'p-event-mock',
    kind: 'event',
    title: 'Mock Interview Sprint is open',
    body: 'A 48-hour interview prep challenge opened this morning. Places are limited and go in order of registration.',
    ago: '12h ago',
    read: false,
  },
  {
    id: 'p-social-rooms',
    kind: 'social',
    title: 'The DSA room is busy this week',
    body: 'Twelve new threads since Monday, mostly on two-pointer problems. Worth a look if you are stuck on the same set.',
    ago: '1d ago',
    read: false,
  },
  {
    id: 'p-system-maintenance',
    kind: 'system',
    title: 'Scheduled maintenance tonight, 02:00 IST',
    body: 'North will be offline for roughly 15 minutes for a database upgrade. Nothing you have saved will be affected.',
    ago: '2d ago',
    read: true,
  },
  {
    id: 'p-event-results',
    kind: 'event',
    title: 'System Design Deep-Dive has wrapped',
    body: 'Results and the recorded walkthrough are up in flare. Open to everyone, entrant or not.',
    ago: '6d ago',
    read: true,
  },
  {
    id: 'p-system-crest',
    kind: 'system',
    title: 'Crest export is coming',
    body: 'The shareable skill passport is in build. When it lands, everything you have proven exports as one verifiable page.',
    ago: '1w ago',
    read: true,
  },
];

export const pingKinds: { id: PingKind; label: string }[] = [
  { id: 'streak', label: 'Streak' },
  { id: 'achievement', label: 'Progress' },
  { id: 'event', label: 'Events' },
  { id: 'social', label: 'Community' },
  { id: 'system', label: 'System' },
];
