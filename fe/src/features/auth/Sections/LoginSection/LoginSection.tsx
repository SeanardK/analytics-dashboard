import { Link } from 'react-router';
import { ROUTES } from '@/constants/routes';
import { CredentialsForm } from '@/features/auth/Components/CredentialsForm';
import { useAuth } from '@/features/auth/hooks/useAuth';

export function LoginSection() {
  const { signIn } = useAuth();
  return (
    <section aria-labelledby="login-title" className="rounded-card border border-line bg-surface p-6">
      <h1 id="login-title" className="mb-1 text-xl font-semibold">
        Sign in
      </h1>
      <p className="mb-5 text-sm text-muted">Open your dashboards.</p>
      <CredentialsForm mode="login" submitLabel="Sign in" onSubmit={({ email, password }) => signIn(email, password)} />
      <p className="mt-5 text-sm text-muted">
        New here?{' '}
        <Link to={ROUTES.register} className="text-brand underline underline-offset-2 hover:text-brand-hover">
          Create an account
        </Link>
      </p>
    </section>
  );
}
