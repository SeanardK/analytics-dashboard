import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreakdownList } from '@/features/dashboards/Components/BreakdownWidget';

const meta = {
  title: 'Dashboards/BreakdownList',
  component: BreakdownList,
  args: {
    label: 'Page views by country (demo)',
    agg: 'count',
    items: [
      { key: 'Indonesia', value: 4859 },
      { key: 'United States', value: 2449 },
      { key: 'Singapore', value: 1441 },
      { key: 'India', value: 1193 },
      { key: 'Other', value: 958 },
      { key: '(none)', value: 12 },
    ],
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm rounded-card border border-line bg-surface p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BreakdownList>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selectable: Story = { args: { dimension: 'country', onSelect: () => undefined } };
export const Sum: Story = { args: { agg: 'sum', items: [{ key: 'pro', value: 1204.5 }, { key: 'team', value: 310 }] } };
export const LongLabel: Story = {
  args: { items: [{ key: 'A very long referrer name that should truncate instead of breaking the layout of the widget', value: 120 }, { key: 'short', value: 3 }] },
};
