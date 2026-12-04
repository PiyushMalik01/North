'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useOnboardingStore } from '@/store/onboardingStore';
import { computeProfile } from '@/lib/onboarding/profile';
import { parseNorMessage } from '@/lib/onboarding/norPrompt';
import { readSSE } from '@/lib/utils/parseSSE';
import type { OnboardingProfile } from '@/types';
import { NorChat, type ChatMessage } from '@/components/nor/NorChat';
import { NorHeader, NorSkip } from './NorSkip';
import { NorIntro } from './NorIntro';
import { NorChips } from './NorChips';
import { NorEnter } from './NorEnter';

interface Msg {
  id: number;
  role: 'nor' | 'user';
  text: string;
}

const MAX_USER_TURNS = 4;
let mid = 0;

export function NorStep() {
  const router = useRouter();
  const { markCompleted, setNorAnswer } = useOnboardingStore();
  const [phase, setPhase] = useState<'intro' | 'chat'>('intro');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [chips, setChips] = useState<string[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [ended, setEnded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // The system prompt is built on the server from this profile. Sending a
  // prompt string would let any caller replace nor's instructions.
  const promptContext = useRef<{ name: string; profile: OnboardingProfile } | null>(null);
  const apiMsgs = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const userTurns = useRef(0);
  // The gap nor's last message asked about; the next reply is stored under it.
  const asked = useRef<ReturnType<typeof parseNorMessage>['ask']>(null);
  const kicked = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setPhase('chat'), 2800);
    return () => clearTimeout(t);
  }, []);

  const chatMessages = useMemo<ChatMessage[]>(
    () =>
      messages.map((m) => ({
        id: String(m.id),
        role: m.role === 'nor' ? 'assistant' : 'user',
        content: m.text,
      })),
    [messages],
  );

  const stream = useCallback(async (history: { role: 'user' | 'assistant'; content: string }[]) => {
    setStreaming(true);
    setChips([]);
    setMessages((m) => [...m, { id: mid++, role: 'nor', text: '' }]);
    try {
      const ctx = promptContext.current;
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          prompt: ctx
            ? { id: 'nor-onboarding', name: ctx.name, profile: ctx.profile }
            : { id: 'nor' },
        }),
      });
      if (!res.ok || !res.body) throw new Error('unreachable');

      let raw = '';
      await readSSE(res.body, ({ content }) => {
        if (!content) return;
        raw += content;
        const partial = parseNorMessage(raw).text;
        setMessages((m) => {
          const u = [...m];
          u[u.length - 1] = { ...u[u.length - 1], text: partial };
          return u;
        });
      });

      const parsed = parseNorMessage(raw);
      setMessages((m) => {
        const u = [...m];
        u[u.length - 1] = { ...u[u.length - 1], text: parsed.text };
        return u;
      });
      apiMsgs.current.push({ role: 'assistant', content: raw });
      asked.current = parsed.ask;
      if (parsed.done || userTurns.current >= MAX_USER_TURNS) setEnded(true);
      else setChips(parsed.options);
    } catch {
      setMessages((m) => {
        const u = [...m];
        u[u.length - 1] = {
          ...u[u.length - 1],
          text: "can't reach my brain right now - connect an AI in /admin, or just jump in.",
        };
        return u;
      });
      setEnded(true);
    } finally {
      setStreaming(false);
    }
  }, []);

  useEffect(() => {
    if (phase !== 'chat' || kicked.current) return;
    kicked.current = true;
    const data = useOnboardingStore.getState().data;
    promptContext.current = { name: data.name, profile: computeProfile(data) };
    apiMsgs.current = [{ role: 'user', content: '[start]' }];
    stream(apiMsgs.current);
  }, [phase, stream]);

  const send = useCallback(
    (text: string) => {
      const v = text.trim();
      if (!v || streaming || ended) return;
      userTurns.current += 1;
      if (asked.current) setNorAnswer(asked.current, v.slice(0, 200));
      asked.current = null;
      setMessages((m) => [...m, { id: mid++, role: 'user', text: v }]);
      setChips([]);
      apiMsgs.current.push({ role: 'user', content: v });
      stream(apiMsgs.current);
    },
    [streaming, ended, stream, setNorAnswer],
  );

  /**
   * Save the profile, then go to the dashboard.
   *
   * Everything onboarding infers used to live in localStorage and nowhere else,
   * so it was lost on a browser clear or a second device. The raw answers go to
   * the server, which computes and stores the profile itself.
   */
  const enter = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    const data = useOnboardingStore.getState().data;
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        setSaveError("couldn't save your profile - check your connection and try again.");
        setSaving(false);
        return;
      }
    } catch {
      setSaveError("couldn't reach the server - check your connection and try again.");
      setSaving(false);
      return;
    }
    markCompleted();
    router.push('/dashboard');
    router.refresh();
  }, [markCompleted, router, saving]);

  if (phase === 'intro') {
    return (
      <NorIntro
        onContinue={() => setPhase('chat')}
        onSkip={() => void enter()}
        saving={saving}
        error={saveError}
      />
    );
  }

  return (
    <div className="relative w-full max-w-md mx-auto h-full flex flex-col overflow-hidden rounded-3xl bg-[var(--background)] border border-[var(--border-color)]">
      <NorHeader
        skip={!ended && <NorSkip onSkip={() => void enter()} saving={saving} error={saveError} className="ml-auto" />}
      />

      <NorChat
        messages={chatMessages}
        streaming={streaming}
        onSend={send}
        disabled={streaming}
        placeholder={streaming ? 'nor is typing…' : 'tell nor in your own words…'}
        footer={!ended && !streaming && <NorChips chips={chips} onPick={send} />}
        composer={ended ? <NorEnter onEnter={() => void enter()} saving={saving} error={saveError} /> : undefined}
      />
    </div>
  );
}
