import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';

export interface CredentialRow {
  id: string;
  skillName: string;
  scorePercent: number;
  issuedAt: string;
}

const date = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Signed credentials on a public profile: each links to its own verification page. */
export function CredentialList({ items }: { items: CredentialRow[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mx-auto mt-6 w-full max-w-[880px] rounded-[22px] bg-[var(--panel)] p-5 sm:p-6 print:hidden">
      <h2 className="text-[15px] font-bold tracking-[-0.01em]">Signed credentials</h2>
      <p className="mt-1 text-[12px] text-[var(--ink-3)]">
        Each one is signed by North. Open it to check the signature and that it has not been
        withdrawn.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((c) => (
          <li key={c.id}>
            <Link
              href={`/c/${c.id}`}
              className="flex min-h-[56px] items-center gap-3 rounded-2xl bg-[var(--panel-2)] px-4 py-3 focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
            >
              <BadgeCheck size={18} aria-hidden className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold">{c.skillName}</span>
                <span className="block text-[11.5px] text-[var(--ink-2)]">
                  {c.scorePercent}% · issued {date(c.issuedAt)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
