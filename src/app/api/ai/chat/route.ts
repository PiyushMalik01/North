import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { NorMode } from '@prisma/client';

import { createChatStream, isAIConnected, type ChatTurn } from '@/lib/ai/openai-client';
import { NOR_SYSTEM_PROMPT } from '@/lib/ai/nor-system-prompt';
import { buildNorSystemPrompt } from '@/lib/onboarding/norPrompt';
import { buildNorContext, renderNorSystemPrompt } from '@/lib/ai/nor-context';
import { norModeFor, cutLongCode } from '@/lib/ai/nor-mode';
import {
  clearHistory,
  dropTurn,
  readHistory,
  storeReplyAndTrim,
  storeUserTurn,
  turnsForModel,
} from '@/lib/ai/nor-history';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { route, readJson, HttpError } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

const MAX_TURNS = 24;
const MAX_CHARS_PER_TURN = 4_000;
const MAX_TOTAL_CHARS = 24_000;
const MAX_CODE_CHARS = 8_000;
/** A provider that goes quiet must not hold the stream open forever. */
const PROVIDER_TIMEOUT_MS = 90_000;

/** Per-user budget. Without it this endpoint is an unmetered proxy on the
 *  operator's provider account. */
const RATE_LIMIT = { requests: 20, windowMs: 60_000 };

const profileSchema = z.object({
  buildStyle: z.enum(['ship', 'deep']).nullable(),
  learnStyle: z.enum(['guided', 'explore']).nullable(),
  goalLean: z.enum(['career', 'maker']).nullable(),
  pace: z.enum(['intense', 'measured']).nullable(),
  interests: z.array(z.string().max(64)).max(20),
});

/**
 * The system prompt is chosen by the server, never supplied by the caller.
 *
 * `nor-onboarding` still personalizes, but from a validated profile object
 * rather than a prompt string, so the platform's instructions cannot be
 * replaced by whoever calls the endpoint.
 */
const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(MAX_CHARS_PER_TURN),
      })
    )
    .min(1)
    .max(MAX_TURNS),
  prompt: z
    .discriminatedUnion('id', [
      z.object({ id: z.literal('nor') }),
      z.object({
        id: z.literal('nor-onboarding'),
        name: z.string().max(80).default(''),
        profile: profileSchema,
      }),
    ])
    .default({ id: 'nor' }),
});

/**
 * The in-app assistant. The server owns the history, the mode and every fact:
 * the browser sends one message, the page it is on (a hint, parsed and looked
 * up server-side) and optionally its code.
 */
const assistantSchema = z.object({
  prompt: z.object({ id: z.literal('nor-assistant') }),
  // Length is checked by hand so an over-long message is a 413, not a 400.
  message: z.string().trim().min(1),
  context: z.object({
    path: z.string().max(200).startsWith('/'),
    code: z
      .object({
        language: z.string().regex(/^[A-Za-z0-9+#._-]{1,20}$/),
        // Length is checked by hand: too long is a 413 like the message.
        source: z.string().min(1),
      })
      .optional(),
  }),
});

const DONE = '[DONE]';

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

const sse = (payload: unknown) =>
  new TextEncoder().encode(`data: ${payload === DONE ? DONE : JSON.stringify(payload)}\n\n`);

interface Stored {
  userId: string;
  questionId: string;
  mode: NorMode;
}

/**
 * Stream the provider's reply. In test mode nothing is sent raw: the whole
 * reply is buffered, long code is cut, and the cut text is both sent and stored.
 * Whatever text was produced is stored, even when the stream breaks or the
 * client leaves.
 */
function streamReply(source: AsyncIterable<string>, stored: Stored | null, signal?: AbortSignal): Response {
  const buffered = stored?.mode === 'ASSESSMENT';
  let cancelled = false;
  const readable = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        if (!cancelled) controller.enqueue(sse(payload));
      };
      let reply = '';
      if (stored) send({ mode: stored.mode });
      try {
        // Race each chunk against the signal: a provider that never yields still ends the stream.
        const it = source[Symbol.asyncIterator]();
        const stopped = new Promise<'stop'>((resolve) =>
          signal?.addEventListener('abort', () => resolve('stop'), { once: true })
        );
        for (;;) {
          if (cancelled || signal?.aborted) break;
          const next = await Promise.race([it.next(), stopped]);
          if (next === 'stop' || next.done) break;
          reply += next.value;
          if (!buffered) send({ content: next.value });
        }
        void it.return?.()?.catch?.(() => undefined);
        if (signal?.aborted && !cancelled) throw new Error('provider timed out or aborted');
        if (buffered) {
          reply = cutLongCode(reply);
          if (reply) send({ content: reply });
        }
        send(DONE);
      } catch (streamErr) {
        console.error('[ai:chat] stream interrupted', streamErr);
        if (buffered) reply = cutLongCode(reply);
        send({ error: 'Stream interrupted.' });
      } finally {
        if (stored) {
          await storeReplyAndTrim(stored.userId, stored.questionId, reply, stored.mode).catch((e) =>
            console.error('[ai:chat] could not store reply', e)
          );
        }
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
    },
  });
  return new Response(readable, { headers: SSE_HEADERS });
}

