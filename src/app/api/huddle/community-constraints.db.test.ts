import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createUser } from '@/test/db/helpers';

async function setup() {
  const [a, b] = [await createUser(), await createUser()];
  const community = await prisma.community.create({
    data: { slug: `c-${a.id}`, name: 'c', description: 'd' },
  });
  const post = await prisma.post.create({
    data: { communityId: community.id, authorId: b.id, title: 't', body: 'b' },
  });
  return { a, b, post };
}

describe('community schema constraints', () => {
  it('rejects bad awards', async () => {
    const { a, b, post } = await setup();
    const award = (data: object) =>
      prisma.award.create({
        data: { giverId: a.id, receiverId: b.id, postId: post.id, kind: 'HELPFUL', ...data },
      });
    await expect(award({ receiverId: a.id })).rejects.toThrow(/Award_no_self_check/);
    await expect(award({ postId: null })).rejects.toThrow(/Award_single_target_check/);
    const comment = await prisma.comment.create({
      data: { postId: post.id, authorId: b.id, body: 'x' },
    });
    await expect(award({ commentId: comment.id })).rejects.toThrow(/Award_single_target_check/);
    await award({});
    await expect(award({})).rejects.toThrow(/Unique constraint/);
  });

  it('rejects a self block', async () => {
    const { a } = await setup();
    await expect(
      prisma.userBlock.create({ data: { blockerId: a.id, blockedId: a.id } }),
    ).rejects.toThrow(/UserBlock_no_self_check/);
  });

  it('allows one automatic report per post', async () => {
    const { post } = await setup();
    const auto = () => prisma.report.create({ data: { postId: post.id, reason: 'SPAM' } });
    await auto();
    await expect(auto()).rejects.toThrow(/Unique constraint/);
  });

  it('rejects a repeated clientId in one thread from one sender', async () => {
    const { a } = await setup();
    const thread = await prisma.thread.create({ data: {} });
    const send = () =>
      prisma.message.create({
        data: { threadId: thread.id, senderId: a.id, body: 'hi', clientId: 'k1' },
      });
    await send();
    await expect(send()).rejects.toThrow(/Unique constraint/);
  });
});
