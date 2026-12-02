import type { Meta, StoryObj } from '@storybook/react-vite';
import { WidgetFrame } from '@/features/dashboards/Components/WidgetFrame';

const meta = {
  title: 'Dashboards/WidgetFrame',
  component: WidgetFrame,
  args: { title: 'Page views (demo)', tag: 'count', children: <p className="text-sm text-muted">Body goes here.</p> },
} satisfies Meta<typeof WidgetFrame>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongTitle: Story = { args: { title: 'Page views from returning visitors on mobile devices in Indonesia over the last ninety days (demo)' } };
