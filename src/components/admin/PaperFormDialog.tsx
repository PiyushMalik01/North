'use client';

import { useState } from 'react';
import { toast } from 'sonner';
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
import { Label } from '@/components/ui/label';
import { useAdminResourceMutation } from '@/lib/academics/hooks';
import type { ResourceDTO, ResourceKind } from '@/lib/academics/types';

interface Draft {
  kind: ResourceKind;
  subjectCode: string;
  subjectName: string;
  title: string;
  year: string;
  url: string;
  durationMin: string;
}

function draftOf(paper: ResourceDTO | null): Draft {
  return {
    kind: paper?.kind ?? 'PYQ',
    subjectCode: paper?.subjectCode ?? '',
    subjectName: paper?.subjectName ?? '',
    title: paper?.title ?? '',
    year: paper?.year ? String(paper.year) : String(new Date().getFullYear() - 1),
    url: paper?.url ?? '',
    durationMin: paper?.durationMin ? String(paper.durationMin) : '',
  };
}

const selectClass =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

/** Add or edit a past paper or mock paper. Mounted fresh per open. */
export function PaperFormDialog({
  open,
  onOpenChange,
  paper,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paper: ResourceDTO | null;
}) {
  const [form, setForm] = useState<Draft>(() => draftOf(paper));
  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = useAdminResourceMutation((d: Draft) => {
    const body = {
      kind: d.kind,
      subjectCode: d.subjectCode,
      subjectName: d.subjectName,
      title: d.title,
      year: d.year ? Number(d.year) : null,
      url: d.url,
      durationMin: d.kind === 'MOCK' && d.durationMin ? Number(d.durationMin) : null,
    };
    return paper
      ? { url: `/api/admin/academic-resources/${paper.id}`, method: 'PATCH', body }
      : { url: '/api/admin/academic-resources', method: 'POST', body };
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate(form, {
      onSuccess: () => {
        toast.success(paper ? 'Paper updated' : 'Paper added');
        onOpenChange(false);
      },
      onError: (err) => toast.error(err.message || 'Could not save the paper'),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[85vw] max-w-4xl space-y-6 p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle>{paper ? 'Edit paper' : 'New paper'}</DialogTitle>
          <DialogDescription>
            Students see a paper when one of their subjects has the same course code. Codes are
            matched without spaces and in capitals, so &ldquo;cs 301&rdquo; and &ldquo;CS301&rdquo;
            are the same course.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-kind">Type</Label>
              <select id="p-kind" value={form.kind} onChange={set('kind')} className={selectClass}>
                <option value="PYQ">Past paper</option>
                <option value="MOCK">Mock paper</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-code">Course code</Label>
              <Input
                id="p-code"
                value={form.subjectCode}
                onChange={set('subjectCode')}
                placeholder="CS301"
                required
                maxLength={24}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-subject">Subject name</Label>
              <Input
                id="p-subject"
                value={form.subjectName}
                onChange={set('subjectName')}
                placeholder="Data Structures"
                required
                maxLength={120}
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-[2fr_1fr_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor="p-title">Title</Label>
              <Input
                id="p-title"
                value={form.title}
                onChange={set('title')}
                placeholder="End semester examination"
                required
                maxLength={160}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-year">Year</Label>
              <Input
                id="p-year"
                type="number"
                min={1990}
                max={2100}
                value={form.year}
                onChange={set('year')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-duration">Minutes (mocks)</Label>
              <Input
                id="p-duration"
                type="number"
                min={1}
                max={600}
                value={form.durationMin}
                onChange={set('durationMin')}
                disabled={form.kind !== 'MOCK'}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-url">Link to the PDF</Label>
            <Input
              id="p-url"
              type="url"
              value={form.url}
              onChange={set('url')}
              placeholder="https://drive.google.com/..."
              required
              maxLength={2000}
            />
            <p className="text-xs text-muted-foreground">
              Any public https link: Google Drive, the college site, or a repository.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : paper ? 'Save changes' : 'Add paper'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
