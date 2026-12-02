import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { AddWidgetFields } from '@/features/dashboards/Components/AddWidgetDialog/AddWidgetFields';

const meta = {
  title: 'Dashboards/AddWidgetFields',
  component: AddWidgetFields,
  args: { types: ['page_view', 'signup', 'purchase'], dimensions: ['country', 'device', 'plan'], onClose: () => undefined, onAdd: () => undefined },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AddWidgetFields>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoEvents: Story = { args: { types: [], dimensions: [] } };
export const BreakdownMissingFields: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(canvas.getByLabelText('Shows'), 'breakdown');
    await userEvent.click(canvas.getByRole('button', { name: 'Add widget' }));
    await expect(await canvas.findByText('Enter a title.')).toBeInTheDocument();
    await expect(canvas.getByText('Choose a dimension.')).toBeInTheDocument();
  },
};
