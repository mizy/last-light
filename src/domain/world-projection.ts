import type { GameState } from './game-state'
import type { Vec2 } from './types'
import { getNearbyInteractions } from './game-state'
import { districtMap, logisticsMap } from './district-map'

export type WorldPoint = readonly [number, number, number]
export const WORLD_SCALE = 0.022

export function projectMapPoint(point: Vec2, mode: GameState['mode'], height = 0): WorldPoint {
  const map = mode === 'district' ? districtMap : logisticsMap
  return [(point.x - map.width / 2) * WORLD_SCALE, height, (point.y - map.height / 2) * WORLD_SCALE]
}

export function projectDistrictPoint(point: Vec2, height = 0): WorldPoint {
  return projectMapPoint(point, 'district', height)
}

export type WorldSnapshot = {
  readonly mode: GameState['mode']
  readonly porterHome: boolean
  readonly player: Readonly<{ id: string; point: WorldPoint; health: number; stamina: number }>
  readonly buildings: ReadonlyArray<Readonly<{ id: string; name: string; kind: string; point: WorldPoint; open: boolean; highlighted: boolean; repaired: boolean; looted: boolean }>>
  /** district 投影全部 active 城区角色；logistics 只投影 active 的远征队 party 成员。 */
  readonly actors: ReadonlyArray<Readonly<{ id: string; name: string; role: string; point: WorldPoint; health: number; player: boolean }>>
  readonly interactions: ReadonlyArray<Readonly<ReturnType<typeof getNearbyInteractions>[number]>>
}

export function createWorldSnapshot(state: GameState): WorldSnapshot {
  const interactions = getNearbyInteractions(state)
  const interactionIds = new Set(interactions.map(item => item.id))
  const actors = state.mode === 'logistics' ? state.party : state.characters
  return {
    mode: state.mode,
    porterHome: !!state.flags.porterHome,
    player: { id: state.player.id, point: projectMapPoint(state.player.position, state.mode, 0.09), health: state.player.health, stamina: state.player.stamina },
    buildings: state.buildings.map(building => ({ id: building.id, name: building.name, kind: building.kind, point: projectMapPoint(building.position, state.mode), open: building.open, looted: building.looted, repaired: building.repaired, highlighted: interactionIds.has(building.id) })),
    actors: actors.filter(actor => actor.active && actor.alive && actor.id !== 'player').map(actor => ({ id: actor.id, name: actor.name, role: actor.role, point: projectMapPoint(actor.position, state.mode, 0.09), health: actor.health, player: false })),
    interactions,
  }
}
