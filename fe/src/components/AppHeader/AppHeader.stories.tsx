import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppHeader } from '@/components/AppHeader';

const meta = {
  title: 'Components/AppHeader',
  component: AppHeader,
  args: { email: 'demo@example.test', onSignOut: () => undefined },
} satisfies Meta<typeof AppHeader>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SigningOut: Story = { args: { signingOut: true } };
