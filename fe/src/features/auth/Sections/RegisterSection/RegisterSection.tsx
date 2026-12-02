import { Link } from 'react-router';
import { ROUTES } from '@/constants/routes';
import { CredentialsForm } from '@/features/auth/Components/CredentialsForm';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ApiError } from '@/lib/api-error';

export function RegisterSection() {
  const { signUp, signIn } = useAuth();

  async function register(email: string, password: string) {
    await signUp(email, password);
    try {
      await signIn(email, password);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        throw new ApiError(429, error.code, 'Your account is ready. Too many attempts right now, so sign in again in a minute.');
      }
      throw new ApiError(0, 'SIGN_IN_FAILED', 'Your account is ready. Sign in to continue.');
    }
  }

  return (
    <section aria-labelledby="register-title" className="rounded-card border border-line bg-surface p-6">
      <h1 id="register-title" className="mb-1 text-xl font-semibold">
        Create an account
      </h1>
      <p className="mb-5 text-sm text-muted">Your events and dashboards stay private to you.</p>
      <CredentialsForm mode="register" submitLabel="Create account" onSubmit={({ email, password }) => register(email, password)} />
      <p className="mt-5 text-sm text-muted">
        Already have an account?{' '}
        <Link to={ROUTES.login} className="text-brand underline underline-offset-2 hover:text-brand-hover">
          Sign in
        </Link>
      </p>
    </section>
  );
}
