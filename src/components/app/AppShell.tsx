'use client';

import { AppAppearance } from './AppAppearance';
import { AppIconRail } from './AppIconRail';
import { AppToaster } from './AppToaster';
import { AppTopbar } from './AppTopbar';
import { PageTransition } from './PageTransition';
import { NorDock } from '@/components/nor/NorDock';

/**
 * The internal app shell: a self-contained warm-cream world (.napp) holding the
 * icon rail, the search header, and page content that scrolls internally.
 *
 * The zone sub-tabs used to live here, above every page title, which put the
 * navigation for a section on top of the heading that named it. Pages now
 * render `<ZoneTabs />` themselves, directly under their header, so the reading
 * order is: where am I, what is in here, then the content.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="napp flex h-[100dvh] w-full gap-3.5 overflow-hidden p-3.5 print:block print:h-auto print:overflow-visible print:p-0">
      <AppIconRail />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden print:block print:overflow-visible">
        <AppTopbar />
        <div className="no-scrollbar relative flex-1 overflow-y-auto px-1 pr-1.5 print:overflow-visible">
          <PageTransition>{children}</PageTransition>
        </div>
      </main>

      <NorDock />
      <AppToaster />
      <AppAppearance />
    </div>
  );
}
