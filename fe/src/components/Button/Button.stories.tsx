import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/Button';

const meta = { title: 'Components/Button', component: Button, args: { children: 'Save dashboard' } } satisfies Meta<typeof Button>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Delete dashboard' } };
export const Small: Story = { args: { size: 'sm' } };
export const Loading: Story = { args: { loading: true, children: 'Saving' } };
export const Disabled: Story = { args: { disabled: true } };
