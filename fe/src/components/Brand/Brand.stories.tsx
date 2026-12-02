import type { Meta, StoryObj } from '@storybook/react-vite';
import { Brand } from '@/components/Brand';

const meta = { title: 'Components/Brand', component: Brand } satisfies Meta<typeof Brand>;
export default meta;

export const Default: StoryObj<typeof meta> = {};

export const Compact: StoryObj<typeof meta> = { args: { compact: true } };
