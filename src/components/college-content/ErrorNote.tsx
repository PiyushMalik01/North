import Link from 'next/link';
import { ROUTES } from '@/constants';
import type { Fail } from './api';

/** A failed call, said once. A 401 carries the way back in. */
export function ErrorNote({ fail }: { fail: Fail | null }) {
  if (!fail) return null;
  return (
    <p role="alert" className="mb-3.5 break-words rounded-[14px] border border-[var(--line-2)] bg-[var(--panel-2)] p-3 text-[13px] text-[var(--ink)]">
      {fail.message}
      {fail.status === 401 && <> <Link href={ROUTES.LOGIN} className="font-bold underline">Sign in</Link></>}
    </p>
  );
}
