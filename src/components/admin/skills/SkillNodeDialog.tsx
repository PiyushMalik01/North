'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { AdminNode, AdminTree } from '@/lib/skills/admin';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { EMPTY_NODE_FORM, nodeFormFrom, type NodeForm } from './nodeForm';
import { SkillNodeFields } from './SkillNodeFields';
import { PrerequisitePicker } from './PrerequisitePicker';
import type { MutateSkills } from './useAdminSkills';

interface SkillNodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tree: AdminTree;
  /** When provided, the dialog edits this skill. */
  node?: AdminNode;
  mutate: MutateSkills;
}

export function SkillNodeDialog({ open, onOpenChange, tree, node, mutate }: SkillNodeDialogProps) {
  const [form, setForm] = useState<NodeForm>(EMPTY_NODE_FORM);
  const [saving, setSaving] = useState(false);

  // Reset when the dialog opens (render-time sync, no effect).
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setForm(node ? nodeFormFrom(node) : EMPTY_NODE_FORM);
  }

  const set = <K extends keyof NodeForm>(key: K, value: NodeForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const data = {
      name: form.name,
      description: form.description,
      whyNow: form.whyNow.trim() || null,
      branchId: form.branchId || null,
      difficulty: form.difficulty,
      estimatedHours: form.estimatedHours,
      xp: form.xp,
      passPercent: form.passPercent,
      topics: form.topics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    const id = node
      ? await mutate({ op: 'node.update', id: node.id, data })
      : await mutate({ op: 'node.create', data: { treeId: tree.id, slug: form.slug, ...data } });

    const edgesChanged =
      [...form.prerequisiteIds].sort().join() !== [...(node?.prerequisiteIds ?? [])].sort().join();
    const edgesOk =
      !id || !edgesChanged
        ? true
        : (await mutate({
            op: 'node.setPrerequisites',
            id,
            prerequisiteIds: form.prerequisiteIds,
          })) !== null;

    setSaving(false);
    if (!id) return;
    if (!edgesOk) {
      // The skill itself was saved. When it was just created, retrying this
      // form would try to create it a second time, so close and say what is left.
      if (!node) {
        toast.warning('Skill added without prerequisites. Edit it to set them.');
        onOpenChange(false);
      }
      return;
    }
    toast.success(node ? 'Skill updated' : 'Skill added');
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{node ? 'Edit skill' : 'New skill'}</DialogTitle>
          <DialogDescription>
            A skill is one node of the tree. Learners see it once the tree is published.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <SkillNodeFields tree={tree} form={form} editing={!!node} set={set} />

          <PrerequisitePicker
            tree={tree}
            nodeId={node?.id}
            selected={form.prerequisiteIds}
            onChange={(ids) => set('prerequisiteIds', ids)}
          />

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving' : node ? 'Save changes' : 'Add skill'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
