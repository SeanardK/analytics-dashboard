import type { Meta, StoryObj } from '@storybook/react-vite';
import { CountDisplay } from '@/features/dashboards/Components/CountWidget';
import { DashboardGrid } from '@/features/dashboards/Components/DashboardGrid';
import { DEMO_WIDGETS } from '@/features/dashboards/demo-data';

const meta = {
  title: 'Dashboards/DashboardGrid',
  component: DashboardGrid,
  args: {
    widgets: DEMO_WIDGETS,
    renderWidget: (widget) =>
      widget.kind === 'count' ? (
        <CountDisplay value={1234} previous={1000} agg={widget.agg} spanDays={30} />
      ) : (
        <p className="text-sm text-muted">Chart for {widget.title}</p>
      ),
  },
} satisfies Meta<typeof DashboardGrid>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Phone: Story = { parameters: { viewport: { defaultViewport: 'mobile1' } } };
