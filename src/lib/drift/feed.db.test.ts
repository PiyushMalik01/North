import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createSkillTree, createUser } from '@/test/db/helpers';
import { driftFor, MIN_PEER_COUNT } from './feed';

const DAY = 86_400_000;
const tag = () => Math.random().toString(36).slice(2, 8);

async function college() {
  const slug = `dr-${tag()}`;
  return prisma.college.create({ data: { name: `College ${slug}`, slug, status: 'APPROVED' } });
}
async function join(userId: string, collegeId: string) {
  await prisma.collegeMember.create({
    data: {
      userId,
      collegeId,
      role: 'STUDENT',
      status: 'ACTIVE',
      verifiedBy: 'PLATFORM_ADMIN',
      verifiedAt: new Date(),
    },
  });
}
async function passes(skillId: string, n: number) {
  const a = await prisma.assessment.create({
    data: {
      type: 'SKILL',
      title: 't',
      description: 't',
      skillId,
      difficulty: 'BEGINNER',
      points: 100,
    },
  });
  for (let i = 0; i < n; i++) {
    const u = await createUser();
    await prisma.assessmentAttempt.create({
      data: {
        userId: u.id,
        assessmentId: a.id,
        status: 'GRADED',
        passed: true,
        scorePercent: 90,
        submittedAt: new Date(),
      },
    });
  }
  return a;
}

describe('the drift feed', () => {
  it('shows upcoming events and open challenges the viewer may see, and hides other colleges', async () => {
    const me = await createUser();
    const mine = await college();
    const theirs = await college();
    await join(me.id, mine.id);
    const t = tag();
    const soon = new Date(Date.now() + 3 * DAY);
    await prisma.event.createMany({
      data: [
        {
          slug: `pub-${t}`,
          kind: 'HACKATHON',
          title: `Public ${t}`,
          host: 'North',
          blurb: 'b',
          startsAt: soon,
        },
        {
          slug: `mine-${t}`,
          kind: 'MEETUP',
          title: `Mine ${t}`,
          host: 'Club',
          blurb: 'b',
          startsAt: soon,
          audience: 'COLLEGE',
          collegeId: mine.id,
        },
        {
          slug: `theirs-${t}`,
          kind: 'MEETUP',
          title: `Theirs ${t}`,
          host: 'Club',
          blurb: 'b',
          startsAt: soon,
          audience: 'COLLEGE',
          collegeId: theirs.id,
        },
        {
          slug: `past-${t}`,
          kind: 'CONTEST',
          title: `Past ${t}`,
          host: 'North',
          blurb: 'b',
          startsAt: new Date(Date.now() - DAY),
        },
      ],
    });
    await prisma.challenge.create({
      data: {
        slug: `ch-${t}`,
        title: `Open ${t}`,
        brief: 'b',
        closesAt: new Date(Date.now() + 5 * DAY),
      },
    });
    await prisma.challenge.create({
      data: {
        slug: `cx-${t}`,
        title: `Other ${t}`,
        brief: 'b',
        collegeId: theirs.id,
        closesAt: new Date(Date.now() + 5 * DAY),
      },
    });

    const titles = (await driftFor(me.id)).map((i) => i.title);
    expect(titles).toContain(`Public ${t}`);
    expect(titles).toContain(`Mine ${t}`);
    expect(titles).toContain(`Challenge: Open ${t}`);
    expect(titles).not.toContain(`Theirs ${t}`);
    expect(titles).not.toContain(`Past ${t}`);
    expect(titles).not.toContain(`Challenge: Other ${t}`);
  });

  it("counts a skill's passes this week only from the privacy floor up, and names no one", async () => {
    const me = await createUser();
    const tree = await createSkillTree();
    const many = await passes(tree.first.id, MIN_PEER_COUNT);
    const few = await passes(tree.second.id, MIN_PEER_COUNT - 1);
    const items = await driftFor(me.id);
    const peer = items.filter((i) => i.kind === 'peer');
    expect(peer.some((i) => i.id.startsWith(`peer:${many.id}:`))).toBe(true);
    expect(peer.some((i) => i.id.startsWith(`peer:${few.id}:`))).toBe(false);
  });

  it("gives a member their college's announcements, and no one else", async () => {
    const me = await createUser();
    const other = await createUser();
    const c = await college();
    await join(me.id, c.id);
    const body = `Exam schedule ${tag()}`;
    await prisma.broadcast.create({ data: { collegeId: c.id, title: 'Exams', body } });
    expect((await driftFor(me.id)).some((i) => i.body === body)).toBe(true);
    expect((await driftFor(other.id)).some((i) => i.body === body)).toBe(false);
  });
});
