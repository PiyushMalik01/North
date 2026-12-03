import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { deliverPending, sendIssue } from '@/lib/newsletter/service';

export const dynamic = 'force-dynamic';

/**
 * Sends a draft: inbox for every subscriber now, and a first batch of email
 * straight away so a small list needs no cron. The cron route finishes the rest.
 */
export const POST = route(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    await enforce(`newsletter-send:${admin.id}`, 10, 60_000);
    const { id } = await params;
    const subscribers = await sendIssue(id);
    const delivery = await deliverPending();
    return NextResponse.json({ subscribers, ...delivery });
  }
);
