'use client';

import { useRef, useState } from 'react';
import { Chip } from '@/components/app/ui/Chip';
import { INPUT } from '@/components/college/shared';
import { BTN_QUIET, BTN_SOLID } from '@/components/perch/parts';
import type { AnswerRow } from './types';

/** One answer, with the actions its viewer is allowed. */
export default function AnswerItem({
  answer,
  mine,
  canMark,
  busy,
  onEdit,
  onDelete,
  onMark,
}: {
  answer: AnswerRow;
  /** The viewer wrote it and may still change it. */
  mine: boolean;
  canMark: boolean;
  busy: boolean;
  onEdit: (body: string) => Promise<boolean>;
  onDelete: () => void;
  onMark: () => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const editBtn = useRef<HTMLButtonElement>(null);
  // The edit box is replaced by the Edit button: focus goes back to it.
  const closeEdit = () => {
    setText(null);
    requestAnimationFrame(() => editBtn.current?.focus());
  };

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-2)]">
        <span className="min-w-0 break-words text-[13px] font-semibold text-[var(--ink)]">{answer.author.name ?? '(no name)'}</span>
        {answer.authorRole && <Chip>{answer.authorRole}</Chip>}
        {answer.helpfulAt && <Chip variant="solid" hue="green">Marked helpful</Chip>}
      </div>
      {text === null ? (
        <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.55]">{answer.body}</p>
      ) : (
        <textarea
          aria-label="Edit your answer"
          autoFocus
          className={`${INPUT} min-h-24`}
          value={text}
          maxLength={4000}
          onChange={(e) => setText(e.target.value)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {text !== null ? (
          <>
            <button
              type="button"
              className={BTN_SOLID}
              disabled={busy || text.trim().length < 2}
              onClick={() => void onEdit(text.trim()).then((ok) => ok && closeEdit())}
            >
              Save answer
            </button>
            <button type="button" className={BTN_QUIET} disabled={busy} onClick={closeEdit}>
              Cancel
            </button>
          </>
        ) : (
          <>
            {canMark && (
              <button type="button" className={BTN_SOLID} disabled={busy} onClick={onMark}>
                Mark helpful
              </button>
            )}
            {mine && (
              <>
                <button ref={editBtn} type="button" className={BTN_QUIET} disabled={busy} onClick={() => setText(answer.body)}>
                  Edit
                </button>
                <button type="button" className={BTN_QUIET} disabled={busy} onClick={onDelete}>
                  Delete
                </button>
              </>
            )}
          </>
        )}
      </div>
    </li>
  );
}
