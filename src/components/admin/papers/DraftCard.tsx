'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { validateDraftEdit } from '@/lib/papers/draft-form';
import { cn } from '@/lib/utils';
import { errorBox } from './styles';

export interface DraftRow {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  topic: { slug: string; name: string };
  treeSlug: string;
  paper: { id: string; title: string } | null;
  sourcePrompt: string | null;
}

export interface Edit { prompt: string; options: string[]; answerIndex: number; explanation: string }
export type Decide = (action: 'approve' | 'reject', edit?: Edit) => void;

/** One AI-written question: where it came from, the draft, and the decision buttons. */
export function DraftCard({ d, busy, error, onDecide }: { d: DraftRow; busy: boolean; error: string | null; onDecide: Decide }) {
  const [edit, setEdit] = useState<Edit | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const approve = () => {
    const problem = edit ? validateDraftEdit(edit) : null;
    setEditError(problem);
    if (!problem) onDecide('approve', edit ?? undefined);
  };
  const pending = d.status === 'PENDING';
  const show = edit ?? d;
  return (
    <li className="space-y-3 rounded-md border border-border p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">{d.topic.name}</Badge>
        <span className="break-words">{d.treeSlug}{d.paper ? ` / ${d.paper.title}` : ''}</span>
        {!pending && <Badge variant={d.status === 'APPROVED' ? 'default' : 'outline'}>{d.status.toLowerCase()}</Badge>}
      </div>
      {d.sourcePrompt && (
        <div>
          <p className="text-xs font-medium text-muted-foreground">Written from this question</p>
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{d.sourcePrompt}</p>
        </div>
      )}
      {edit ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`e-${d.id}-p`}>Question</Label>
            <Textarea id={`e-${d.id}-p`} value={edit.prompt} maxLength={1500} onChange={(e) => setEdit({ ...edit, prompt: e.target.value })} />
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Options (mark the correct one)</legend>
            {edit.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name={`e-${d.id}-k`} className="size-5 shrink-0 accent-primary" checked={edit.answerIndex === i}
                  aria-label={`Option ${i + 1} is correct`} onChange={() => setEdit({ ...edit, answerIndex: i })} />
                <Input aria-label={`Option ${i + 1}`} value={o} maxLength={300}
                  onChange={(e) => setEdit({ ...edit, options: edit.options.map((x, j) => (j === i ? e.target.value : x)) })} />
              </div>
            ))}
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor={`e-${d.id}-x`}>Explanation</Label>
            <Textarea id={`e-${d.id}-x`} value={edit.explanation} maxLength={800} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="whitespace-pre-wrap break-words text-sm font-medium">{show.prompt}</p>
          <ul className="space-y-1">
            {show.options.map((o, i) => (
              <li key={i} className={cn('flex gap-2 text-sm', i === show.answerIndex && 'font-medium text-emerald-600 dark:text-emerald-400')}>
                {i === show.answerIndex ? <Check className="mt-0.5 size-4 shrink-0" aria-label="Correct answer" /> : <span className="size-4 shrink-0" />}
                <span className="min-w-0 whitespace-pre-wrap break-words">{o}</span>
              </li>
            ))}
          </ul>
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{show.explanation}</p>
        </div>
      )}
      {editError && edit && <p role="alert" className={errorBox}>{editError}</p>}
      {error && <p role="alert" className={errorBox}>{error}</p>}
      {pending && (
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={approve}>{edit ? 'Save and approve' : 'Approve'}</Button>
          {edit ? (
            <Button variant="outline" disabled={busy} onClick={() => { setEdit(null); setEditError(null); }}>Cancel edit</Button>
          ) : (
            <Button variant="outline" disabled={busy} onClick={() => setEdit({ prompt: d.prompt, options: [...d.options], answerIndex: d.answerIndex, explanation: d.explanation })}>Edit then approve</Button>
          )}
          <Button variant="destructive" disabled={busy} onClick={() => onDecide('reject')}>Reject</Button>
        </div>
      )}
    </li>
  );
}
