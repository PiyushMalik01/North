/**
 * Per-skill newsletters (Section 9 layer c).
 *
 * Sending an issue does two things. At once, every subscriber gets it in their
 * inbox through `notify` (one row each, keyed so a retry adds nothing). Then
 * the email goes out in batches from `deliverPending`, which the cron route
 * and the admin's send button both call. Each email is claimed first by
 * inserting its NewsletterDelivery row; only the caller whose insert wins
 * sends it, so two overlapping runs never email anyone twice (at most once:
 * a crash between claim and send records a failure rather than repeating).
 */
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { readableTrees } from '@/lib/skills/access';
import { notify } from '@/lib/notifications/service';
import { sendEmail, transportFromEnv, type EmailTransport } from '@/lib/email/transport';
import { renderIssueEmail } from './render';
import { unsubscribeUrl } from './token';
import { readItems, type IssueInput, type IssueView, type LearnerNewsletter } from './types';

export const BATCH = 50;
const ISSUES_SHOWN = 20;

const appUrl = () =>
  (process.env.NEXT_PUBLIC_APP_URL || process.env.AUTH_URL || 'http://localhost:3000').replace(
    /\/$/,
    ''
  );

type IssueRow = Prisma.NewsletterIssueGetPayload<{
  include: { node: { select: { name: true; slug: true } } };
}>;

const toView = (i: IssueRow): IssueView => ({
  id: i.id,
  nodeId: i.nodeId,
  skillName: i.node.name,
  skillSlug: i.node.slug,
  title: i.title,
  summary: i.summary,
  items: readItems(i.items),
  status: i.status,
  sentAt: i.sentAt?.toISOString() ?? null,
});

const withNode = { node: { select: { name: true, slug: true } } } as const;

// ── learner ──────────────────────────────────────────────────────────────

