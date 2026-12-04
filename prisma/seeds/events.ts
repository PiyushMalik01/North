import type { EventKind, PrismaClient } from '@prisma/client';
import { log } from './context';

/**
 * Demo events (hackathons, contests, workshops, meetups).
 *
 * They are invented, so they only run with `SEED_DEMO_CONTENT=true`; production
 * must not get them. Creates an event only when its slug is free; an existing row is never touched.
 * Dates fall a few days after the run.
 */

const DAY = 86_400_000;

interface Demo {
  slug: string;
  kind: EventKind;
  title: string;
  host: string;
  blurb: string;
  tags: string[];
  capacity: number;
  inDays: number;
  featured?: boolean;
}

const EVENTS: Demo[] = [
  {
    slug: 'winter-frost-hack',
    kind: 'HACKATHON',
    title: 'Winter Frost Hack',
    host: 'North × MLH',
    blurb:
      'Build something audacious in 36 hours. Open to all tracks - AI, systems, web, hardware. Prizes, mentors, and enough cold brew to survive the night.',
    tags: ['AI', 'Open Track', '36 hrs', 'Prizes'],
    capacity: 200,
    inDays: 5,
    featured: true,
  },
  {
    slug: 'weekly-algo-sprint',
    kind: 'CONTEST',
    title: 'Weekly Algo Sprint #18',
    host: 'North Prove Team',
    blurb:
      'Five problems, 90 minutes, global leaderboard. From warm-up greedy to a spicy DP closer. Sharpen your edge every Sunday.',
    tags: ['DSA', 'Timed', 'Leaderboard'],
    capacity: 500,
    inDays: 9,
  },
  {
    slug: 'react-deep-dive',
    kind: 'WORKSHOP',
    title: 'React 19 Deep Dive',
    host: 'Aarav Mehta · Staff Eng',
    blurb:
      'Server components, use(), and the new compiler in a live coding session. Bring your laptop - the second half is hands-on.',
    tags: ['React', 'Frontend', 'Live Coding'],
    capacity: 60,
    inDays: 12,
  },
  {
    slug: 'system-design-blitz',
    kind: 'CONTEST',
    title: 'System Design Blitz',
    host: 'North Drift Team',
    blurb:
      'Design a distributed system under time pressure and get scored by a panel of senior engineers. Written submissions reviewed live.',
    tags: ['System Design', 'Intermediate', 'Feedback'],
    capacity: 80,
    inDays: 16,
  },
  {
    slug: 'founders-meetup',
    kind: 'MEETUP',
    title: 'Student Founders Night',
    host: 'North × YC Alumni',
    blurb:
      'Casual evening with founders who shipped while still in college. Pitches welcome, roasting encouraged, ideas stolen at your own risk.',
    tags: ['Startup', 'Networking', 'In-Person'],
    capacity: 100,
    inDays: 20,
  },
  {
    slug: 'git-internals-workshop',
    kind: 'WORKSHOP',
    title: 'Git Internals: Beyond the Commands',
    host: 'Priya Nair · Open Source Lead',
    blurb:
      'Objects, refs, the index - how Git actually stores your history. You\'ll leave able to rescue any disaster and impress any interviewer.',
    tags: ['Git', 'DevTools', 'Beginner-Friendly'],
    capacity: 40,
    inDays: 24,
  },
  {
    slug: 'css-art-jam',
    kind: 'CONTEST',
    title: 'CSS Art Jam',
    host: 'North Design Guild',
    blurb:
      'Pure CSS only - no JavaScript, no images. Theme revealed at noon. Community vote decides the winner. The bar is always unreasonably high.',
    tags: ['CSS', 'Creative', 'Community Vote'],
    capacity: 150,
    inDays: 28,
  },
];

export async function seedEvents(prisma: PrismaClient, demo: boolean): Promise<void> {
  if (!demo) return;
  for (const { inDays, ...e } of EVENTS) {
    const startsAt = new Date(Date.now() + inDays * DAY);
    const data = { ...e, startsAt, endsAt: new Date(startsAt.getTime() + 3 * 3_600_000), audience: 'PUBLIC' as const };
    if (await prisma.event.findUnique({ where: { slug: e.slug }, select: { id: true } })) continue;
    await prisma.event.create({ data });
  }
  log(`events: ${EVENTS.length} demo events`);
}
