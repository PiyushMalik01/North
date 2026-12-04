'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, NotebookPen } from 'lucide-react';
import { Panel } from '@/components/app/ui/Panel';
import { Markdown } from '@/components/shared/Markdown';
import { cn } from '@/lib/utils';

/** North's own study notes for a course, loaded on their own so the catalog stays light. Key it by course id. */
export function CourseNotes({ courseId }: { courseId: string }) {
  const [notes, setNotes] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/content/courses/${encodeURIComponent(courseId)}/notes`)
      .then((r) => (r.ok ? (r.json() as Promise<{ notes: string | null }>) : { notes: null }))
      .then((d) => live && setNotes(d.notes))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [courseId]);

  if (!notes) return null;

  return (
    <Panel as="section" className="mt-6 min-w-0">
      <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em]">
        <NotebookPen size={16} aria-hidden /> Study notes
      </h2>
      <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
        Written by North to go with the course. Read them before or after each module.
      </p>
      <div className={cn('relative mt-4', !open && 'max-h-[22rem] overflow-hidden')}>
        <Markdown className="text-[14px] leading-relaxed">{notes}</Markdown>
        {!open && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--panel)] to-transparent"
          />
        )}
      </div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-4 text-[12.5px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
      >
        {open ? 'Show less' : 'Read all notes'}
        <ChevronDown
          size={14}
          aria-hidden
          className={cn('transition-transform', open && 'rotate-180')}
        />
      </button>
    </Panel>
  );
}
