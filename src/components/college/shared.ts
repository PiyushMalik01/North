'use client';

import { useCallback, useRef, useState } from 'react';
import { describe, perchRequest } from '@/components/perch/api';

/** One text field, with a visible focus ring. */
export const INPUT =
  'w-full rounded-[14px] border border-[var(--line-2)] bg-[var(--panel)] px-3.5 py-2.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

export type CollegeRole = 'STUDENT' | 'TEACHER' | 'COLLEGE_ADMIN' | 'CLUB_OWNER';

export const ROLE_LABEL: Record<CollegeRole, string> = {
  STUDENT: 'Student',
  TEACHER: 'Teacher',
  COLLEGE_ADMIN: 'College admin',
  CLUB_OWNER: 'Club owner',
};

export const VERIFIED_LABEL: Record<string, string> = {
  GOOGLE_DOMAIN: 'Google sign-in on a college email',
  EMAIL_CODE: 'a code sent to a college email',
  COLLEGE_ADMIN: 'approval by a college admin',
  PLATFORM_ADMIN: 'approval by North',
};

export interface Application {
  id: string;
  collegeId: string | null;
  note: string;
  createdAt: string;
}

export interface MyCollege {
  member: {
    role: CollegeRole;
    status: 'PENDING' | 'ACTIVE';
    verifiedBy: string | null;
    college: { id: string; name: string; slug: string };
  } | null;
  application: Application | null;
}

/**
 * One request at a time: `busy` disables the buttons, `error` is the sentence to show.
 * `settled` runs after every outcome, so a 404 or 409 refreshes to the server's state.
 */
export function useAction(settled?: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback(
    async <T>(what: string, url: string, method: string, body?: unknown): Promise<T | null> => {
      if (running.current) return null;
      running.current = true;
      setBusy(true);
      setError(null);
      try {
        return await perchRequest<T>(url, { method, body });
      } catch (e) {
        setError(describe(e, what));
        return null;
      } finally {
        running.current = false;
        setBusy(false);
        settled?.();
      }
    },
    [settled]
  );
  return { busy, error, run, clear: () => setError(null) };
}
