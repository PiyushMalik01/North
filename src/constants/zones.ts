/**
 * The full platform nav map. Lexicon: docs/brand/lexicon.md
 *
 * Top-level zones render in the sticky top bar (group: 'main' on the left,
 * 'utility' on the right). Zones with `subs` show a bottom-center pill with a
 * rolling-ball sub-nav when you're inside them.
 */
export interface SubRoute {
  label: string;
  href: string;
}

export interface NavZone {
  id: string;
  label: string;
  href: string;
  group: 'main' | 'utility';
  hint: string; // placeholder copy for the stub page
  subs?: SubRoute[]; // first sub lives at the zone's base href
}

export const ZONES: NavZone[] = [
  {
    id: 'nest',
    label: 'nest',
    href: '/dashboard',
    group: 'main',
    hint: 'your home in the cold - stats, streak, nor, and your beam today.',
  },
  {
    id: 'trace',
    label: 'trace',
    href: '/trace',
    group: 'main',
    hint: 'the route north - your skill path and roadmap.',
    subs: [
      { label: 'roadmaps', href: '/trace' },
      { label: 'courses', href: '/trace/courses' },
      { label: 'skill map', href: '/trace/map' },
    ],
  },
  {
    id: 'dive',
    label: 'dive',
    href: '/dive',
    group: 'main',
    hint: 'go deep - codespaces, where you build and make things.',
  },
  {
    id: 'prove',
    label: 'prove',
    href: '/prove',
    group: 'main',
    hint: "don't claim the skill - prove it. coding, reasoning, rapid-fire.",
    subs: [
      { label: 'assessments', href: '/prove' },
      { label: 'coding challenges', href: '/prove/code' },
    ],
  },
  {
    id: 'spark',
    label: 'spark',
    href: '/spark',
    group: 'main',
    hint: 'quests and tasks - small wins that move you forward.',
    subs: [
      { label: 'quests', href: '/spark' },
      { label: 'stack', href: '/spark/stack' },
      { label: 'arcade', href: '/spark/arcade' },
      { label: 'Daily One-Shot', href: '/spark/daily' },
      { label: 'Daily Bug', href: '/spark/bug' },
      { label: 'Relight', href: '/spark/relight' },
    ],
  },
  {
    id: 'drift',
    label: 'drift',
    href: '/drift',
    group: 'main',
    hint: "what's moving in your field - the feed drifts in here.",
  },
  {
    id: 'huddle',
    label: 'huddle',
    href: '/huddle',
    group: 'main',
    hint: 'the warm gathering - community, rooms, and chat.',
    subs: [
      { label: 'rooms', href: '/huddle' },
      { label: 'chat', href: '/huddle/chat' },
      { label: 'flock', href: '/huddle/flock' },
      { label: 'college', href: '/huddle/college' },
      { label: 'doubts', href: '/huddle/doubts' },
    ],
  },
  {
    id: 'flare',
    label: 'flare',
    href: '/flare',
    group: 'main',
    hint: 'live events - hackathons, contests, and college challenges.',
    subs: [
      { label: 'events', href: '/flare' },
      { label: 'challenges', href: '/flare/challenges' },
    ],
  },
  {
    id: 'perch',
    label: 'perch',
    href: '/perch',
    group: 'main',
    hint: 'the standings - leaderboards, opt-in.',
  },
  {
    id: 'field',
    label: 'field',
    href: '/field',
    group: 'main',
    hint: 'career & market - where the field is heading.',
    subs: [
      { label: 'roles', href: '/field' },
      { label: 'companies', href: '/field/firms' },
      { label: 'skill demand', href: '/field/market' },
    ],
  },
  {
    id: 'chart',
    label: 'chart',
    href: '/chart',
    group: 'main',
    hint: 'plan your terms - subjects, timetable, pyqs, mock exams.',
    subs: [
      { label: 'subjects', href: '/chart' },
      { label: 'timetable', href: '/chart/timetable' },
      { label: 'life planner', href: '/chart/planner' },
      { label: 'past papers', href: '/chart/pyqs' },
      { label: 'mock exams', href: '/chart/mock' },
    ],
  },

  // ── utility (right side of the bar) ──
  {
    id: 'ping',
    label: 'ping',
    href: '/ping',
    group: 'utility',
    hint: 'messages in - broadcasts, reminders, and your newsletter.',
    subs: [
      { label: 'inbox', href: '/ping' },
      { label: 'newsletter', href: '/ping/newsletter' },
    ],
  },
  {
    id: 'halo',
    label: 'halo',
    href: '/halo',
    group: 'utility',
    hint: 'you - your record, trail, stats, and gleams.',
  },
];

export const MAIN_ZONES = ZONES.filter((z) => z.group === 'main');
export const UTILITY_ZONES = ZONES.filter((z) => z.group === 'utility');

/** The zone that owns the current path (matches base href or any sub of it). */
export function activeZone(pathname: string): NavZone | undefined {
  return ZONES.find((z) => pathname === z.href || pathname.startsWith(z.href + '/'));
}
