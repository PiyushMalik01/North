'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BTN_QUIET, BTN_SOLID } from './parts';

export interface Confirm {
  title: string;
  body: string;
  label: string;
  run: () => Promise<unknown>;
}

/** The app's dialog (focus trap, Escape, overlay) as a yes or no question. */
export function ConfirmDialog({
  confirm,
  busy,
  onClose,
}: {
  confirm: Confirm | null;
  busy: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!confirm} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={false} className="napp bg-[var(--panel)] text-[var(--ink)] ring-[var(--line-2)]">
        <DialogHeader>
          <DialogTitle>{confirm?.title}</DialogTitle>
          <DialogDescription>{confirm?.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="border-[var(--line)] bg-[var(--panel-2)]">
          <button type="button" className={BTN_QUIET} disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={BTN_SOLID}
            disabled={busy}
            onClick={() => void confirm?.run().then(onClose)}
          >
            {confirm?.label}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
