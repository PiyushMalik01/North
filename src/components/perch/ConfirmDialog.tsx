'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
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
  fallback,
}: {
  confirm: Confirm | null;
  busy: boolean;
  onClose: () => void;
  /** Where focus goes when the button that opened the dialog is gone (a removed row). */
  fallback: RefObject<HTMLElement | null>;
}) {
  // The last question stays while the dialog fades out, so it never empties mid-animation.
  const [held, setHeld] = useState<Confirm | null>(confirm);
  if (confirm && confirm !== held) setHeld(confirm);
  const trigger = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (confirm) {
      trigger.current = document.activeElement;
    }
  }, [confirm]);
  const shown = confirm ?? held;
  return (
    <Dialog open={!!confirm} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={false}
        finalFocus={() => (trigger.current instanceof HTMLElement && trigger.current.isConnected ? trigger.current : fallback.current)}
        className="napp bg-[var(--panel)] text-[var(--ink)] ring-[var(--line-2)]">
        <DialogHeader>
          <DialogTitle>{shown?.title}</DialogTitle>
          <DialogDescription>{shown?.body}</DialogDescription>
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
            {shown?.label}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
