'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, BookOpen, Check, FileText, Notebook, PlayCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LessonType, SkillLessonDTO } from '@/lib/skills/types';

interface LessonListProps {
  lessons: SkillLessonDTO[];
  /** Present when the viewer may tick lessons. Absent for visitors and locked skills. */
  onToggle?: (lesson: SkillLessonDTO) => void;
  /** The lesson whose write is in flight. */
  pendingId?: string | null;
}

const typeIcon: Record<LessonType, typeof BookOpen> = {
  article: FileText,
  video: PlayCircle,
  resource: BookOpen,
  note: Notebook,
};

const typeLabel: Record<LessonType, string> = {
  article: 'Read',
  video: 'Watch',
  resource: 'Doc',
  note: 'Note',
};

export function LessonList({ lessons, onToggle, pendingId }: LessonListProps) {
  if (lessons.length === 0) {
    return <p className="text-sm text-[var(--text-muted)]">Lessons coming soon for this skill.</p>;
  }

  return (
    <ol className="space-y-2">
      {lessons.map((lesson, i) => (
        <motion.li
          key={lesson.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.04 }}
          className={cn(
            'flex items-stretch rounded-lg border transition-colors duration-150',
            lesson.completed
              ? 'border-[var(--skill-completed)]/30 bg-[var(--skill-completed)]/5'
              : 'border-[var(--border-color)]'
          )}
        >
          <LessonBody lesson={lesson} index={i} />
          {onToggle && (
            <TickButton
              lesson={lesson}
              busy={pendingId === lesson.id}
              disabled={!!pendingId}
              onToggle={onToggle}
            />
          )}
        </motion.li>
      ))}
    </ol>
  );
}

function LessonBody({ lesson, index }: { lesson: SkillLessonDTO; index: number }) {
  const Icon = typeIcon[lesson.type];
  const className = cn(
    'group flex min-w-0 flex-1 items-start gap-4 rounded-lg px-4 py-3.5',
    lesson.url && 'transition-colors duration-150 hover:bg-[var(--surface-1)]'
  );

  const content = (
    <>
      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--surface-2)] font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
        {String(index + 1).padStart(2, '0')}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium leading-snug text-[var(--text-primary)]">
            {lesson.title}
          </p>
          {lesson.url && (
            <ArrowUpRight
              size={14}
              strokeWidth={2}
              className="mt-0.5 shrink-0 text-[var(--text-muted)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
            />
          )}
        </div>
        {lesson.body && (
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{lesson.body}</p>
        )}
        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
          <Icon size={11} strokeWidth={2} />
          <span>{typeLabel[lesson.type]}</span>
          <span className="opacity-50">·</span>
          <span className="tabular-nums">{lesson.minutes} min</span>
          {lesson.source && (
            <>
              <span className="opacity-50">·</span>
              <span className="truncate">{lesson.source}</span>
            </>
          )}
        </div>
      </div>
    </>
  );

  return lesson.url ? (
    <a href={lesson.url} target="_blank" rel="noreferrer noopener" className={className}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  );
}

function TickButton({
  lesson,
  busy,
  disabled,
  onToggle,
}: {
  lesson: SkillLessonDTO;
  busy: boolean;
  disabled: boolean;
  onToggle: (lesson: SkillLessonDTO) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={lesson.completed}
      aria-label={`Done: ${lesson.title}`}
      aria-busy={busy}
      // Not the `disabled` attribute: that would drop keyboard focus from the
      // button being pressed while its own write is in flight.
      aria-disabled={disabled}
      onClick={() => !disabled && onToggle(lesson)}
      className={cn(
        'flex w-12 shrink-0 items-center justify-center rounded-r-lg border-l border-[var(--border-color)]',
        'transition-colors duration-150 hover:bg-[var(--surface-1)]',
        'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]',
        disabled && 'cursor-not-allowed',
        busy && 'opacity-50'
      )}
    >
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-full border transition-colors duration-150',
          lesson.completed
            ? 'border-[var(--skill-completed)] bg-[var(--skill-completed)] text-[var(--background)]'
            : 'border-[var(--border-hover)] text-transparent'
        )}
      >
        <Check size={12} strokeWidth={3} />
      </span>
    </button>
  );
}
