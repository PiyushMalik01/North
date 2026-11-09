'use client';

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  ChartDialog,
  FormActions,
  TextAreaField,
  TextField,
  messageOf,
} from '@/components/app/ui/form';
import { useSubmitProof } from '@/lib/quests/hooks';
import type { SubmissionCategory } from '@/lib/quests/types';

/**
 * Submit proof for review. The student describes the work and links to it;
 * a teacher or admin decides. The amount of XP is fixed by the server and never
 * part of the form.
 */
export function ProofDialog({
  open,
  onOpenChange,
  category,
  questId,
  heading,
  hint,
  xp,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: SubmissionCategory;
  questId?: string;
  heading: string;
  hint: string;
  xp: number;
}) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const submit = useSubmitProof();
  const close = () => onOpenChange(false);

  return (
    <ChartDialog open={open} onOpenChange={onOpenChange} title={heading} description={hint}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit.mutate({ category, questId, title, url, description }, { onSuccess: close });
        }}
        className="space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="What did you do?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Merged a fix to the docs search"
            required
            minLength={3}
            maxLength={140}
            autoFocus
          />
          <TextField
            label="Link to the proof"
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/…/pull/123"
            required
            hint="A public https link the reviewer can open."
          />
        </div>
        <TextAreaField
          label="Tell the reviewer what to look for"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What you built or fixed, your part in it, and anything that helps them check it."
          required
          minLength={20}
          maxLength={1500}
        />
        <p className="flex items-start gap-2 rounded-[14px] bg-[var(--panel-2)] px-4 py-3 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
          <ShieldCheck size={15} strokeWidth={2.1} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            A teacher or admin reviews this. If they approve it you get{' '}
            <strong className="text-[var(--ink)]">{xp} xp</strong>; if not, they say why and you can
            submit again. Each link counts once, for anyone.
          </span>
        </p>
        <FormActions
          onCancel={close}
          submitLabel="Send for review"
          pending={submit.isPending}
          error={submit.error ? messageOf(submit.error) : null}
        />
      </form>
    </ChartDialog>
  );
}
