export const EVENT_KINDS = ['HACKATHON', 'CONTEST', 'WORKSHOP', 'MEETUP'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export type Audience = 'PUBLIC' | 'COLLEGE' | 'COMMUNITY';

interface Named {
  name: string;
  slug: string;
}

/** One event as `GET /api/events` returns it. */
export interface EventItem {
  slug: string;
  kind: EventKind;
  title: string;
  host: string;
  blurb: string;
  tags: string[];
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  url: string | null;
  capacity: number | null;
  prize: string | null;
  featured: boolean;
  audience: Audience;
  college: Named | null;
  community: Named | null;
  /** Null when there is no limit. */
  spotsLeft: number | null;
  registered: boolean;
  registrationCount: number;
}

export interface EventPage {
  events: EventItem[];
  nextCursor: string | null;
}

/** "Sat, 28 Jun, 6:30 pm" in the learner's own time zone. */
export function formatWhen(startsAt: string, endsAt: string | null): string {
  const start = new Date(startsAt);
  const day = start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  if (!endsAt) return `${day}, ${time(start)}`;
  const end = new Date(endsAt);
  return end.toDateString() === start.toDateString()
    ? `${day}, ${time(start)} to ${time(end)}`
    : `${day}, ${time(start)} to ${end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}

/** Who may come, when it is not everyone. */
export function audienceLabel(ev: Pick<EventItem, 'audience' | 'college' | 'community'>): string | null {
  if (ev.audience === 'COLLEGE') return `Only for ${ev.college?.name ?? 'one college'}`;
  if (ev.audience === 'COMMUNITY') return `Only for the ${ev.community?.name ?? 'community'} community`;
  return null;
}
