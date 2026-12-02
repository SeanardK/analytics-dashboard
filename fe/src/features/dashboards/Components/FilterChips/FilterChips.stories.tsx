import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterChips } from '@/features/dashboards/Components/FilterChips';

const meta = {
  title: 'Dashboards/FilterChips',
  component: FilterChips,
  args: { filters: [], canAdd: true, onAdd: () => undefined, onRemove: () => undefined },
} satisfies Meta<typeof FilterChips>;
export default meta;

type Story = StoryObj<typeof meta>;

export const None: Story = {};
export const Some: Story = { args: { filters: [{ key: 'country', value: 'ID' }, { key: 'device', value: 'mobile' }] } };
export const LimitReached: Story = {
  args: { canAdd: false, filters: ['a', 'b', 'c', 'd', 'e'].map((key) => ({ key, value: 'demo' })) },
};
