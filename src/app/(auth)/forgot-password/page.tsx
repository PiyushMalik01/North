import { ForgotForm } from '@/components/auth/recovery/ForgotForm';

export const metadata = {
  title: 'Forgot password - North',
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return <ForgotForm />;
}
