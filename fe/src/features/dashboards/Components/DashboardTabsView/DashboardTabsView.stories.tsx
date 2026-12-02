import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { DashboardTabsView } from '@/features/dashboards/Components/DashboardTabsView';

const meta = {
  title: 'Dashboards/DashboardTabsView',
  component: DashboardTabsView,
  args: {
    dashboards: [
      { id: 'a', name: 'Demo overview' },
      { id: 'b', name: 'Launch week (demo)' },
    ],
    onNew: () => undefined,
  },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/dashboards/a']}>
        <div className="flex h-13 border-b border-line">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DashboardTabsView>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoDashboards: Story = { args: { dashboards: [] } };
