'use client';

import { AppIconRail } from './AppIconRail';
import { AppTopbar } from './AppTopbar';
import { ZoneSubnav } from './ZoneSubnav';
import { PageTransition } from './PageTransition';

/**
 * The internal app shell: a self-contained warm-cream world (.napp) holding the
 * slim icon rail, the search header, per-zone sub-tabs, and page content that
 * scrolls internally. Cloned from the reference dashboards' padded-canvas +
 * floating-panel layout.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="napp flex h-[100dvh] w-full gap-3.5 overflow-hidden p-3.5">
      <AppIconRail />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTopbar />
        <ZoneSubnav />
        <div className="no-scrollbar relative flex-1 overflow-y-auto pr-0.5">
          <PageTransition>{children}</PageTransition>
        </div>
      </main>
    </div>
  );
}
