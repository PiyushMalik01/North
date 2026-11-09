import type { PrismaClient } from '@prisma/client';
import { log } from './context';

/**
 * Pending proof for the review queue, so a reviewer has something to look at
 * in a demo. Demo content: only with SEED_DEMO_CONTENT. Deterministic ids and
 * PENDING-only upserts, so a re-run never overwrites a real decision.
 */
const ITEMS = [
  {
    id: 'demo-sub-aanya-oss',
    email: 'aanya@north.dev',
    category: 'OPEN_SOURCE' as const,
    title: 'Fixed keyboard focus in the docs search',
    url: 'https://github.com/withastro/starlight/pull/2101',
    urlKey: 'github.com/withastro/starlight/pull/2101',
    description:
      'Merged PR that restores visible focus on the search dialog and adds an a11y test.',
  },
  {
    id: 'demo-sub-rohan-hack',
    email: 'rohan@north.dev',
    category: 'HACKATHON' as const,
    title: 'Second place, Smart India Hackathon internal round',
    url: 'https://devfolio.co/projects/campus-lost-and-found',
    urlKey: 'devfolio.co/projects/campus-lost-and-found',
    description:
      'Team of four; I built the API and the matching logic. Certificate linked on the project page.',
  },
  {
    id: 'demo-sub-meera-gssoc',
    email: 'meera@north.dev',
    category: 'GSSOC' as const,
    title: 'Accepted as a GSSoC contributor',
    url: 'https://gssoc.girlscript.tech/leaderboard',
    urlKey: 'gssoc.girlscript.tech/leaderboard',
    description:
      'Selected for GirlScript Summer of Code; my profile is on the contributor leaderboard as meera-k.',
  },
];

export async function seedProof(prisma: PrismaClient, demo: boolean): Promise<void> {
  if (!demo) {
    log('✓ demo submissions skipped (set SEED_DEMO_CONTENT=true to include them)');
    return;
  }
  let n = 0;
  for (const item of ITEMS) {
    const user = await prisma.user.findUnique({
      where: { email: item.email },
      select: { id: true },
    });
    if (!user) continue;
    const existing = await prisma.submission.findUnique({
      where: { id: item.id },
      select: { status: true },
    });
    if (existing && existing.status !== 'PENDING') continue;
    const { email: _email, ...data } = item;
    void _email;
    await prisma.submission.upsert({
      where: { id: item.id },
      create: { ...data, userId: user.id },
      update: { title: data.title, description: data.description },
    });
    n += 1;
  }
  log(`✓ demo submissions: ${n} waiting for review`);
}
