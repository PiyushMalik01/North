'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{confirm?.title}</DialogTitle>
          <DialogDescription>{confirm?.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" className="h-10" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="h-10"
            disabled={busy}
            onClick={() => void confirm?.run().then(onClose)}
          >
            {confirm?.label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
