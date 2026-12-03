'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { qk } from '@/lib/huddle/client';
import { timeAgo } from '@/lib/huddle/time';
import { VoteControl } from './VoteControl';
import { CommentComposer } from './CommentComposer';
import { AwardButton, AwardChips } from './Awards';
import { Avatar } from '../Avatar';
import { canReplyAt } from '@/lib/huddle/depth';
import type { CommentDTO } from '@/lib/huddle/types';

function CommentNode({ postId, c, depth }: { postId: string; c: CommentDTO; depth: number }) {
  const [replying, setReplying] = useState(false);

  return (
    <div className={cn('mt-3', depth > 0 && 'ml-3 min-[400px]:ml-3.5')}>
      <div
        className="rounded-xl border p-3"
        style={{
          background: 'var(--scene-card)',
          borderColor: 'var(--scene-card-border)',
          borderLeftWidth: depth > 0 ? 2 : 1,
        }}
      >
        <div className="mb-1 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
          <Avatar name={c.author.name} size={20} />
          <span className="font-semibold text-[var(--text-secondary)]">{c.author.name}</span>
          <span>{c.author.points ?? 0} pts</span>
          <span>· {timeAgo(c.createdAt)}</span>
        </div>
        <p className="whitespace-pre-wrap break-words text-sm text-[var(--text-primary)]">{c.body}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <VoteControl target={{ commentId: c.id }} score={c.score} myVote={c.myVote} affected={[qk.post(postId)]} size="sm" />
          {canReplyAt(depth + 1) && (
            <button
              type="button"
              onClick={() => setReplying((r) => !r)}
              aria-expanded={replying}
              aria-label={`Reply to ${c.author.name}`}
              className="text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-secondary)]"
            >
              Reply
            </button>
          )}
          <AwardButton target={{ commentId: c.id }} authorId={c.author.id} myAward={c.myAward} affected={[qk.post(postId)]} />
        </div>
        {c.awards.length > 0 && (
          <div className="mt-2">
            <AwardChips awards={c.awards} />
          </div>
        )}
        {replying && (
          <div className="mt-2">
            <CommentComposer postId={postId} parentId={c.id} onDone={() => setReplying(false)} />
          </div>
        )}
      </div>
      {c.replies.map((r) => (
        <CommentNode key={r.id} postId={postId} c={r} depth={depth + 1} />
      ))}
    </div>
  );
}

export function CommentTree({ postId, comments }: { postId: string; comments: CommentDTO[] }) {
  if (comments.length === 0) {
    return <p className="py-4 text-sm text-[var(--text-muted)]">no comments yet - be the first.</p>;
  }
  return (
    <div>
      {comments.map((c) => (
        <CommentNode key={c.id} postId={postId} c={c} depth={0} />
      ))}
    </div>
  );
}
