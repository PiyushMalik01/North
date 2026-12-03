'use client';

import { Toaster } from '@/components/ui/sonner';

/**
 * Toast container for the signed-in app.
 *
 * The shared `Toaster` reads the global popover tokens, which follow the
 * dark/light toggle. The app shell does not: it is always the cream `.napp`
 * palette. So the colours are pinned to the `.napp` tokens here, otherwise a
 * dark toast would appear on a cream page.
 */
export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      theme="light"
      style={
        {
          '--normal-bg': 'var(--panel)',
          '--normal-text': 'var(--ink)',
          '--normal-border': 'var(--line-2)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
    />
  );
}
