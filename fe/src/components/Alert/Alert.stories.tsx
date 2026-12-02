import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from '@/components/Alert';

const meta = { title: 'Components/Alert', component: Alert } satisfies Meta<typeof Alert>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Error: Story = { args: { tone: 'error', children: 'Wrong email or password.' } };
export const Info: Story = { args: { tone: 'info', children: 'Your account is ready.' } };
