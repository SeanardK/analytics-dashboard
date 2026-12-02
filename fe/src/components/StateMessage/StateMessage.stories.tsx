import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/Button';
import { StateMessage } from '@/components/StateMessage';

const meta = { title: 'Components/StateMessage', component: StateMessage } satisfies Meta<typeof StateMessage>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = { args: { tone: 'loading', title: 'Loading your dashboards' } };
export const Empty: Story = {
  args: {
    tone: 'empty',
    title: 'No dashboards yet',
    description: 'A dashboard holds the counts, trends, and breakdowns you want to watch.',
    action: <Button>Create your first dashboard</Button>,
  },
};
export const Error: Story = {
  args: { tone: 'error', title: 'Could not load your dashboards', description: 'Cannot reach the server.', action: <Button>Try again</Button> },
};
