'use client';

import { useId, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Markdown } from '@/components/shared/Markdown';
import type { LessonReviewItem } from '@/lib/lessons/reviews';

export type LessonEdits = Pick<LessonReviewItem, 'title' | 'body'> & {
  explainPrompt: string;
  modelAnswer: string;
};

/** One draft or flagged lesson: the text to edit, a preview, and the three decisions. */
export function LessonReviewCard({
  item,
  busy,
  onAct,
}: {
  item: LessonReviewItem;
  busy: boolean;
  onAct: (action: 'publish' | 'keep' | 'reject', edits: LessonEdits) => void;
}) {
  const uid = useId();
  const [edits, setEdits] = useState<LessonEdits>({
    title: item.title,
    body: item.body,
    explainPrompt: item.explainPrompt ?? '',
    modelAnswer: item.modelAnswer ?? '',
  });
  const draft = item.status === 'DRAFT';
  const set = (key: keyof LessonEdits) => (e: { target: { value: string } }) =>
    setEdits((prev) => ({ ...prev, [key]: e.target.value }));
  const canPublish = !busy && edits.title.trim().length > 0 && edits.body.trim().length > 0;

  return (
    <Card>
      <CardContent className="space-y-4 pt-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="outline">{item.nodeTitle}</Badge>
          <Badge variant={draft ? 'secondary' : 'destructive'}>
            {draft ? 'Draft' : 'Flagged by learners'}
          </Badge>
          <Badge variant="outline">{item.origin}</Badge>
          <span className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1" title="Helpful">
              <ThumbsUp className="size-3.5" aria-hidden /> {item.helpful}
              <span className="sr-only">found it helpful</span>
            </span>
            <span className="flex items-center gap-1" title="Not helpful">
              <ThumbsDown className="size-3.5" aria-hidden /> {item.notHelpful}
              <span className="sr-only">found it not helpful</span>
            </span>
          </span>
        </div>

        {item.reasons.length > 0 && (
          <ul className="space-y-1 text-sm text-muted-foreground" aria-label="Recent reasons">
            {item.reasons.map((r, i) => (
              <li key={i} className="break-words">
                {r}
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-title`}>Title</Label>
          <Input id={`${uid}-title`} value={edits.title} maxLength={200} onChange={set('title')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-body`}>Text (Markdown)</Label>
          <Textarea
            id={`${uid}-body`}
            value={edits.body}
            maxLength={20000}
            rows={8}
            onChange={set('body')}
          />
        </div>
        <div>
          <p className="mb-1.5 text-sm font-medium">Preview</p>
          <div className="max-h-64 overflow-auto rounded-md border border-border bg-muted/40 p-3 text-sm">
            <Markdown>{edits.body}</Markdown>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-prompt`}>Explain prompt</Label>
            <Textarea
              id={`${uid}-prompt`}
              value={edits.explainPrompt}
              maxLength={300}
              rows={2}
              onChange={set('explainPrompt')}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-model`}>Model answer</Label>
            <Textarea
              id={`${uid}-model`}
              value={edits.modelAnswer}
              maxLength={300}
              rows={2}
              onChange={set('modelAnswer')}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button disabled={!canPublish} onClick={() => onAct('publish', edits)}>
            {draft ? 'Publish' : 'Save and keep published'}
          </Button>
          {!draft && (
            <Button variant="outline" disabled={busy} onClick={() => onAct('keep', edits)}>
              Keep as is
            </Button>
          )}
          {draft && (
            <Button variant="destructive" disabled={busy} onClick={() => {
                if (window.confirm(`Reject "${item.title}"? The draft is deleted.`)) onAct('reject', edits);
              }}>
              Reject
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
