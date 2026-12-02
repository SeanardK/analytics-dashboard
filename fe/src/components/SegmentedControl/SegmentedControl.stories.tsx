import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SegmentedControl } from '@/components/SegmentedControl';

const OPTIONS = [
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
];

const meta = { title: 'Components/SegmentedControl', component: SegmentedControl<string> } satisfies Meta<typeof SegmentedControl<string>>;
export default meta;

type Story = StoryObj<typeof meta>;

function Stateful(props: { options: { value: string; label: string; disabled?: boolean; hint?: string }[]; initial: string }) {
  const [value, setValue] = useState(props.initial);
  return <SegmentedControl label="Range" options={props.options} value={value} onChange={setValue} />;
}

export const Default: Story = {
  args: { label: 'Range', options: OPTIONS, value: '30d', onChange: () => undefined },
  render: () => <Stateful options={OPTIONS} initial="30d" />,
};

export const WithDisabledOption: Story = {
  args: { label: 'Range', options: OPTIONS, value: '30d', onChange: () => undefined },
  render: () => <Stateful options={[{ value: 'hour', label: 'Hour', disabled: true, hint: 'Hourly data is limited to 7 days' }, ...OPTIONS]} initial="30d" />,
};
