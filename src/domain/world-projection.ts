import type { DemoState } from './game-state'
import type { Vec2 } from './types'
import { getNearbyInteractions } from './game-state'
import { districtMap } from './district-map'

export type WorldPoint = readonly [number, number, number]
export const WORLD_SCALE = 0.022

export function projectDistrictPoint(point: Vec2, height = 0): WorldPoint {
  return [(point.x - districtMap.width / 2) * WORLD_SCALE, height, (point.y - districtMap.height / 2) * WORLD_SCALE]
}

export type WorldSnapshot = {
  readonly player: Readonly<{ id: string; point: WorldPoint; health: number; stamina: number }>
  readonly buildings: ReadonlyArray<Readonly<{ id: string; name: string; kind: string; point: WorldPoint; open: boolean; highlighted: boolean }>>
  readonly actors: ReadonlyArray<Readonly<{ id: string; name: string; role: string; point: WorldPoint; health: number; player: boolean }>>
  readonly interactions: ReadonlyArray<Readonly<ReturnType<typeof getNearbyInteractions>[number]>>
}

export function createWorldSnapshot(state: DemoState): WorldSnapshot {
  const interactions = getNearbyInteractions(state)
  const interactionIds = new Set(interactions.map(item => item.id))
  return {
    player: { id: state.player.id, point: projectDistrictPoint(state.player.position, 0.55), health: state.player.health, stamina: state.player.stamina },
    buildings: state.buildings.map(building => ({ id: building.id, name: building.name, kind: building.kind, point: projectDistrictPoint(building.position), open: building.open, highlighted: interactionIds.has(building.id) })),
    actors: state.characters.filter(actor => actor.active && actor.id !== 'player').map(actor => ({ id: actor.id, name: actor.name, role: actor.role, point: projectDistrictPoint(actor.position, 0.48), health: actor.health, player: false })),
    interactions,
  }
}
