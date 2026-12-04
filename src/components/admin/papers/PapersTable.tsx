'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ROUTES } from '@/constants';
import { call, sourceLabel, type PaperRow } from './api';
import { ADMIN_PAPERS_CONFIG, type PaperScreenConfig } from './config';

/** Every past paper (and, for the admin, North practice paper), with a link into the editor. */
export function PapersTable({ config = ADMIN_PAPERS_CONFIG }: { config?: PaperScreenConfig }) {
  const [papers, setPapers] = useState<PaperRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { base, listHref, onStatus } = config;

  const load = useCallback(async () => {
    const r = await call<{ papers: PaperRow[] }>(base, 'GET');
    if (r.data) { setPapers(r.data.papers); setError(null); } else { setError(r.message); onStatus?.(r.status); }
  }, [base, onStatus]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const actions = (
    <>
      {config.ai && <Link href={ROUTES.ADMIN_PAPER_DRAFTS} className={buttonVariants({ variant: 'outline' })}>AI question queue</Link>}
      <Link href={`${listHref}/new`} className={buttonVariants()}>New paper</Link>
    </>
  );
  return (
    <div>
      {config.header({ title: 'Past papers', description: config.ai ? 'Practice papers and college exams learners can sit.' : 'Past exam papers of your college. A paper is visible to verified members of your college only when it is published.', actions })}
      {error && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
          <Button size="sm" variant="outline" onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {!papers && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}
      {papers && (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead><TableHead>Subject</TableHead><TableHead>Kind</TableHead>
                <TableHead>Minutes</TableHead><TableHead>Questions</TableHead><TableHead>Attempts</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {papers.length === 0 && (
                <TableRow><TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">No papers yet. Create the first one.</TableCell></TableRow>
              )}
              {papers.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="max-w-64 whitespace-normal break-words font-medium">
                    <Link href={`${listHref}/${p.id}`} className="underline-offset-2 hover:underline focus-visible:underline">{p.title}</Link>
                  </TableCell>
                  <TableCell>{p.tree.slug}</TableCell>
                  <TableCell>{sourceLabel(p)}</TableCell>
                  <TableCell>{p.minutes}</TableCell>
                  <TableCell>{p.questions}</TableCell>
                  <TableCell>{p.attempts}</TableCell>
                  <TableCell>{p.published ? <Badge variant="secondary">published</Badge> : <Badge variant="outline">draft</Badge>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