export async function readLearnerNewsletter(userId: string): Promise<LearnerNewsletter> {
  const tree = await readableTrees(userId);
  const [nodes, subs] = await Promise.all([
    prisma.skillNode.findMany({
      where: { branch: { tree } },
      select: { id: true, slug: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.newsletterSubscription.findMany({ where: { userId }, select: { nodeId: true } }),
  ]);
  const mine = new Set(subs.map((s) => s.nodeId));
  const issues = mine.size
    ? await prisma.newsletterIssue.findMany({
        where: { nodeId: { in: [...mine] }, status: { not: 'DRAFT' } },
        include: withNode,
        orderBy: { sentAt: 'desc' },
        take: ISSUES_SHOWN,
      })
    : [];
  return {
    skills: nodes.map((n) => ({
      nodeId: n.id,
      slug: n.slug,
      name: n.name,
      subscribed: mine.has(n.id),
    })),
    issues: issues.map(toView),
  };
}

export async function setSubscription(
  userId: string,
  nodeId: string,
  subscribed: boolean
): Promise<void> {
  if (!subscribed) {
    await prisma.newsletterSubscription.deleteMany({ where: { userId, nodeId } });
    return;
  }
  // A node of a tree this learner may not read answers like a missing one.
  const node = await prisma.skillNode.findFirst({
    where: { id: nodeId, tree: await readableTrees(userId) },
    select: { id: true },
  });
  if (!node) throw notFound('No such skill');
  await prisma.newsletterSubscription.upsert({
    where: { userId_nodeId: { userId, nodeId } },
    create: { userId, nodeId },
    update: {},
  });
}

// ── admin ────────────────────────────────────────────────────────────────

export async function readIssuesAdmin() {
  const [issues, nodes, counts, delivered] = await Promise.all([
    prisma.newsletterIssue.findMany({
      include: withNode,
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.skillNode.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.newsletterSubscription.groupBy({ by: ['nodeId'], _count: { _all: true } }),
    prisma.newsletterDelivery.groupBy({ by: ['issueId', 'status'], _count: { _all: true } }),
  ]);
  const subscribers = Object.fromEntries(counts.map((c) => [c.nodeId, c._count._all]));
  const stats: Record<string, Record<string, number>> = {};
  for (const d of delivered) (stats[d.issueId] ??= {})[d.status] = d._count._all;
  return {
    issues: issues.map((i) => ({ ...toView(i), deliveries: stats[i.id] ?? {} })),
    nodes: nodes.map((n) => ({ ...n, subscribers: subscribers[n.id] ?? 0 })),
    transport: transportFromEnv().name,
  };
}

async function assertNode(nodeId: string) {
  if (!(await prisma.skillNode.findUnique({ where: { id: nodeId }, select: { id: true } }))) {
    throw badRequest('Unknown skill');
  }
}

export async function createIssue(adminId: string, input: IssueInput) {
  await assertNode(input.nodeId);
  const row = await prisma.newsletterIssue.create({
    data: { ...input, createdById: adminId },
    include: withNode,
  });
  return toView(row);
}

async function draftOnly(id: string) {
  const issue = await prisma.newsletterIssue.findUnique({
    where: { id },
    select: { status: true },
  });
  if (!issue) throw notFound('No such issue');
  if (issue.status !== 'DRAFT') throw conflict('This issue has been sent and can no longer change');
}

export async function updateIssue(id: string, input: IssueInput) {
  await draftOnly(id);
  await assertNode(input.nodeId);
  return toView(
    await prisma.newsletterIssue.update({ where: { id }, data: input, include: withNode })
  );
}

export async function deleteIssue(id: string) {
  await draftOnly(id);
  await prisma.newsletterIssue.delete({ where: { id } });
}

/** Publishes a draft: inbox now, email in batches. Returns the subscriber count. */
export async function sendIssue(id: string): Promise<number> {
  const claimed = await prisma.newsletterIssue.updateMany({
    where: { id, status: 'DRAFT' },
    data: { status: 'SENDING', sentAt: new Date() },
  });
  if (claimed.count === 0) {
    await draftOnly(id); // throws the right error
  }
  const issue = await prisma.newsletterIssue.findUniqueOrThrow({
    where: { id },
    include: withNode,
  });
  const subs = await prisma.newsletterSubscription.findMany({
    where: { nodeId: issue.nodeId },
    select: { userId: true },
  });
  for (const s of subs) {
    await notify(s.userId, {
      kind: 'SYSTEM',
      title: `${issue.node.name}: ${issue.title}`,
      body: issue.summary.slice(0, 280),
      link: '/ping/newsletter',
      key: `newsletter:${issue.id}`,
    });
  }
  return subs.length;
}

/**
 * Emails up to `limit` pending deliveries across every issue being sent, then
 * marks issues with nobody left as SENT. Safe to run concurrently and often.
 */
export async function deliverPending(
  limit = BATCH,
  transport: EmailTransport = transportFromEnv()
): Promise<{ sent: number; failed: number; skipped: number; finished: number }> {
  const totals = { sent: 0, failed: 0, skipped: 0, finished: 0 };
  const issues = await prisma.newsletterIssue.findMany({
    where: { status: 'SENDING' },
    include: withNode,
  });

  for (const issue of issues) {
    const budget = limit - totals.sent - totals.failed - totals.skipped;
    if (budget <= 0) break;
    const pending = await prisma.newsletterSubscription.findMany({
      where: {
        nodeId: issue.nodeId,
        user: { newsletterDeliveries: { none: { issueId: issue.id } } },
      },
      select: { userId: true, user: { select: { email: true, status: true } } },
      take: budget,
    });

    for (const p of pending) {
      try {
        await prisma.newsletterDelivery.create({
          data: { issueId: issue.id, userId: p.userId, status: 'FAILED', detail: 'claimed' },
        });
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
        throw err;
      }
      if (!p.user.email || p.user.status !== 'ACTIVE') {
        await prisma.newsletterDelivery.update({
          where: { issueId_userId: { issueId: issue.id, userId: p.userId } },
          data: { status: 'SKIPPED', detail: 'inactive or no address' },
        });
        totals.skipped++;
        continue;
      }
      const unsub = unsubscribeUrl(appUrl(), p.userId, issue.nodeId);
      const mail = renderIssueEmail({
        title: issue.title,
        summary: issue.summary,
        items: readItems(issue.items),
        skillName: issue.node.name,
        readUrl: `${appUrl()}/ping/newsletter`,
        unsubscribeUrl: unsub,
      });
      try {
        const messageId = await sendEmail(
          {
            to: p.user.email,
            ...mail,
            headers: {
              'List-Unsubscribe': `<${unsub}>`,
              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
          },
          transport
        );
        await prisma.newsletterDelivery.update({
          where: { issueId_userId: { issueId: issue.id, userId: p.userId } },
          data: { status: 'SENT', detail: messageId.slice(0, 200) },
        });
        totals.sent++;
      } catch (err) {
        await prisma.newsletterDelivery.update({
          where: { issueId_userId: { issueId: issue.id, userId: p.userId } },
          data: {
            status: 'FAILED',
            detail: (err instanceof Error ? err.message : 'send failed').slice(0, 200),
          },
        });
        totals.failed++;
      }
    }

    const left = await prisma.newsletterSubscription.count({
      where: {
        nodeId: issue.nodeId,
        user: { newsletterDeliveries: { none: { issueId: issue.id } } },
      },
    });
    if (left === 0) {
      await prisma.newsletterIssue.update({ where: { id: issue.id }, data: { status: 'SENT' } });
      totals.finished++;
    }
  }
  return totals;
}
