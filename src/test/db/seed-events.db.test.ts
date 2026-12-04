import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { seedEvents } from '../../../prisma/seeds/events';

vi.spyOn(console, 'log').mockImplementation(() => {});

describe('seedEvents', () => {
  it('does nothing without demo content', async () => {
    await seedEvents(prisma, false);
    expect(await prisma.event.count()).toBe(0);
  });

  it('creates only free slugs and never overwrites an existing row', async () => {
    await prisma.event.create({
      data: { slug: 'winter-frost-hack', kind: 'MEETUP', title: 'Mine', host: 'Me', blurb: 'My own event row', startsAt: new Date(Date.now() + 86_400_000), capacity: 7 },
    });
    await seedEvents(prisma, true);
    const total = await prisma.event.count();
    await seedEvents(prisma, true);
    expect(await prisma.event.count()).toBe(total);
    expect(total).toBeGreaterThan(1);
    expect(await prisma.event.findUniqueOrThrow({ where: { slug: 'winter-frost-hack' } })).toMatchObject({ title: 'Mine', capacity: 7, kind: 'MEETUP' });
  });
});
