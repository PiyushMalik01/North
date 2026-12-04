'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { FieldBlock, authInputClass, authSubmitClass } from '@/components/auth/fields';
import { AuthShell, BackToLogin } from './AuthShell';

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const SPENT = 'This link has expired or was already used.';

/** Spend a reset link on a new password. */
export function ResetForm() {
  const token = useSearchParams().get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);

  if (!TOKEN_RE.test(token)) {
    return (
      <AuthShell title="This link does not work" lead="It may be incomplete. Ask for a new link and open it from the latest email.">
        <Link href="/forgot-password" className={authSubmitClass}>
          Ask for a new link
        </Link>
        <BackToLogin />
      </AuthShell>
    );
  }

  if (state === 'done') {
    return (
      <AuthShell title="Password updated" lead="Log in with your new password. Anywhere else you were signed in has been signed out.">
        <Link href="/login" className={authSubmitClass}>
          Log in
        </Link>
      </AuthShell>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setState('saving');
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 429) throw new Error('Too many tries. Wait a few minutes.');
      if (res.status === 400 && !body.error?.startsWith('Invalid')) throw new Error(SPENT);
      if (!res.ok) throw new Error(body.error ?? 'Something went wrong. Try again.');
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setState('idle');
    }
  }

  return (
    <AuthShell title="Set a new password" lead="At least 8 characters. You will use it the next time you log in.">
      <form className="space-y-4" onSubmit={submit} noValidate>
        <FieldBlock label="New password" htmlFor="reset-password">
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            placeholder="Min. 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInputClass}
          />
        </FieldBlock>
        <FieldBlock label="Type it again" htmlFor="reset-confirm">
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={authInputClass}
          />
        </FieldBlock>
        {error && (
          <p className="text-sm text-red-500" role="alert">
            {error}{' '}
            {error === SPENT && (
              <Link href="/forgot-password" className="underline underline-offset-2">
                Ask for a new one
              </Link>
            )}
          </p>
        )}
        <button type="submit" disabled={state === 'saving'} className={authSubmitClass}>
          {state === 'saving' ? 'Saving…' : 'Save new password'}
        </button>
      </form>
      <BackToLogin />
    </AuthShell>
  );
}
