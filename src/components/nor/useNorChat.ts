'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readSSE } from '@/lib/utils/parseSSE';
import type { EditorCode } from '@/store/editorCodeStore';

export interface NorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export type NorMode = 'ASSIST' | 'ASSESSMENT';

/** Why the assistant is unavailable, so the panel can say something true. */
export type NorFault =
  | 'offline'
  | 'signed-out'
  | 'rate-limited'
  | 'too-long'
  | 'failed'
  | 'network'
  | 'clear-failed'
  | 'history-failed'
  | null;

/** The server refuses more than this; cut here so a long file still gets an answer. */
export const MAX_CODE_CHARS = 8000;

let counter = 0;
const nextId = () => `m${++counter}`;

const asMode = (v: unknown): NorMode | null => (v === 'ASSIST' || v === 'ASSESSMENT' ? v : null);

/**
 * Streaming conversation state for Nor.
 *
 * The transport is the same SSE endpoint onboarding uses, but with the
 * `nor-assistant` prompt, whose entire knowledge is assembled server-side from
 * the caller's own rows. The server also keeps the history and the mode: this
 * hook sends the new message, the page path and (when the learner allows it)
 * the code in the editor, and loads what is stored on first open.
 */
export function useNorChat() {
  const [messages, setMessages] = useState<NorMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [fault, setFault] = useState<NorFault>(null);
  const [mode, setMode] = useState<NorMode>('ASSIST');
  const abortRef = useRef<AbortController | null>(null);
  const clearingRef = useRef(false);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }, []);

  // Closing the panel mid-stream must not leave a request writing into nothing.
  useEffect(() => () => abortRef.current?.abort(), []);

  /** Load the stored history once, on first open. A failure just leaves the panel empty. */
  const loaded = useRef(false);
  /** Bumped by clear(), so a history read that was already in flight cannot bring the old messages back. */
  const generation = useRef(0);
  const load = useCallback(async () => {
    if (loaded.current) return;
    loaded.current = true;
    const started = generation.current;
    try {
      const res = await fetch('/api/ai/chat');
      if (!res.ok) {
        loaded.current = false;
        setFault(res.status === 401 ? 'signed-out' : 'history-failed');
        return;
      }
      const data = (await res.json()) as { mode?: string; messages?: NorMessage[] };
      if (generation.current !== started) return;
      setMode(asMode(data.mode) ?? 'ASSIST');
      // Do not overwrite a conversation the learner already started.
      setMessages((prev) => (prev.length ? prev : (data.messages ?? [])));
    } catch {
      loaded.current = false;
      setFault('history-failed');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  /** Delete the stored conversation. The messages stay on screen unless the server confirms. */
  const clear = useCallback(async () => {
    if (clearingRef.current) return;
    clearingRef.current = true;
    stop();
    generation.current += 1;
    setClearing(true);
    setFault(null);
    try {
      const res = await fetch('/api/ai/chat', { method: 'DELETE' });
      if (res.ok) setMessages([]);
      else setFault(res.status === 401 ? 'signed-out' : 'clear-failed');
    } catch {
      setFault('clear-failed');
    } finally {
      clearingRef.current = false;
      setClearing(false);
    }
  }, [stop]);

  const run = useCallback(async (trimmed: string, code?: EditorCode | null) => {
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
          context: {
            path: window.location.pathname,
            ...(code && { code: { language: code.language, source: code.source.slice(0, MAX_CODE_CHARS) } }),
          },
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
        const m = asMode(frame.mode);
        if (m) setMode(m);
        if (frame.content) {
          reply += frame.content;
          setMessages((prev) => prev.map((x) => (x.id === replyId ? { ...x, content: reply } : x)));
        }
      });

      // An empty reply would render as a blank bubble that never resolves.
      if (!reply.trim()) {
        setMessages((prev) => prev.filter((m) => m.id !== replyId));
        setFault((f) => f ?? 'failed');
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        // Stopped before any text arrived: no blank bubble.
        setMessages((prev) => prev.filter((m) => m.id !== replyId || m.content));
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== replyId));
        setFault('network');
      }
    } finally {
      // A newer send may have taken over after stop(); leave its state alone.
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  }, []);

  /** Returns whether the message was taken, so the box keeps the draft when it was refused. */
  const send = useCallback(
    (text: string, code?: EditorCode | null): boolean => {
      const trimmed = text.trim();
      // The ref, not `streaming`: two quick clicks both see the same render.
      if (!trimmed || abortRef.current || clearingRef.current) return false;
      void run(trimmed, code);
      return true;
    },
    [run]
  );

  return { messages, streaming, loading, clearing, fault, mode, send, stop, clear };
}
