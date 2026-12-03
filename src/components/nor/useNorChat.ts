'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readSSE } from '@/lib/utils/parseSSE';

interface NorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

/** Why the assistant is unavailable, so the panel can say something true. */
export type NorFault = 'offline' | 'signed-out' | 'rate-limited' | 'too-long' | 'failed' | null;

let counter = 0;
const nextId = () => `m${++counter}`;

/**
 * Streaming conversation state for Nor.
 *
 * The transport is the same SSE endpoint onboarding uses, but with the
 * `nor-assistant` prompt, whose entire knowledge is assembled server-side from
 * the caller's own rows. The server also keeps the history: this hook sends the
 * new message and the page path (a hint) and loads what is stored on first open.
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

  /** Load the stored history once, on first open. A failure just leaves the panel empty. */
  const loaded = useRef(false);
  /** Bumped by reset(), so a history read that was already in flight cannot bring the old messages back. */
  const generation = useRef(0);
  const load = useCallback(async () => {
    if (loaded.current) return;
    loaded.current = true;
    const started = generation.current;
    try {
      const res = await fetch('/api/ai/chat');
      if (!res.ok) {
        loaded.current = false;
        return;
      }
      const data = (await res.json()) as { messages?: NorMessage[] };
      if (generation.current !== started) return;
      // Do not overwrite a conversation the learner already started.
      setMessages((prev) => (prev.length ? prev : (data.messages ?? [])));
    } catch {
      loaded.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reset = useCallback(() => {
    stop();
    generation.current += 1;
    setMessages([]);
    setFault(null);
    // The server clears its copy; a failure here only means the old history returns on reload.
    void fetch('/api/ai/chat', { method: 'DELETE' }).catch(() => undefined);
  }, [stop]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || streaming) return;

      setFault(null);
      const outgoing: NorMessage = { id: nextId(), role: 'user', content: trimmed };
      const replyId = nextId();

      setMessages((prev) => [...prev, outgoing, { id: replyId, role: 'assistant', content: '' }]);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: { id: 'nor-assistant' },
            message: trimmed,
            context: { path: window.location.pathname },
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          setMessages((prev) => prev.filter((m) => m.id !== replyId));
          if (res.status === 503) setFault('offline');
          else if (res.status === 401) setFault('signed-out');
          else if (res.status === 429) setFault('rate-limited');
          else if (res.status === 413) setFault('too-long');
          else setFault('failed');
          return;
        }

        let reply = '';
        await readSSE(res.body, (frame) => {
          if (frame.error) {
            setFault('failed');
            return;
          }
          if (frame.content) {
            reply += frame.content;
            setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, content: reply } : m)));
          }
        });

        // An empty reply would render as a blank bubble that never resolves.
        if (!reply.trim()) {
          setMessages((prev) => prev.filter((m) => m.id !== replyId));
          setFault('failed');
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          // Stopped before any text arrived: no blank bubble.
          setMessages((prev) => prev.filter((m) => m.id !== replyId || m.content));
        } else {
          setMessages((prev) => prev.filter((m) => m.id !== replyId));
          setFault('failed');
        }
      } finally {
        // A newer send may have taken over after stop(); leave its state alone.
        if (abortRef.current === controller) {
          abortRef.current = null;
          setStreaming(false);
        }
      }
    },
    [streaming]
  );

  return { messages, streaming, fault, send, stop, reset };
}
