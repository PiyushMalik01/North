import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { readDimAndAura } from '@/lib/play/state';
import { createSkillTree } from '@/test/db/helpers';
import { addMember, createCollege } from '@/test/db/college-members';

const DAY = 86_400_000;

/** A learner who passed a node and let it go dim, on a platform tree and on a college tree. */
async function setup() {
  const college = await createCollege(`s${Date.now()}.edu`);
  const user = await addMember(college.id);
  const platform = await createSkillTree();
  const owned = await createSkillTree();
  await prisma.skillTree.update({
    where: { id: owned.tree.id },
    data: { ownerType: 'COLLEGE', collegeId: college.id },
  });
  for (const { first } of [platform, owned]) {
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: first.id, status: 'COMPLETED', completedAt: new Date(Date.now() - 30 * DAY) },
    });
    await prisma.nodeMemory.create({
      data: { userId: user.id, skillId: first.id, box: 3, dueAt: new Date(Date.now() + DAY), dimmedAt: new Date(Date.now() - DAY) },
    });
  }
  return { user, platform: platform.first.id, owned: owned.first.id };
}

describe('readDimAndAura on a tree the learner left', () => {
  it('counts a college node while a member, and drops it once the membership is gone', async () => {
    const { user, platform, owned } = await setup();
    const before = await readDimAndAura(user.id);
    expect(before.dim.map((d) => d.skillId).sort()).toEqual([platform, owned].sort());

    await prisma.collegeMember.delete({ where: { userId: user.id } });
    const after = await readDimAndAura(user.id);
    expect(after.dim.map((d) => d.skillId)).toEqual([platform]);
    expect(after.aura).toBeGreaterThan(0);
    expect(after.aura).toBeLessThan(before.aura);
  });
});
