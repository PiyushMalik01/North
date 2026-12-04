import Link from 'next/link';

/**
 * The frame for pages a signed-out visitor can open (public profile, resume,
 * recruiter search): the cream app world without the signed-in nav.
 */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="napp min-h-screen px-4 py-6 sm:px-8 print:bg-white print:p-0">
      <header className="mx-auto mb-6 flex w-full max-w-[880px] items-center justify-between print:hidden">
        <Link
          href="/"
          className="rounded-full text-[15px] font-extrabold tracking-[-0.02em] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink)]"
        >
          North
        </Link>
        <span className="text-[11.5px] font-semibold text-[var(--ink-3)]">
          Skills proven, not claimed
        </span>
      </header>
      <main>{children}</main>
    </div>
  );
}
