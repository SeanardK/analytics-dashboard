import { Link } from 'react-router';
import { AuthLayout } from '@/components/AuthLayout';
import { ROUTES } from '@/constants/routes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <AuthLayout>
      <section aria-labelledby="not-found-title">
        <h1 id="not-found-title" className="text-xl font-semibold">
          Page not found
        </h1>
        <p className="mt-2 text-muted">That address does not lead anywhere.</p>
        <Link to={ROUTES.home} className="mt-4 inline-block text-brand underline underline-offset-2 hover:text-brand-hover">
          Go to your dashboards
        </Link>
      </section>
    </AuthLayout>
  );
}
