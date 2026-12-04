import Link from 'next/link';
import { AnimatedLogo } from '@/components/shared/AnimatedLogo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

/** The frame of the small public auth pages: logo, theme toggle, a centred column. */
export function AuthShell({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col px-6 sm:px-12 lg:px-20 py-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center font-semibold text-[var(--text-primary)] font-[family-name:var(--font-oswald)] tracking-wider text-lg"
        >
          <AnimatedLogo size="w-7" />
          <span className="relative -ml-[0.4em] z-10">NORTH</span>
        </Link>
        <ThemeToggle />
      </div>
      <main className="flex-1 flex items-center">
        <div className="w-full max-w-[380px] mx-auto py-10">
          <h1 className="text-[1.625rem] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-[1.2]">
            {title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">{lead}</p>
          <div className="mt-7">{children}</div>
        </div>
      </main>
    </div>
  );
}

/** A quiet link back to the login form. */
export function BackToLogin({ label = 'Back to log in' }: { label?: string }) {
  return (
    <p className="mt-6 text-sm text-[var(--text-secondary)]">
      <Link href="/login" className="text-[var(--accent-text)] hover:text-[var(--accent)] transition-colors">
        {label}
      </Link>
    </p>
  );
}
