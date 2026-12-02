import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConfirmDialog } from '@/components/ConfirmDialog';

const meta = {
  title: 'Components/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    open: true,
    title: 'Delete dashboard',
    message: 'Delete "Demo overview (demo)" and all of its widgets? This cannot be undone.',
    confirmLabel: 'Delete dashboard',
    onConfirm: async () => undefined,
    onCancel: () => undefined,
  },
} satisfies Meta<typeof ConfirmDialog>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Discard: Story = { args: { title: 'Discard changes?', message: 'You have unsaved changes to this dashboard.', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing' } };
export const Failing: Story = {
  args: {
    onConfirm: async () => {
      throw new Error('Could not delete.');
    },
  },
};
