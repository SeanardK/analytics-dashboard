import { AuthLayout } from '@/components/AuthLayout';
import { RegisterSection } from '@/features/auth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function RegisterPage() {
  useDocumentTitle('Create an account');
  return (
    <AuthLayout>
      <RegisterSection />
    </AuthLayout>
  );
}
