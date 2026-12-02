import type { Meta, StoryObj } from '@storybook/react-vite';
import { CountDisplay } from '@/features/dashboards/Components/CountWidget';

const meta = {
  title: 'Dashboards/CountDisplay',
  component: CountDisplay,
  args: { value: 12066, previous: 9411, agg: 'count', spanDays: 30 },
} satisfies Meta<typeof CountDisplay>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Up: Story = {};
export const Down: Story = { args: { value: 8914.5, previous: 9200, agg: 'sum' } };
export const Flat: Story = { args: { value: 10, previous: 10 } };
export const NoPreviousData: Story = { args: { value: 10, previous: 0 } };
export const Zero: Story = { args: { value: 0, previous: 0 } };
