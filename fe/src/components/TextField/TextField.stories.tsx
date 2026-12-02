import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextField } from '@/components/TextField';

const meta = { title: 'Components/TextField', component: TextField, args: { label: 'Email', type: 'email' } } satisfies Meta<typeof TextField>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithHint: Story = { args: { label: 'Password', type: 'password', hint: '10 to 72 characters.' } };
export const WithError: Story = { args: { error: 'Enter a valid email address, like name@example.com.', defaultValue: 'name@' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: 'demo@example.test' } };
