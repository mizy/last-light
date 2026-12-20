import type { Meta, StoryObj } from '@storybook/react'
import { SettlementScene } from './SettlementScene'

const meta = { title: 'Game/SettlementScene', component: SettlementScene, parameters: { layout: 'fullscreen' }, tags: ['autodocs'] } satisfies Meta<typeof SettlementScene>
export default meta
type Story = StoryObj<typeof meta>
export const FirstContact: Story = {}
