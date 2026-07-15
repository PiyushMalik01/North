import { AppShell } from '@/components/app/AppShell';

/**
 * Unified internal shell for all zones: fixed left nav rail, polar canvas,
 * sticky topbar, and per-zone sub-tabs. Stays mounted across navigation so the
 * nav's spring indicator glides between zones instead of remounting.
 */
export default function ZonesLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
