import { Suspense } from 'react';
import AuthPage from '@/components/auth/AuthPage';

export const metadata = {
  title: 'Sign up - North',
  description: 'Create your North account and start mapping your skills.',
};

export default function SignupPage() {
  // AuthPage reads ?callbackUrl with useSearchParams, which opts the subtree
  // into client rendering. The boundary keeps the rest of the page prerendered.
  return (
    <Suspense>
      <AuthPage initialMode="signup" />
    </Suspense>
  );
}
