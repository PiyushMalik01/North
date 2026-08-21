import Link from 'next/link';

/** Shown to every non-admin while the `maintenance` flag is on. */
export function MaintenanceNotice() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] uppercase tracking-[0.3em] text-[var(--text-muted)]">north</p>
      <h1 className="mt-2 font-[family-name:var(--font-oswald)] text-4xl lowercase text-[var(--text-primary)] sm:text-5xl">
        back shortly
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
        We are making some changes. Your progress is safe — nothing is lost while the platform is
        paused.
      </p>
      <Link
        href="/"
        className="mt-8 text-sm font-medium text-[var(--accent-text)] transition-opacity hover:opacity-70"
      >
        Back to the homepage
      </Link>
    </main>
  );
}
