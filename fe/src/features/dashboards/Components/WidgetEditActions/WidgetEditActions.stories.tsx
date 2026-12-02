import type { Meta, StoryObj } from '@storybook/react-vite';
import { WidgetEditActions } from '@/features/dashboards/Components/WidgetEditActions';
import { WidgetFrame } from '@/features/dashboards/Components/WidgetFrame';

const meta = {
  title: 'Dashboards/WidgetEditActions',
  component: WidgetEditActions,
  args: { widgetId: 'views', title: 'Page views (demo)', index: 1, total: 3, width: 4, onMove: () => undefined, onResize: () => undefined, onRemove: () => undefined },
  decorators: [
    (Story, context) => (
      <div className="max-w-md">
        <WidgetFrame title={String(context.args.title)} tag="count" actions={<Story />}>
          <p className="text-sm text-muted">Body goes here.</p>
        </WidgetFrame>
      </div>
    ),
  ],
} satisfies Meta<typeof WidgetEditActions>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Middle: Story = {};
export const First: Story = { args: { index: 0 } };
export const Last: Story = { args: { index: 2 } };
export const OddWidth: Story = { args: { width: 5 } };
