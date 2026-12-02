import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { AddFilterFields } from '@/features/dashboards/Components/AddFilterDialog/AddFilterFields';

const meta = {
  title: 'Dashboards/AddFilterFields',
  component: AddFilterFields,
  args: {
    dimensions: { country: ['ID', 'US', 'SG'], device: ['mobile', 'desktop'] },
    usedKeys: [],
    onClose: () => undefined,
    onAdd: () => undefined,
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AddFilterFields>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ReplacesExisting: Story = { args: { usedKeys: ['country'] } };
export const NoDimensions: Story = { args: { dimensions: {} } };
export const MissingChoice: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Add filter' }));
    await expect(await canvas.findByText('Choose a dimension.')).toBeInTheDocument();
  },
};
