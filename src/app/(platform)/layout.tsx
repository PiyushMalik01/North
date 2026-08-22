import PlatformShell from '@/components/platform/PlatformShell';

/**
 * The `(platform)` group holds both the signed-in app and the public skill
 * catalogue, so it deliberately does nothing dynamic: forcing dynamic rendering
 * here would turn the fifty prerendered `/skills/*` pages into per-request
 * renders for no benefit.
 *
 * The maintenance and feature-flag gates live one level down, in
 * `(zones)/layout.tsx`, which covers the app itself.
 */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return <PlatformShell>{children}</PlatformShell>;
}
