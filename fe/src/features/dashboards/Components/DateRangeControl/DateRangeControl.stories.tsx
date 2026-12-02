import type { Meta, StoryObj } from '@storybook/react-vite';
import { DateRangeControl } from '@/features/dashboards/Components/DateRangeControl';
import { presetRange } from '@/features/dashboards/utils/date-range';

const meta = {
  title: 'Dashboards/DateRangeControl',
  component: DateRangeControl,
  args: { range: presetRange('30d', new Date(2026, 11, 2)), onPreset: () => undefined, onCustom: (): boolean => true },
} satisfies Meta<typeof DateRangeControl>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Preset: Story = {};
export const Custom: Story = {
  args: { range: { preset: 'custom', from: new Date(2026, 10, 1).toISOString(), to: new Date(2026, 11, 1).toISOString() } },
};
export const Rejected: Story = { args: { range: { preset: 'custom', from: new Date(2026, 10, 1).toISOString(), to: new Date(2026, 11, 1).toISOString() }, onCustom: (): boolean => false } };
