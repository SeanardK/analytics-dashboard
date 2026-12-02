import type { Meta, StoryObj } from '@storybook/react-vite';
import { CreateDashboardDialog } from '@/features/dashboards/Components/CreateDashboardDialog';

const meta = {
  title: 'Dashboards/CreateDashboardDialog',
  component: CreateDashboardDialog,
  args: { open: true, onClose: () => undefined, onCreate: async () => undefined },
} satisfies Meta<typeof CreateDashboardDialog>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {};
export const ServerError: Story = {
  args: {
    onCreate: async () => {
      throw new Error('You can keep at most 10 dashboards');
    },
  },
};
