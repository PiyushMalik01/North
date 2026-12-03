'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { AdminLesson, AdminNode } from '@/lib/skills/admin';
import type { LessonType } from '@/lib/skills/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, NativeSelect, TextArea } from './fields';
import { LessonRows } from './LessonRows';
import type { MutateSkills } from './useAdminSkills';

interface SkillLessonsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Read from the live tree, so the list updates after every save. */
  node: AdminNode | undefined;
  mutate: MutateSkills;
}

const EMPTY = {
  title: '',
  type: 'article' as LessonType,
  url: '',
  body: '',
  source: '',
  minutes: 10,
};

export function SkillLessonsDialog({ open, onOpenChange, node, mutate }: SkillLessonsDialogProps) {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setForm(EMPTY);
      setEditingId(null);
    }
  }

  if (!node) return null;

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function edit(lesson: AdminLesson) {
    setEditingId(lesson.id);
    setForm({
      title: lesson.title,
      type: lesson.type,
      url: lesson.url ?? '',
      body: lesson.body ?? '',
      source: lesson.source ?? '',
      minutes: lesson.minutes,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!node) return;
    setSaving(true);
    const data = {
      title: form.title,
      type: form.type,
      url: form.url.trim() || null,
      body: form.body.trim() || null,
      source: form.source.trim() || null,
      minutes: form.minutes,
    };
    const id = editingId
      ? await mutate({ op: 'lesson.update', id: editingId, data })
      : await mutate({ op: 'lesson.create', data: { nodeId: node.id, ...data } });
    setSaving(false);
    if (!id) return;
    toast.success(editingId ? 'Lesson updated' : 'Lesson added');
    setForm(EMPTY);
    setEditingId(null);
  }

  async function remove(lesson: AdminLesson) {
    if (
      !window.confirm(
        `Delete "${lesson.title}"? Learners who finished it lose that tick, and a skill after this one can lock again for anyone who had not finished the remaining lessons.`
      )
    )
      return;
    if (await mutate({ op: 'lesson.delete', id: lesson.id })) toast.success('Lesson deleted');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Lessons: {node.name}</DialogTitle>
          <DialogDescription>
            Finishing every lesson opens the skills that depend on this one. A skill with no lessons
            can only be cleared by its assessment.
          </DialogDescription>
        </DialogHeader>

        <LessonRows
          lessons={node.lessons}
          onEdit={edit}
          onRemove={(lesson) => void remove(lesson)}
        />

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-border pt-4">
          <p className="text-sm font-medium">{editingId ? 'Edit lesson' : 'Add a lesson'}</p>
          <Field id="l-title" label="Title">
            <Input
              id="l-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="l-type" label="Type">
              <NativeSelect
                id="l-type"
                value={form.type}
                onChange={(e) => set('type', e.target.value as LessonType)}
              >
                <option value="article">Article</option>
                <option value="video">Video</option>
                <option value="resource">Documentation</option>
                <option value="note">Note</option>
              </NativeSelect>
            </Field>
            <Field id="l-minutes" label="Minutes">
              <Input
                id="l-minutes"
                type="number"
                min={1}
                value={form.minutes}
                onChange={(e) => set('minutes', Number(e.target.value))}
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="l-url" label="Link" hint="Leave empty for a note.">
              <Input
                id="l-url"
                type="url"
                value={form.url}
                onChange={(e) => set('url', e.target.value)}
                placeholder="https://"
              />
            </Field>
            <Field id="l-source" label="Source" hint="Shown beside the lesson.">
              <Input
                id="l-source"
                value={form.source}
                onChange={(e) => set('source', e.target.value)}
                placeholder="MDN"
              />
            </Field>
          </div>
          <Field id="l-body" label="Text" hint="Optional. Shown under the title.">
            <TextArea id="l-body" value={form.body} onChange={(e) => set('body', e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY);
                }}
              >
                Cancel edit
              </Button>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving' : editingId ? 'Save lesson' : 'Add lesson'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
