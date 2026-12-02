import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  args: {
    open: true,
    title: 'Delete dashboard',
    onClose: () => undefined,
    children: (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">Demo overview (demo) will be removed for good.</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost">Cancel</Button>
          <Button>Delete</Button>
        </div>
      </div>
    ),
  },
} satisfies Meta<typeof Dialog>;
export default meta;

export const Open: StoryObj<typeof meta> = {};
