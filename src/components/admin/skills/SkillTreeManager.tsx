'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import type { AdminNode, AdminTree } from '@/lib/skills/admin';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { NativeSelect } from './fields';
import { useAdminSkills } from './useAdminSkills';
import { SkillNodeTable } from './SkillNodeTable';
import { SkillNodeDialog } from './SkillNodeDialog';
import { SkillLessonsDialog } from './SkillLessonsDialog';
import { BranchDialog } from './BranchDialog';

type Open =
  | { kind: 'node'; node?: AdminNode }
  | { kind: 'lessons'; nodeId: string }
  | { kind: 'branch'; branch?: AdminTree['branches'][number] }
  | null;

/**
 * The skill tree editor. This is the tree every learner's map, dashboard and
 * skill pages are drawn from, so a change here is live as soon as it saves.
 */
export function SkillTreeManager() {
  const { trees, failed, reload, mutate } = useAdminSkills();
  const [treeId, setTreeId] = useState<string | null>(null);
  const [open, setOpen] = useState<Open>(null);

  if (!trees) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground" role="status">
        {failed ? 'The skill trees did not load.' : 'Loading skill trees'}
        {failed && (
          <Button variant="link" size="sm" onClick={() => void reload()}>
            Try again
          </Button>
        )}
      </p>
    );
  }

  const tree = trees.find((t) => t.id === treeId) ?? trees[0];
  if (!tree) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No skill tree exists yet. Run the seed to create the first one.
      </p>
    );
  }

  const live = tree.nodes.filter((n) => !n.retired).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {trees.length > 1 && (
          <NativeSelect
            aria-label="Skill tree"
            className="w-auto"
            value={tree.id}
            onChange={(e) => setTreeId(e.target.value)}
          >
            {trees.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium">{tree.name}</p>
          <p className="text-xs text-muted-foreground">
            {live} skills in {tree.branches.length} branches
            {tree.nodes.length > live ? `, ${tree.nodes.length - live} retired` : ''}
          </p>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch
              id="tree-published"
              checked={tree.published}
              onCheckedChange={async (published) => {
                const ok = await mutate({ op: 'tree.update', id: tree.id, data: { published } });
                if (ok) toast.success(published ? 'Tree published' : 'Tree hidden from learners');
              }}
            />
            <Label htmlFor="tree-published">Published</Label>
          </div>
          <Button variant="outline" size="sm" onClick={() => setOpen({ kind: 'branch' })}>
            <Plus className="size-4" />
            Branch
          </Button>
          <Button size="sm" onClick={() => setOpen({ kind: 'node' })}>
            <Plus className="size-4" />
            Skill
          </Button>
        </div>
      </div>

      <SkillNodeTable
        tree={tree}
        mutate={mutate}
        onEdit={(node) => setOpen({ kind: 'node', node })}
        onLessons={(node) => setOpen({ kind: 'lessons', nodeId: node.id })}
        onEditBranch={(branch) => setOpen({ kind: 'branch', branch })}
      />

      <SkillNodeDialog
        open={open?.kind === 'node'}
        onOpenChange={(next) => !next && setOpen(null)}
        tree={tree}
        node={open?.kind === 'node' ? open.node : undefined}
        mutate={mutate}
      />
      <SkillLessonsDialog
        open={open?.kind === 'lessons'}
        onOpenChange={(next) => !next && setOpen(null)}
        node={open?.kind === 'lessons' ? tree.nodes.find((n) => n.id === open.nodeId) : undefined}
        mutate={mutate}
      />
      <BranchDialog
        open={open?.kind === 'branch'}
        onOpenChange={(next) => !next && setOpen(null)}
        tree={tree}
        branch={open?.kind === 'branch' ? open.branch : undefined}
        mutate={mutate}
      />
    </div>
  );
}
