'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { call } from './api';
import { errorBox } from './styles';

/** Confirm, then delete. Deleting also removes every attempt, so the count is stated. */
export function DeletePaperDialog({ id, title, attempts, onDeleted, base = '/api/admin/papers', className, onStatus }: {
  id: string; title: string; attempts: number; onDeleted: () => void; base?: string; className?: string; onStatus?: (status: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);

  async function remove() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const r = await call<{ ok: true }>(`${base}/${id}`, 'DELETE');
    // 404 means it is already gone, which is what was asked for.
    if (r.ok || r.status === 404) onDeleted();
    else { setError(r.message); setBusy(false); lock.current = false; onStatus?.(r.status); }
  }

  return (
    <>
      <Button type="button" variant="destructive" onClick={() => { setError(null); setOpen(true); }}>Delete paper</Button>
      <Dialog open={open} onOpenChange={(o) => { if (!busy) setOpen(o); }}>
        <DialogContent className={className}>
          <DialogHeader>
            <DialogTitle>Delete this paper?</DialogTitle>
            <DialogDescription className="whitespace-pre-wrap break-words">
              {`"${title}" and its questions will be deleted for good. It has ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}, and ${attempts === 1 ? 'it' : 'they'} will be deleted too.`}
            </DialogDescription>
          </DialogHeader>
          {error && <p role="alert" className={errorBox}>{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Keep it</Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting...' : 'Delete for good'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
