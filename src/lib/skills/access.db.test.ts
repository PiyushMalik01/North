import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { findNode, readNode, readTrees } from './service';
import { PRIMARY_TREE_SLUG } from './primary';
import { resolveNode } from '@/lib/assessments/node';
import { GET as getSummary, POST as postStart } from '@/app/api/assessments/route';
import { POST as postNodeStart } from '@/app/api/skills/[id]/start/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { signInAs } from '@/test/db/session';

/** A published tree owned by a fresh college. */
async function collegeTree() {
  const college = await createCollege(`c${Date.now()}.edu`);
  const made = await createSkillTree();
  await prisma.skillTree.update({
    where: { id: made.tree.id },
    data: { ownerType: 'COLLEGE', collegeId: college.id },
  });
  return { college, ...made };
}

const sees = async (userId: string, treeId: string) =>
  (await readTrees(userId)).some((t) => t.id === treeId);

describe('a node slug shared by two trees', () => {
  it('resolves inside its own tree, and a bare slug only in the primary skill tree', async () => {
    const user = await createUser();
    const primary = await createSkillTree();
    const other = await createSkillTree();
    await prisma.skillTree.update({ where: { id: primary.tree.id }, data: { slug: PRIMARY_TREE_SLUG } });

    expect((await readNode(user.id, 'first', PRIMARY_TREE_SLUG)).id).toBe(primary.first.id);
    expect((await readNode(user.id, 'first', other.tree.slug)).id).toBe(other.first.id);
    expect((await readNode(user.id, 'first')).id).toBe(primary.first.id);
    expect((await readNode(null, 'first')).id).toBe(primary.first.id);
  });

  it('never guesses between other trees when the primary tree lacks the slug', async () => {
    // A slug exactly one other skill track has does resolve: see find-node.db.test.ts.
    const user = await createUser();
    await createSkillTree();
    await createSkillTree();
    expect(await findNode(user.id, 'first')).toBeNull();
  });
});

describe('the retired check', () => {
  it('answers for the node the ref resolves to, not a namesake in another tree', async () => {
    const user = await createUser();
    const other = await createSkillTree();
    await prisma.skillNode.update({ where: { id: other.first.id }, data: { retiredAt: new Date() } });
    await expect(resolveNode(user.id, 'first')).rejects.toMatchObject({ status: 404 });

    const primary = await createSkillTree({ slug: PRIMARY_TREE_SLUG });
    await prisma.skillNode.update({ where: { id: primary.first.id }, data: { retiredAt: new Date() } });
    await expect(resolveNode(user.id, 'first')).rejects.toMatchObject({ status: 409 });
  });
});

describe('a college-owned tree', () => {
  it('is invisible to a non-member and to a PENDING member', async () => {
    const { college, tree, first } = await collegeTree();
    const outsider = await createUser();
    const pending = await addPending(college.id);
    for (const user of [outsider, pending]) {
      expect(await sees(user.id, tree.id)).toBe(false);
      await expect(readNode(user.id, first.id)).rejects.toMatchObject({ status: 404 });
      await expect(readNode(user.id, 'first', tree.slug)).rejects.toMatchObject({ status: 404 });
    }
    await expect(readNode(null, first.id)).rejects.toMatchObject({ status: 404 });
  });

  it('is visible to an ACTIVE member and to a platform admin', async () => {
    const { college, tree, first } = await collegeTree();
    const member = await addMember(college.id);
    const admin = await createUser('ADMIN');
    for (const user of [member, admin]) {
      expect(await sees(user.id, tree.id)).toBe(true);
      expect((await readNode(user.id, first.id)).id).toBe(first.id);
    }
  });

  it('is not shown to a member of another college', async () => {
    const { tree } = await collegeTree();
    const elsewhere = await addMember((await createCollege(`x${Date.now()}.edu`)).id);
    expect(await sees(elsewhere.id, tree.id)).toBe(false);
  });

  it('refuses to start or describe a test, or start a node, as not found', async () => {
    const { first } = await collegeTree();
    const outsider = await createUser();
    signInAs(outsider);

    const start = await postStart(jsonRequest('/api/assessments', { skill: first.id }), NO_PARAMS);
    expect(start.status).toBe(404);
    const summary = await getSummary(getRequest(`/api/assessments?skill=${first.id}`), NO_PARAMS);
    expect(summary.status).toBe(404);
    const node = await postNodeStart(jsonRequest(`/api/skills/${first.id}/start`, {}), {
      params: Promise.resolve({ id: first.id }),
    });
    expect(node.status).toBe(404);
    expect(await prisma.userSkillProgress.count({ where: { userId: outsider.id } })).toBe(0);
  });
});

describe('tree kinds', () => {
  it('leaves a SUBJECT tree out of the default read and serves it when asked for', async () => {
    const user = await createUser();
    const skill = await createSkillTree();
    const subject = await createSkillTree();
    await prisma.skillTree.update({ where: { id: subject.tree.id }, data: { kind: 'SUBJECT' } });

    expect((await readTrees(user.id)).map((t) => t.id)).toEqual([skill.tree.id]);
    expect((await readTrees(user.id, 'SUBJECT')).map((t) => t.id)).toEqual([subject.tree.id]);
  });
});
