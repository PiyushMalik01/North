'use client';

import { Award } from 'lucide-react';
import { toast } from 'sonner';
import type { QueryKey } from '@tanstack/react-query';
import { Chip } from '@/components/app/ui/Chip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAward, useMe } from '@/lib/huddle/hooks';
import type { AwardCount, AwardKind } from '@/lib/huddle/types';

const LABEL: Record<AwardKind, string> = { HELPFUL: 'Helpful', CLEAR: 'Clear', KIND: 'Kind' };
const KINDS = Object.keys(LABEL) as AwardKind[];

/** Awards received, as small counted chips. */
export function AwardChips({ awards }: { awards: AwardCount[] }) {
  if (awards.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Awards received">
      {awards.map((a) => (
        <li key={a.kind}>
          <Chip icon={Award}>
            {LABEL[a.kind]} {a.count}
          </Chip>
        </li>
      ))}
    </ul>
  );
}

const TRIGGER =
  'inline-flex items-center gap-1 rounded text-xs text-[var(--text-muted)] outline-none transition-colors hover:text-[var(--text-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--text-secondary)]';

/** Give one of three awards. Hidden on your own content. */
export function AwardButton({
  target,
  authorId,
  myAward,
  affected,
}: {
  target: { postId?: string; commentId?: string };
  authorId: string;
  myAward: AwardKind | null;
  affected: QueryKey[];
}) {
  const { data: me } = useMe();
  const give = useAward(affected);
  if (!me || me.id === authorId) return null;

  if (myAward) {
    return (
      <span className={TRIGGER} title="You gave this award">
        <Award size={13} /> You gave: {LABEL[myAward]}
      </span>
    );
  }

  const left = me.awardsLeftToday;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={TRIGGER}>
        <Award size={13} /> Award
        <span className="sr-only">, {left} left today</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="napp w-56 bg-[var(--panel)] text-[var(--ink)]">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{left} of 3 awards left today</DropdownMenuLabel>
          {KINDS.map((kind) => (
            <DropdownMenuItem
              key={kind}
              disabled={left === 0}
              onClick={() =>
                give.mutate(
                  { ...target, kind },
                  {
                    onError: (e) =>
                      toast.error(e instanceof Error ? e.message : 'Could not give that award.'),
                  }
                )
              }
            >
              {LABEL[kind]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
