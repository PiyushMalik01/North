import type { PrismaClient } from '@prisma/client';
import { log } from './context';
import type { SeededUsers } from './users';

/**
 * Huddle communities, and optionally a small amount of demo conversation.
 *
 * Communities are always seeded - they are structural, and a user cannot post
 * without one. Posts, comments, votes and DMs are demo *content* and only appear
 * when `SEED_DEMO_CONTENT=true`, because they put words in real accounts' mouths.
 *
 * Everything upserts against a fixed id. Nothing is deleted: the old script ran
 * `deleteMany()` over eight tables on every invocation.
 */

const COMMUNITIES = [
  { slug: 'web-dev', name: 'Web Dev', description: 'Everything frontend, backend, and the stack in between.' },
  { slug: 'placement-prep', name: 'Placement Prep', description: 'DSA, OAs, interviews, and landing the offer.' },
  { slug: 'react', name: 'React', description: 'Hooks, server components, and the React ecosystem.' },
  { slug: 'daily-bug', name: 'Daily Bug', description: 'Talk about the day’s bug once you have had your try.' },
];

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000);

export async function seedCommunities(
  prisma: PrismaClient,
  users: SeededUsers,
  demo: boolean
): Promise<void> {
  const communityIds: Record<string, string> = {};
  for (const c of COMMUNITIES) {
    const row = await prisma.community.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description },
      create: c,
      select: { id: true },
    });
    communityIds[c.slug] = row.id;

    // Every seeded account joins every seeded community, so the feed is not
    // empty and `joined` reflects something real.
    for (const userId of Object.values(users.ids)) {
      await prisma.membership.upsert({
        where: { userId_communityId: { userId, communityId: row.id } },
        update: {},
        create: { userId, communityId: row.id },
      });
    }
  }

  if (!demo) {
    log(`✓ communities: ${COMMUNITIES.length} (set SEED_DEMO_CONTENT=true for demo posts)`);
    return;
  }

  const uid = (short: string) => users.ids[`${short}@north.dev`];

  const posts = [
    {
      id: 'seed-post-server-components',
      community: 'web-dev',
      author: 'aanya',
      title: 'Server Components finally clicked for me',
      body: "Spent a week confused, then realized: they run on the server, never ship JS, and you compose client islands inside them. Here's the mental model that fixed it.",
      ageMin: 180,
      comments: [
        {
          id: 'seed-c-1',
          author: 'rohan',
          body: 'The "islands inside server trees" framing is exactly it. Saved me too.',
          replies: [{ id: 'seed-c-1a', author: 'aanya', body: 'Right? Wish the docs led with that.' }],
        },
        {
          id: 'seed-c-2',
          author: 'kabir',
          body: 'Does this mean useEffect is basically dead for data fetching?',
          replies: [],
        },
      ],
    },
    {
      id: 'seed-post-google-oa',
      community: 'placement-prep',
      author: 'rohan',
      title: 'Cleared the Google OA - here is what actually mattered',
      body: 'Two medium DP problems and one graph. Speed > cleverness. Practice the patterns, not 500 random problems.',
      ageMin: 320,
      comments: [
        { id: 'seed-c-3', author: 'meera', body: 'Which DP patterns specifically? Knapsack family?', replies: [] },
        { id: 'seed-c-4', author: 'kabir', body: 'Congrats! How long did you grind?', replies: [] },
      ],
    },
    {
      id: 'seed-post-use-optimistic',
      community: 'react',
      author: 'meera',
      title: 'useOptimistic is underrated',
      body: 'Built a like button that feels instant with zero spinner code. Rollback on error is automatic. Try it.',
      ageMin: 90,
      comments: [
        { id: 'seed-c-5', author: 'aanya', body: 'Pairs beautifully with server actions.', replies: [] },
      ],
    },
  ];

  for (const p of posts) {
    const authorId = uid(p.author);
    if (!authorId) continue;

    await prisma.post.upsert({
      where: { id: p.id },
      update: { title: p.title, body: p.body },
      create: {
        id: p.id,
        communityId: communityIds[p.community],
        authorId,
        title: p.title,
        body: p.body,
        // score is NOT seeded to an invented number. It is derived from the
        // votes below, so `Post.score` and the vote rows agree from row one.
        createdAt: minsAgo(p.ageMin),
      },
    });

    for (const c of p.comments) {
      await prisma.comment.upsert({
        where: { id: c.id },
        update: { body: c.body },
        create: {
          id: c.id,
          postId: p.id,
          authorId: uid(c.author)!,
          body: c.body,
          createdAt: minsAgo(p.ageMin - 5),
        },
      });
      for (const r of c.replies) {
        await prisma.comment.upsert({
          where: { id: r.id },
          update: { body: r.body },
          create: {
            id: r.id,
            postId: p.id,
            parentId: c.id,
            authorId: uid(r.author)!,
            body: r.body,
            createdAt: minsAgo(p.ageMin - 10),
          },
        });
      }
    }
  }

  // Real votes, then a score recomputed from them.
  const voters = ['aanya', 'rohan', 'meera', 'kabir', 'piyush'];
  for (const p of posts) {
    for (const v of voters) {
      const userId = uid(v);
      if (!userId) continue;
      await prisma.postVote.upsert({
        where: { userId_postId: { userId, postId: p.id } },
        update: { value: 1 },
        create: { userId, postId: p.id, value: 1 },
      });
    }
    const agg = await prisma.postVote.aggregate({
      where: { postId: p.id },
      _sum: { value: true },
    });
    await prisma.post.update({
      where: { id: p.id },
      data: { score: agg._sum.value ?? 0 },
    });
  }

  await seedThreads(prisma, users);
  log(`✓ communities: ${COMMUNITIES.length}, ${posts.length} demo posts, 3 demo threads`);
}

