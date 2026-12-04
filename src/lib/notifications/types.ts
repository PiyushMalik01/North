/**
 * Shapes shared by the inbox service, its routes and the ping screen.
 * Safe to import from client code: no server modules here.
 */

export const NOTIFICATION_KINDS = [
  'SYSTEM',
  'SOCIAL',
  'STREAK',
  'ACHIEVEMENT',
  'EVENT',
  'REMINDER',
] as const;

export type NotificationKindName = (typeof NOTIFICATION_KINDS)[number];

/** One row of the inbox, as the API returns it. */
export interface InboxEntry {
  /** `n:<id>` for a personal notification, `a:<id>` for an announcement. */
  id: string;
  source: 'personal' | 'announcement';
  kind: NotificationKindName;
  title: string;
  body: string;
  link: string | null;
  /** ISO time the message was created or published. */
  at: string;
  read: boolean;
}

export interface InboxPayload {
  items: InboxEntry[];
  unread: number;
}

export const TITLE_MAX = 140;
export const BODY_MAX = 2000;
export const KEY_MAX = 160;

/**
 * Only in-app paths may be linked: a leading single slash, no scheme, no
 * protocol-relative `//host`, no backslash tricks.
 */
export function isInternalLink(link: string): boolean {
  return /^\/(?![/\\])[^\s]*$/.test(link) && link.length <= 300;
}
