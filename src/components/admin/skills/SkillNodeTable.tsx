'use client';

import { toast } from 'sonner';
import { Archive, ArchiveRestore, BookOpen, Pencil } from 'lucide-react';
import type { AdminNode, AdminTree } from '@/lib/skills/admin';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { MutateSkills } from './useAdminSkills';

interface SkillNodeTableProps {
  tree: AdminTree;
  mutate: MutateSkills;
  onEdit: (node: AdminNode) => void;
  onLessons: (node: AdminNode) => void;
  onEditBranch: (branch: AdminTree['branches'][number]) => void;
}

/** Every skill of one tree, grouped by branch, with what gates it. */
export function SkillNodeTable({
  tree,
  mutate,
  onEdit,
  onLessons,
  onEditBranch,
}: SkillNodeTableProps) {
  const nameOf = new Map(tree.nodes.map((n) => [n.id, n.name]));
  const groups = [
    ...tree.branches.map((branch) => ({
      branch,
      nodes: tree.nodes.filter((n) => n.branchId === branch.id),
    })),
    { branch: null, nodes: tree.nodes.filter((n) => n.branchId === null) },
  ].filter((g) => g.branch !== null || g.nodes.length > 0);

  async function retire(node: AdminNode) {
    const retiring = !node.retired;
    if (
      retiring &&
      !window.confirm(
        `Retire "${node.name}"? It disappears for learners and stops gating other skills. Its prerequisite links are removed and do not come back if you restore it. ${node.learners} learner${node.learners === 1 ? ' has' : 's have'} progress on it, which is kept.`
      )
    ) {
      return;
    }
    const ok = await mutate({ op: 'node.retire', id: node.id, retired: retiring });
    if (ok)
      toast.success(retiring ? 'Skill retired' : 'Skill restored. Set its prerequisites again.');
  }

  return (
    <div className="rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Skill</TableHead>
            <TableHead className="hidden md:table-cell">Needs</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Lessons</TableHead>
            <TableHead className="hidden text-right sm:table-cell">XP</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map(({ branch, nodes }) => (
            <BranchRows key={branch?.id ?? 'none'}>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableCell colSpan={5} className="py-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {branch?.name ?? 'No branch'}
                  </span>
                  {branch && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-1 size-6"
                      aria-label={`Edit branch ${branch.name}`}
                      onClick={() => onEditBranch(branch)}
                    >
                      <Pencil className="size-3" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
              {nodes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-sm text-muted-foreground">
                    No skills in this branch yet.
                  </TableCell>
                </TableRow>
              )}
              {nodes.map((node) => (
                <TableRow key={node.id} className={node.retired ? 'opacity-60' : undefined}>
                  <TableCell className="whitespace-normal">
                    <span className="block text-sm font-medium">{node.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {node.slug} · {node.difficulty} · {node.estimatedHours}h
                      {/* The lessons column is hidden on a phone, so say it here. */}
                      <span className="sm:hidden">
                        {' · '}
                        {node.lessons.length} lesson{node.lessons.length === 1 ? '' : 's'}
                      </span>
                    </span>
                    {node.retired && (
                      <Badge variant="secondary" className="mt-1">
                        Retired
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden max-w-[26ch] whitespace-normal text-xs text-muted-foreground md:table-cell">
                    {node.prerequisiteIds.length === 0
                      ? 'Nothing'
                      : node.prerequisiteIds.map((id) => nameOf.get(id) ?? 'Unknown').join(', ')}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {node.lessons.length === 0 ? (
                      <Badge variant="outline">None</Badge>
                    ) : (
                      node.lessons.length
                    )}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {node.xp}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Lessons of ${node.name}`}
                      onClick={() => onLessons(node)}
                    >
                      <BookOpen className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${node.name}`}
                      onClick={() => onEdit(node)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${node.retired ? 'Restore' : 'Retire'} ${node.name}`}
                      onClick={() => void retire(node)}
                    >
                      {node.retired ? (
                        <ArchiveRestore className="size-4" />
                      ) : (
                        <Archive className="size-4" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </BranchRows>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Groups rows without adding an element a table would reject. */
function BranchRows({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
