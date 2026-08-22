import { Suspense } from 'react';
import AuthPage from '@/components/auth/AuthPage';

export const metadata = {
  title: 'Log in — North',
  description: 'Log in to your North account and continue building your skill profile.',
};

export default function LoginPage() {
  // AuthPage reads ?callbackUrl with useSearchParams, which opts the subtree
  // into client rendering. The boundary keeps the rest of the page prerendered.
  return (
    <Suspense>
      <AuthPage initialMode="login" />
    </Suspense>
  );
}
