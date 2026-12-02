import type { Meta, StoryObj } from '@storybook/react-vite';
import { SelectField } from '@/components/SelectField';

const meta = {
  title: 'Components/SelectField',
  component: SelectField,
  args: { label: 'Dimension', placeholder: 'Choose a dimension', options: [{ value: 'country', label: 'country' }, { value: 'device', label: 'device' }] },
} satisfies Meta<typeof SelectField>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithError: Story = { args: { error: 'Choose a dimension.' } };
export const Disabled: Story = { args: { disabled: true } };
