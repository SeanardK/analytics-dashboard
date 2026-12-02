import { AuthLayout } from '@/components/AuthLayout';
import { LoginSection } from '@/features/auth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function LoginPage() {
  useDocumentTitle('Sign in');
  return (
    <AuthLayout>
      <LoginSection />
    </AuthLayout>
  );
}
