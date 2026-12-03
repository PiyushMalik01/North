'use client';

import { Printer } from 'lucide-react';

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--active)] px-4 text-[12.5px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
    >
      <Printer size={14} aria-hidden /> Print or save as PDF
    </button>
  );
}