async function seedThreads(prisma: PrismaClient, users: SeededUsers): Promise<void> {
  const uid = (short: string) => users.ids[`${short}@north.dev`];
  const me = uid('piyush');
  if (!me) return;

  const threads = [
    {
      id: 'seed-thread-aanya',
      type: 'DM' as const,
      name: null,
      members: ['piyush', 'aanya'],
      messages: [
        { id: 'seed-m-1', from: 'aanya', body: 'hey! did you finish the app router node?', ago: 90 },
        { id: 'seed-m-2', from: 'piyush', body: 'almost - stuck on server actions tbh', ago: 88 },
        { id: 'seed-m-3', from: 'aanya', body: 'oh those are easy once it clicks. revalidatePath is the trick', ago: 86 },
        { id: 'seed-m-4', from: 'piyush', body: 'sending you my code in a sec', ago: 60 },
        { id: 'seed-m-5', from: 'aanya', body: 'go for it', ago: 58 },
      ],
    },
    {
      id: 'seed-thread-rohan',
      type: 'DM' as const,
      name: null,
      members: ['piyush', 'rohan'],
      messages: [
        { id: 'seed-m-6', from: 'rohan', body: 'you in for the hackathon this weekend?', ago: 200 },
        { id: 'seed-m-7', from: 'piyush', body: 'depends - what track?', ago: 198 },
        { id: 'seed-m-8', from: 'rohan', body: 'ai tools. we need a frontend person', ago: 30 },
      ],
    },
    {
      id: 'seed-thread-crew',
      type: 'GROUP' as const,
      name: 'frontend crew',
      members: ['piyush', 'aanya', 'rohan', 'meera'],
      messages: [
        { id: 'seed-m-9', from: 'meera', body: 'who is reviewing the PR?', ago: 40 },
        { id: 'seed-m-10', from: 'aanya', body: 'on it', ago: 38 },
        { id: 'seed-m-11', from: 'piyush', body: 'i can take the css fixes', ago: 20 },
        { id: 'seed-m-12', from: 'rohan', body: 'shipped it', ago: 12 },
      ],
    },
  ];

  for (const t of threads) {
    const lastAgo = t.messages[t.messages.length - 1].ago;
    await prisma.thread.upsert({
      where: { id: t.id },
      update: { lastMessageAt: minsAgo(lastAgo) },
      create: { id: t.id, type: t.type, name: t.name, lastMessageAt: minsAgo(lastAgo) },
    });

    for (const member of t.members) {
      const userId = uid(member);
      if (!userId) continue;
      await prisma.threadParticipant.upsert({
        where: { threadId_userId: { threadId: t.id, userId } },
        update: {},
        create: { threadId: t.id, userId },
      });
    }

    for (const m of t.messages) {
      await prisma.message.upsert({
        where: { id: m.id },
        update: { body: m.body },
        create: {
          id: m.id,
          threadId: t.id,
          senderId: uid(m.from)!,
          body: m.body,
          createdAt: minsAgo(m.ago),
        },
      });
    }
  }
}
