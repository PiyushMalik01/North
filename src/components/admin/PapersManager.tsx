'use client';

import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminResourceMutation, useAdminResources } from '@/lib/academics/hooks';
import type { ResourceDTO } from '@/lib/academics/types';
import { PaperFormDialog } from './PaperFormDialog';

/** Past papers and mock papers, matched to students by course code. */
export function PapersManager() {
  const { data: papers = [], isPending, error } = useAdminResources();
  const [editing, setEditing] = useState<ResourceDTO | 'new' | null>(null);
  const remove = useAdminResourceMutation((id: string) => ({
    url: `/api/admin/academic-resources/${id}`,
    method: 'DELETE',
  }));

  function confirmDelete(p: ResourceDTO) {
    if (
      !window.confirm(
        `Delete "${p.title}" (${p.subjectCode})? Students stop seeing it immediately.`
      )
    )
      return;
    remove.mutate(p.id, {
      onSuccess: () => toast.success('Paper deleted'),
      onError: (err) => toast.error(err.message || 'Could not delete the paper'),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground">
          Each paper appears in Chart for every student taking a subject with the same course code.
        </p>
        <Button onClick={() => setEditing('new')}>
          <Plus className="size-4" />
          New paper
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load papers: {error.message}
        </p>
      ) : isPending ? (
        <p className="text-sm text-muted-foreground">Loading papers…</p>
      ) : papers.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No papers yet. Add the first one and students taking that course will see it in Chart.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Year</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {papers.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">{p.subjectCode}</TableCell>
                  <TableCell>
                    <div className="font-medium">{p.title}</div>
                    <div className="text-xs text-muted-foreground">{p.subjectName}</div>
                  </TableCell>
                  <TableCell>
                    {p.kind === 'PYQ'
                      ? 'Past paper'
                      : `Mock${p.durationMin ? `, ${p.durationMin} min` : ''}`}
                  </TableCell>
                  <TableCell className="tabular-nums">{p.year ?? '-'}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        nativeButton={false}
                        render={<a href={p.url} target="_blank" rel="noopener noreferrer" />}
                        aria-label={`Open ${p.title}`}
                      >
                        <ExternalLink className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditing(p)}
                        aria-label={`Edit ${p.title}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => confirmDelete(p)}
                        disabled={remove.isPending}
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {editing && (
        <PaperFormDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          paper={editing === 'new' ? null : editing}
        />
      )}
    </div>
  );
}
