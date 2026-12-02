import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { CredentialsForm } from '@/features/auth/Components/CredentialsForm';
import { ApiError } from '@/lib/api-error';

const meta = {
  title: 'Auth/CredentialsForm',
  component: CredentialsForm,
  args: { mode: 'login', submitLabel: 'Sign in', onSubmit: async () => undefined },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CredentialsForm>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Login: Story = {};

export const Register: Story = { args: { mode: 'register', submitLabel: 'Create account' } };

export const ValidationErrors: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(await canvas.findByText('Enter your email address.')).toBeInTheDocument();
  },
};

export const ServerError: Story = {
  args: {
    onSubmit: async () => {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Wrong email or password.');
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('Email'), 'demo@example.test');
    await userEvent.type(canvas.getByLabelText('Password'), 'demo-password-123');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Wrong email or password.');
  },
};
