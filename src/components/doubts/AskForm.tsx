'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Panel } from '@/components/app/ui/Panel';
import { INPUT, useAction } from '@/components/college/shared';
import { BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import NodePicker from './NodePicker';

/** Ask your college a doubt. Opens it on success. */
export default function AskForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [nodeId, setNodeId] = useState('');
  const ask = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await ask.run<{ id: string }>('post your doubt', '/api/doubts', 'POST', {
      title: title.trim(),
      body: body.trim(),
      nodeId: nodeId || undefined,
    });
    if (res) router.push(`/huddle/doubts/${res.id}`);
  };

  return (
    <Panel as="section" className="min-w-0">
      <h2 className="text-[15px] font-bold tracking-[-0.01em]">Ask a doubt</h2>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">Teachers at your college can answer. You mark the answer that helped.</p>
      <form onSubmit={(e) => void submit(e)} className="mt-3 flex flex-col gap-3">
        <label className="text-[13px] font-semibold">
          Title
          <input className={`${INPUT} mt-1.5 font-normal`} value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={140} />
        </label>
        <label className="text-[13px] font-semibold">
          What are you stuck on?
          <textarea className={`${INPUT} mt-1.5 min-h-28 font-normal`} value={body} onChange={(e) => setBody(e.target.value)} required minLength={10} maxLength={4000} />
        </label>
        <NodePicker value={nodeId} onChange={setNodeId} />
        <div>
          <button type="submit" className={BTN_SOLID} disabled={ask.busy || title.trim().length < 3 || body.trim().length < 10}>
            Post doubt
          </button>
        </div>
      </form>
      <ErrorLine text={ask.error} />
    </Panel>
  );
}
