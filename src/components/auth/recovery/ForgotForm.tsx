'use client';

import { useState } from 'react';
import { FieldBlock, authInputClass, authSubmitClass } from '@/components/auth/fields';
import { AuthShell, BackToLogin } from './AuthShell';

/** Ask for a reset link. Always ends on the same "check your inbox" screen. */
export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState('sending');
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.status === 429) throw new Error('Too many requests. Try again in an hour.');
      if (!res.ok) throw new Error('Enter the email address you signed up with.');
      setState('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setState('idle');
    }
  }

  if (state === 'sent') {
    return (
      <AuthShell
        title="Check your inbox"
        lead={`If ${email.trim()} has a North account, a link to set a new password is on its way. It works once, for 30 minutes.`}
      >
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Nothing after a few minutes? Check spam, or ask again.
        </p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-3 text-sm text-[var(--accent-text)] hover:text-[var(--accent)] transition-colors"
        >
          Use a different email
        </button>
        <BackToLogin />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot your password?" lead="Enter your email and we will send you a link to set a new one.">
      <form className="space-y-4" onSubmit={submit} noValidate>
        <FieldBlock label="Email" htmlFor="forgot-email">
          <input
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInputClass}
          />
        </FieldBlock>
        {error && (
          <p className="text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={state === 'sending' || !email.trim()} className={authSubmitClass}>
          {state === 'sending' ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <BackToLogin />
    </AuthShell>
  );
}
