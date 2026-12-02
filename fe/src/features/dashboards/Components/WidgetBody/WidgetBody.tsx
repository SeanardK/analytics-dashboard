import { lazy, Suspense } from 'react';
import { StateMessage } from '@/components/StateMessage';
import { BreakdownWidget } from '@/features/dashboards/Components/BreakdownWidget';
import { CountWidget } from '@/features/dashboards/Components/CountWidget';
import type { Widget } from '@/features/dashboards/types';

const SeriesWidget = lazy(() => import('@/features/dashboards/Components/SeriesWidget/SeriesWidget').then((module) => ({ default: module.SeriesWidget })));

export function WidgetBody({ widget, colorIndex = 0 }: { widget: Widget; colorIndex?: number }) {
  if (widget.kind === 'count') return <CountWidget widget={widget} />;
  if (widget.kind === 'series') {
    return (
      <Suspense fallback={<StateMessage compact tone="loading" title="Loading" />}>
        <SeriesWidget widget={widget} colorIndex={colorIndex} />
      </Suspense>
    );
  }
  return <BreakdownWidget widget={widget} />;
}
