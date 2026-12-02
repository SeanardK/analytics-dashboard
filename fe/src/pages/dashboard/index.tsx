import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function DashboardPage() {
  useDocumentTitle('Dashboards');
  return (
    <section aria-labelledby="dashboards-title">
      <h1 id="dashboards-title" className="text-xl font-semibold">
        Dashboards
      </h1>
      <p className="mt-2 text-muted">Your dashboards will appear here.</p>
    </section>
  );
}
