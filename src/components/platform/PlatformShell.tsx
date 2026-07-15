'use client';

import { usePathname } from 'next/navigation';
import { AppShell } from '@/components/app/AppShell';

interface PlatformShellProps {
  children: React.ReactNode;
}

/**
 * Wraps the legacy `(platform)` pages (skills, codespaces, diagnostic, profile)
 * in the same unified AppShell the zones use, so the whole product shares one
 * chrome. Zone routes carry their own AppShell via `(zones)/layout.tsx`, so
 * those pass straight through here to avoid double-wrapping.
 */
export default function PlatformShell({ children }: PlatformShellProps) {
  const pathname = usePathname();

  const legacyShellPaths = ['/skills', '/codespaces', '/diagnostic', '/profile', '/settings'];
  const usesLegacyShell = legacyShellPaths.some((p) => pathname.startsWith(p));

  if (!usesLegacyShell) {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}
