import { NextResponse } from 'next/server';
import { z } from 'zod';

import { createChatStream, isAIConnected, type ChatTurn } from '@/lib/ai/openai-client';
import { NOR_SYSTEM_PROMPT } from '@/lib/ai/nor-system-prompt';
import { buildNorSystemPrompt } from '@/lib/onboarding/norPrompt';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { route, readJson, HttpError } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

const MAX_TURNS = 24;
const MAX_CHARS_PER_TURN = 4_000;
const MAX_TOTAL_CHARS = 24_000;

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

export const POST = route(async (req: Request) => {
  const me = await requireUser();
  enforce(`ai-chat:${me.id}`, RATE_LIMIT.requests, RATE_LIMIT.windowMs);

  if (!(await isAIConnected())) {
    throw new HttpError(503, 'No AI provider is connected yet.');
  }

  const { messages, prompt } = chatSchema.parse(await readJson(req));

  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  if (totalChars > MAX_TOTAL_CHARS) {
    throw new HttpError(413, 'That conversation is too long. Start a new one.');
  }

  const systemPrompt =
    prompt.id === 'nor-onboarding'
      ? buildNorSystemPrompt(prompt.profile, prompt.name)
      : NOR_SYSTEM_PROMPT;

  const turns: ChatTurn[] = messages.map((m) => ({ role: m.role, content: m.content }));

  let chatStream: AsyncIterable<string>;
  try {
    chatStream = await createChatStream(turns, systemPrompt);
  } catch (apiErr) {
    // Provider errors echo partial keys and request ids. Log, do not relay.
    console.error('[ai:chat] provider call failed', apiErr);
    throw new HttpError(502, 'The AI provider is not responding right now.');
  }

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const delta of chatStream) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: delta })}\n\n`));
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (streamErr) {
        console.error('[ai:chat] stream interrupted', streamErr);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: 'Stream interrupted.' })}\n\n`)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});

/** Lets the client tell "AI is off" from "you are logged out" before streaming. */
export const GET = route(async () => {
  await requireUser();
  return NextResponse.json({ connected: await isAIConnected() });
});
