'use client';

import { Pencil, Trash2 } from 'lucide-react';
import type { AdminLesson } from '@/lib/skills/admin';
import { Button } from '@/components/ui/button';

interface LessonRowsProps {
  lessons: AdminLesson[];
  onEdit: (lesson: AdminLesson) => void;
  onRemove: (lesson: AdminLesson) => void;
}

/** A skill's lessons in order, each with edit and delete. */
export function LessonRows({ lessons, onEdit, onRemove }: LessonRowsProps) {
  return (
    <>
      {lessons.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">No lessons yet. Add the first below.</p>
      ) : (
        <ol className="space-y-1.5">
          {lessons.map((lesson, i) => (
            <li
              key={lesson.id}
              className="flex items-center gap-2 rounded-md border border-border px-3 py-2"
            >
              <span className="w-5 text-xs tabular-nums text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{lesson.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {lesson.status === 'DRAFT' ? 'Draft · ' : ''}
                  {lesson.type} · {lesson.minutes} min{lesson.source ? ` · ${lesson.source}` : ''}
                </span>
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${lesson.title}`}
                onClick={() => onEdit(lesson)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${lesson.title}`}
                onClick={() => onRemove(lesson)}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
