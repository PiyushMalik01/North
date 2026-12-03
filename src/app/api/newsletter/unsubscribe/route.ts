import { NextResponse } from 'next/server';
import { z } from 'zod';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { verifyUnsubscribe } from '@/lib/newsletter/token';

export const dynamic = 'force-dynamic';

const query = z.object({
  u: z.string().min(1).max(40),
  n: z.string().min(1).max(40),
  t: z.string().min(1).max(100),
});

/**
 * One-click unsubscribe from an email, no session needed: the signed token
 * proves the link was made for this learner and skill. GET for a person
 * clicking the link, POST for mail clients honouring List-Unsubscribe-Post.
 */
async function unsubscribe(req: Request): Promise<boolean> {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return false;
  const { u, n, t } = parsed.data;
  await enforce(`unsubscribe:${u}`, 20, 60_000);
  if (!verifyUnsubscribe(u, n, t)) return false;
  await prisma.newsletterSubscription.deleteMany({ where: { userId: u, nodeId: n } });
  return true;
}

const page = (ok: boolean) =>
  new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>North</title>` +
      `<body style="font-family:system-ui,sans-serif;max-width:480px;margin:15vh auto;padding:0 20px;line-height:1.5">` +
      (ok
        ? `<h1 style="font-size:22px">You are unsubscribed</h1><p>You will not get this skill's newsletter again. You can follow it again from your inbox on North.</p>`
        : `<h1 style="font-size:22px">That link did not work</h1><p>It may be incomplete. You can manage newsletters from your inbox on North.</p>`) +
      `<p><a href="/ping/newsletter">Open North</a></p></body>`,
    {
      status: ok ? 200 : 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    }
  );

export const GET = route(async (req: Request) => page(await unsubscribe(req)));
export const POST = route(async (req: Request) => {
  const ok = await unsubscribe(req);
  return NextResponse.json({ unsubscribed: ok }, { status: ok ? 200 : 400 });
});
