import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { isNewer, parseStreamKey, streamKey } from '@/lib/huddle/stream-key';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** How often the server looks for a newer message, and how long one stream lives. */
const CHECK_MS = 1500;
const LIFETIME_MS = 25_000;

/**
 * Live updates for one open conversation, as server-sent events.
 *
 * The server checks the thread's newest message every 1.5 seconds (one indexed
 * read) and sends `event: new` when it changes; the browser then refetches the
 * messages. Each stream ends after 25 seconds and the browser reconnects on
 * its own, resuming from the `Last-Event-ID` it was given, so nothing is
 * missed across reconnects and no connection outlives a serverless function.
 *
 * This is server-side polling, not database push: Postgres LISTEN needs a
 * dedicated connection per open chat, which the pooled database does not allow.
 */
export const GET = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);
  await enforce(`stream:${me.id}`, 60, 60_000);

  const newest = () =>
    prisma.message.findFirst({
      where: { threadId: id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, createdAt: true },
    });

  const resumeFrom =
    parseStreamKey(req.headers.get('last-event-id')) ?? parseStreamKey(new URL(req.url).searchParams.get('since'));
  let seen = resumeFrom ?? (await newest().then((m) => (m ? { at: m.createdAt, id: m.id } : null)));

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));
      const started = Date.now();
      send(`retry: 1000\n${seen ? `id: ${streamKey(seen)}\n` : ''}event: ready\ndata: {}\n\n`);
      try {
        while (!req.signal.aborted && Date.now() - started < LIFETIME_MS) {
          await new Promise((r) => setTimeout(r, CHECK_MS));
          if (req.signal.aborted) break;
          const m = await newest();
          if (m && isNewer({ at: m.createdAt, id: m.id }, seen)) {
            seen = { at: m.createdAt, id: m.id };
            send(`id: ${streamKey(seen)}\nevent: new\ndata: {}\n\n`);
          }
        }
      } catch {
        // A database hiccup ends this stream; the browser reconnects.
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});
