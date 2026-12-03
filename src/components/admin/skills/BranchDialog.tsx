'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { AdminTree } from '@/lib/skills/admin';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from './fields';
import type { MutateSkills } from './useAdminSkills';

interface BranchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tree: AdminTree;
  /** When provided, the dialog edits this branch. */
  branch?: AdminTree['branches'][number];
  mutate: MutateSkills;
}

const EMPTY = { slug: '', name: '', description: '' };

export function BranchDialog({ open, onOpenChange, tree, branch, mutate }: BranchDialogProps) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open)
      setForm(
        branch ? { slug: branch.slug, name: branch.name, description: branch.description } : EMPTY
      );
  }

  const set = (key: keyof typeof EMPTY, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { slug, ...data } = form;
    const id = branch
      ? await mutate({ op: 'branch.update', id: branch.id, data })
      : await mutate({ op: 'branch.create', data: { treeId: tree.id, slug, ...data } });
    setSaving(false);
    if (!id) return;
    toast.success(branch ? 'Branch updated' : 'Branch added');
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{branch ? 'Edit branch' : 'New branch'}</DialogTitle>
          <DialogDescription>A branch is a column of related skills on the map.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <Field id="b-name" label="Name">
            <Input
              id="b-name"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              required
            />
          </Field>
          <Field
            id="b-slug"
            label="Slug"
            hint={branch ? 'Fixed once created.' : 'Lowercase, hyphenated.'}
          >
            <Input
              id="b-slug"
              value={form.slug}
              onChange={(e) => set('slug', e.target.value)}
              disabled={!!branch}
              required
            />
          </Field>
          <Field id="b-description" label="Description">
            <Input
              id="b-description"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              required
            />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving' : branch ? 'Save changes' : 'Add branch'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