async function assistantReply(me: { id: string; name: string | null; role: string }, req: Request, raw: unknown) {
  const { message, context } = assistantSchema.parse(raw);
  if (message.length > MAX_CHARS_PER_TURN) {
    throw new HttpError(413, 'That message is too long. Shorten it.');
  }

  if (context.code && context.code.source.length > MAX_CODE_CHARS) {
    throw new HttpError(413, 'That code is too long. Send a shorter part.');
  }

  const mode = await norModeFor(me.id);
  const history = await turnsForModel(me.id, message.length + (context.code?.source.length ?? 0), MAX_TOTAL_CHARS);
  const systemPrompt = renderNorSystemPrompt(
    await buildNorContext(me.id, me.name, me.role, {
      mode,
      path: context.path,
      code: context.code ?? null,
    })
  );

  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(PROVIDER_TIMEOUT_MS)]);
  const questionId = await storeUserTurn(me.id, message, mode);
  let chatStream: AsyncIterable<string>;
  try {
    chatStream = await createChatStream([...history, { role: 'user', content: message }], systemPrompt, signal);
  } catch (apiErr) {
    // Provider errors echo partial keys and request ids. Log, do not relay.
    console.error('[ai:chat] provider call failed', apiErr);
    await dropTurn(me.id, questionId).catch(() => undefined);
    throw new HttpError(502, 'The AI provider is not responding right now.');
  }
  return streamReply(chatStream, { userId: me.id, questionId, mode }, signal);
}

export const POST = route(async (req: Request) => {
  const me = await requireUser();
  await enforce(`ai-chat:${me.id}`, RATE_LIMIT.requests, RATE_LIMIT.windowMs);

  if (!(await isAIConnected())) {
    throw new HttpError(503, 'No AI provider is connected yet.');
  }

  const raw = await readJson(req);
  if ((raw as { prompt?: { id?: unknown } } | null)?.prompt?.id === 'nor-assistant') {
    return assistantReply(me, req, raw);
  }

  const { messages, prompt } = chatSchema.parse(raw);

  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  if (totalChars > MAX_TOTAL_CHARS) {
    throw new HttpError(413, 'That conversation is too long. Start a new one.');
  }

  let systemPrompt: string;
  if (prompt.id === 'nor-onboarding') {
    systemPrompt = buildNorSystemPrompt(prompt.profile, prompt.name);
  } else {
    systemPrompt = NOR_SYSTEM_PROMPT;
  }

  const turns: ChatTurn[] = messages.map((m) => ({ role: m.role, content: m.content }));

  let chatStream: AsyncIterable<string>;
  try {
    chatStream = await createChatStream(turns, systemPrompt);
  } catch (apiErr) {
    // Provider errors echo partial keys and request ids. Log, do not relay.
    console.error('[ai:chat] provider call failed', apiErr);
    throw new HttpError(502, 'The AI provider is not responding right now.');
  }

  return streamReply(chatStream, null);
});

/** The connection state, the mode and the learner's own stored history. */
export const GET = route(async () => {
  const me = await requireUser();
  const [connected, mode, messages] = await Promise.all([
    isAIConnected(),
    norModeFor(me.id),
    readHistory(me.id),
  ]);
  return NextResponse.json({ connected, mode, messages });
});

/** "Clear my context": removes the caller's own rows only. */
export const DELETE = route(async () => {
  const me = await requireUser();
  await clearHistory(me.id);
  return new Response(null, { status: 204 });
});
