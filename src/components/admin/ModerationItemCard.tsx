'use client';

import Link from 'next/link';
import { Check, Trash2, Flag, MessageSquare, MessagesSquare, FileText, Undo2, ExternalLink } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ModerationItem } from '@/lib/admin/client';

const SEVERE = new Set(['HARASSMENT', 'HATE']);

function ReasonBadge({ reason }: { reason: string }) {
  return (
    <Badge variant={SEVERE.has(reason) ? 'destructive' : 'outline'}>
      {reason.toLowerCase().replace('_', ' ')}
    </Badge>
  );
}

export function ModerationItemCard({
  item,
  busy,
  onResolve,
}: {
  item: ModerationItem;
  busy: boolean;
  onResolve: (item: ModerationItem, action: 'approve' | 'remove' | 'restore') => void;
}) {
  return (
    <Card role="article" aria-label={`Reported ${item.kind} by ${item.author}`}>
      <CardContent className="pt-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {item.kind === 'post' ? (
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : item.kind === 'message' ? (
            <MessagesSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          {item.kind === 'message' && <Badge variant="secondary">Chat message</Badge>}
          <span className="font-medium text-foreground">{item.author}</span>
          {item.reasons.map((r) => (
            <ReasonBadge key={r} reason={r} />
          ))}
          <span className="flex items-center gap-1 text-muted-foreground">
            <Flag className="h-3.5 w-3.5" />
            {item.reports}
          </span>
          {item.removed && <Badge variant="destructive">removed</Badge>}
          <time
            dateTime={item.firstReportedAt}
            className="ml-auto text-xs text-muted-foreground"
            title={new Date(item.firstReportedAt).toLocaleString()}
          >
            {new Date(item.firstReportedAt).toLocaleDateString()}
          </time>
        </div>

        {item.auto && (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">Automatic check</Badge>
            {item.autoNote}
          </p>
        )}

        <p className="mt-2 line-clamp-3 text-sm italic text-muted-foreground">
          &ldquo;{item.excerpt}&rdquo;
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {item.status === 'PENDING' && !item.removed ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => onResolve(item, 'approve')}
                className="gap-1.5"
              >
                <Check className="h-3.5 w-3.5" />
                Keep
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => onResolve(item, 'remove')}
                className="gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            </>
          ) : item.removed ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onResolve(item, 'restore')}
              className="gap-1.5"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Restore
            </Button>
          ) : (
            <Badge variant="outline" className="border-emerald-600 text-emerald-600">
              kept
            </Badge>
          )}

          {item.postId && (
            <Link
              href={`/huddle/post/${item.postId}`}
              className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground transition-opacity hover:opacity-70"
            >
              View in context
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
