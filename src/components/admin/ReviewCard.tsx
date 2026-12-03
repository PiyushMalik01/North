'use client';

import { useId, useState } from 'react';
import { Bot, CheckSquare } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ReviewItem } from '@/lib/admin/client';

/** One written answer with the form that marks it. The score starts empty on purpose. */
export function ReviewCard({
  item,
  busy,
  onSubmit,
}: {
  item: ReviewItem;
  busy: boolean;
  onSubmit: (item: ReviewItem, scorePercent: number, feedback: string) => void;
}) {
  const id = useId();
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const valid =
    /^\d{1,3}$/.test(score) && Number(score) <= 100 && feedback.trim().length > 0 && !busy;

  return (
    <Card>
      <CardContent className="space-y-4 pt-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-foreground">{item.learner}</span>
          <Badge variant="outline">{item.skill}</Badge>
          {item.submittedAt && (
            <time
              dateTime={item.submittedAt}
              className="ml-auto text-xs text-muted-foreground"
              title={new Date(item.submittedAt).toLocaleString()}
            >
              {new Date(item.submittedAt).toLocaleDateString()}
            </time>
          )}
        </div>

        <p className="text-sm font-medium text-foreground">{item.prompt}</p>

        {item.rubric.length > 0 && (
          <ul className="space-y-1 text-sm text-muted-foreground" aria-label="Rubric">
            {item.rubric.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{point}</span>
              </li>
            ))}
          </ul>
        )}

        <div
          tabIndex={0}
          role="region"
          aria-label={`Answer from ${item.learner}`}
          className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-border bg-muted/40 p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {item.answer || 'No answer text.'}
        </div>

        {item.suggestion && (
          <div className="flex items-start gap-2 rounded-md border border-border p-3 text-sm">
            <Bot className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                AI suggestion, {Math.round(item.suggestion.confidence * 100)}% confident
              </p>
              <p className="break-words">{item.suggestion.feedback}</p>
            </div>
          </div>
        )}

        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) onSubmit(item, Number(score), feedback.trim());
          }}
        >
          <div className="grid gap-1.5 sm:max-w-40">
            <Label htmlFor={`${id}-score`}>Score (0 to 100)</Label>
            <Input
              id={`${id}-score`}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-feedback`}>Feedback for the learner</Label>
            <Textarea
              id={`${id}-feedback`}
              maxLength={1000}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </div>
          <Button type="submit" size="sm" disabled={!valid} className="w-fit">
            {busy ? 'Submitting...' : 'Submit review'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
