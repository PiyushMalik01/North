import OpenAI from 'openai';

import { getAIConfig, getActiveProvider, providerFor } from '@/lib/ai/config';
import { OPENAI_CONSTANTS } from '@/lib/ai/constants';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** Nor's replies are short by design; this caps cost per turn. */
const MAX_REPLY_TOKENS = 400;

export async function isAIConnected(): Promise<boolean> {
  return (await getActiveProvider()) !== null;
}

/**
 * The Codex/ChatGPT backend rejects non-ASCII input, so text on that path is
 * reduced to printable ASCII.
 *
 * It deliberately does NOT strip `{{...}}` any more. The old version did, which
 * silently deleted template syntax from user messages on a platform that
 * teaches templating.
 */
function sanitizeToAscii(text: string): string {
  return text.replace(/[^\x20-\x7E\n\r\t]/g, '');
}

/** Incrementally parse the Codex SSE stream, yielding text deltas. */
async function* parseCodexSSE(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const reader = body.getReader();
  const stop = () => void reader.cancel().catch(() => undefined);
  signal?.addEventListener('abort', stop, { once: true });
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let nl: number;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        try {
          const parsed = JSON.parse(data);
          if (parsed.type === 'response.output_text.delta' && parsed.delta) {
            yield parsed.delta as string;
          }
        } catch {
          /* skip malformed line */
        }
      }
    }
  } finally {
    signal?.removeEventListener('abort', stop);
    // Release the socket if the consumer abandons the iterator mid-stream.
    reader.releaseLock();
  }
}

/**
 * Returns an async iterable of text deltas for the active provider, or throws.
 *
 * - `openai`  → the documented Chat Completions API (Bearer = API key).
 * - `chatgpt` → ChatGPT's Codex backend. See the caveat in `lib/ai/constants.ts`:
 *   this is a private surface and is opt-in.
 *
 * The underlying request is awaited here so connection and API errors surface
 * to the caller before streaming begins.
 */
export async function createChatStream(
  messages: ChatTurn[],
  systemPrompt: string,
  signal?: AbortSignal
): Promise<AsyncIterable<string>> {
  const cfg = await getAIConfig();
  const provider = providerFor(cfg);

  if (provider === 'openai' && cfg.openaiApiKey) {
    const client = new OpenAI({ apiKey: cfg.openaiApiKey, maxRetries: 1 });
    const stream = await client.chat.completions.create({
      model: cfg.model,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      stream: true,
      temperature: cfg.temperature,
      max_completion_tokens: MAX_REPLY_TOKENS,
    }, { signal });
    return (async function* () {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) yield delta;
      }
    })();
  }

  if (provider === 'chatgpt' && cfg.chatgptAccessToken) {
    const res = await fetch(OPENAI_CONSTANTS.CODEX_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${cfg.chatgptAccessToken}`,
        ...(cfg.chatgptAccountId ? { 'chatgpt-account-id': cfg.chatgptAccountId } : {}),
      },
      signal,
      body: JSON.stringify({
        model: cfg.model,
        instructions: sanitizeToAscii(systemPrompt),
        input: messages.map((m) => ({ role: m.role, content: sanitizeToAscii(m.content) })),
        store: false,
        stream: true,
      }),
    });

    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => '');
      // Caller turns this into a generic 502; the detail stays in the log.
      throw new Error(`Codex API failed (${res.status}): ${detail.slice(0, 300)}`);
    }

    return parseCodexSSE(res.body, signal);
  }

  throw new Error('No AI provider connected.');
}

/**
 * One non-streaming JSON reply from the active provider, for server-side jobs
 * such as grading. `maxTokens` caps the OpenAI path only; the ChatGPT backend
 * takes no cap, so that path ignores it. The ChatGPT backend only streams, so that path joins the
 * deltas. Throws when no provider is connected or the call fails.
 */
export async function createJsonCompletion(
  system: string,
  user: string,
  signal?: AbortSignal,
  maxTokens = 800
): Promise<string> {
  const cfg = await getAIConfig();
  if (providerFor(cfg) === 'openai' && cfg.openaiApiKey) {
    const client = new OpenAI({ apiKey: cfg.openaiApiKey, maxRetries: 0 });
    const res = await client.chat.completions.create(
      {
        model: cfg.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
        max_completion_tokens: maxTokens,
      },
      { signal }
    );
    return res.choices[0]?.message?.content ?? '';
  }
  let text = '';
  for await (const delta of await createChatStream([{ role: 'user', content: user }], system, signal)) {
    if (signal?.aborted) throw new Error('aborted');
    text += delta;
  }
  return text;
}
