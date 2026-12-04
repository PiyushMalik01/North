'use client';

import { usePathname } from 'next/navigation';
import { AppShell } from '@/components/app/AppShell';

interface PlatformShellProps {
  children: React.ReactNode;
}

/**
 * Wraps the `(platform)` pages that live outside the `(zones)` group: settings
 * and the public skill pages (which stay cached: this wrapper is client-only),
 * in the same AppShell the zones use, so the whole
 * product shares one chrome. Zone routes carry their own AppShell via
 * `(zones)/layout.tsx`, so those pass straight through to avoid double-wrapping.
 */
export default function PlatformShell({ children }: PlatformShellProps) {
  const pathname = usePathname();

  const shellPaths = ['/settings', '/skills'];
  const usesShell = shellPaths.some((p) => pathname.startsWith(p));

  if (!usesShell) {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}
