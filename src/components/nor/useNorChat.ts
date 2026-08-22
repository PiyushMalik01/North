'use client';

import { useCallback, useRef, useState } from 'react';

export interface NorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

/** Why the assistant is unavailable, so the panel can say something true. */
export type NorFault = 'offline' | 'signed-out' | 'rate-limited' | 'failed' | null;

let counter = 0;
const nextId = () => `m${++counter}`;

/**
 * Streaming conversation state for Nor.
 *
 * The transport is the same SSE endpoint onboarding uses, but with the
 * `nor-assistant` prompt, whose entire knowledge is assembled server-side from
 * the caller's own rows. Nothing about the learner is sent from here, because
 * anything sent from here could be edited before it was sent.
 */
export function useNorChat() {
  const [messages, setMessages] = useState<NorMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [fault, setFault] = useState<NorFault>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }, []);

  const reset = useCallback(() => {
    stop();
    setMessages([]);
    setFault(null);
  }, [stop]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || streaming) return;

      setFault(null);
      const outgoing: NorMessage = { id: nextId(), role: 'user', content: trimmed };
      const replyId = nextId();

      // Snapshot the history we are actually sending, so the request cannot
      // race a later state update.
      const history = [...messages, outgoing].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setMessages((prev) => [...prev, outgoing, { id: replyId, role: 'assistant', content: '' }]);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history, prompt: { id: 'nor-assistant' } }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          setMessages((prev) => prev.filter((m) => m.id !== replyId));
          if (res.status === 503) setFault('offline');
          else if (res.status === 401) setFault('signed-out');
          else if (res.status === 429) setFault('rate-limited');
          else setFault('failed');
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let reply = '';

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          // The last element may be a partial line; keep it for the next chunk.
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const payload = line.slice(6).trim();
            if (payload === '[DONE]') continue;

            try {
              const parsed = JSON.parse(payload) as { content?: string; error?: string };
              if (parsed.error) {
                setFault('failed');
                continue;
              }
              if (parsed.content) {
                reply += parsed.content;
                setMessages((prev) =>
                  prev.map((m) => (m.id === replyId ? { ...m, content: reply } : m))
                );
              }
            } catch {
              // A malformed frame is not worth killing the stream over.
            }
          }
        }

        // An empty reply would render as a blank bubble that never resolves.
        if (!reply.trim()) {
          setMessages((prev) => prev.filter((m) => m.id !== replyId));
          setFault('failed');
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setMessages((prev) => prev.filter((m) => m.id !== replyId));
          setFault('failed');
        }
      } finally {
        abortRef.current = null;
        setStreaming(false);
      }
    },
    [messages, streaming]
  );

  return { messages, streaming, fault, send, stop, reset };
}
