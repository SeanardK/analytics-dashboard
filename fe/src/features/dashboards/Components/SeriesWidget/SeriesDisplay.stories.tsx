import type { Meta, StoryObj } from '@storybook/react-vite';
import { SeriesDisplay } from '@/features/dashboards/Components/SeriesWidget';
import { demoSeries } from '@/features/dashboards/demo-data';

const meta = {
  title: 'Dashboards/SeriesDisplay',
  component: SeriesDisplay,
  args: { title: 'Page views over time (demo)', points: demoSeries(30), interval: 'day', agg: 'count', color: 'var(--series-1)', chartId: 'story' },
  decorators: [
    (Story) => (
      <div className="max-w-3xl rounded-card border border-line bg-surface p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SeriesDisplay>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Daily: Story = {};
export const Weekly: Story = { args: { title: 'Revenue per week (demo)', agg: 'sum', interval: 'week', color: 'var(--series-2)', points: demoSeries(13) } };
export const WithNote: Story = { args: { note: 'Shown per day because hourly data is limited to 7 days.' } };
