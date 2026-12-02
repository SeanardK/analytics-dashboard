import type { Meta, StoryObj } from '@storybook/react-vite';
import { DashboardGrid } from '@/features/dashboards/Components/DashboardGrid';
import { DEMO_WIDGETS } from '@/features/dashboards/demo-data';

const meta = { title: 'Dashboards/DashboardGrid', component: DashboardGrid, args: { widgets: DEMO_WIDGETS } } satisfies Meta<typeof DashboardGrid>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Phone: Story = { parameters: { viewport: { defaultViewport: 'mobile1' } } };
