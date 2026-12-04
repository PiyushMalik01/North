import { Suspense } from 'react';
import { ResetForm } from '@/components/auth/recovery/ResetForm';

export const metadata = {
  title: 'Set a new password - North',
  robots: { index: false },
  // The token is in the address; never send it to another site as a referrer.
  referrer: 'no-referrer' as const,
};

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
