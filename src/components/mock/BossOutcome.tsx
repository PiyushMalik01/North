'use client';

import { useState } from 'react';
import { useLoad } from '@/components/perch/api';
import { bossRow } from '@/lib/assessments/sitting';
import type { BossEntry } from '@/lib/assessments/types';

/** After a boss sitting: when the next try opens, or the defeat on record. Says nothing if the list cannot be read. */
export function BossOutcome({ title, passed }: { title: string; passed: boolean }) {
  const [now] = useState(() => Date.now());
  const { data } = useLoad<{ bosses: BossEntry[] }>('/api/boss');
  const entry = data?.bosses.find((b) => `Boss: ${b.branch.name}` === title);
  if (!entry) return null;
  const row = bossRow(entry, now);
  // A pass is a defeat; a miss shows the cooldown from the server.
  if (!passed && entry.state !== 'cooling') return null;
  return <p className="text-[13px] font-semibold leading-[1.5]">{row.text}</p>;
}
