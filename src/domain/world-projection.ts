import type { GameState } from './game-state'
import { isSite, type Room } from './district'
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

export function projectRoomPoint(point: Vec2, height = 0): WorldPoint {
  return [(point.x - 200) * WORLD_SCALE, height, (point.y - 180) * WORLD_SCALE]
}

export type WorldSnapshot = {
  readonly mode: GameState['mode']
  readonly room: Room | null
  readonly blackout: boolean
  readonly backupPower: boolean
  readonly cabinet: 'closed' | 'open' | 'empty'
  readonly sealing: boolean
  readonly rescuing: boolean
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
  const { room, taken, searched, night } = state.district
  const actors = state.mode === 'logistics' ? state.party : state.characters.filter(c => {
    if (room) return c.id === 'sela'
    return (state.phase !== 'preparation' && state.phase !== 'disaster') ||
      !['eve','lin_zhixia','xu_xingyao','raider_scout'].includes(c.id)
  })
  const project = (p: Vec2) => room ? projectRoomPoint(p,.09) : projectMapPoint(p,state.mode,.09)
  return {
    mode: state.mode, room, sealing:night === 'seal', rescuing:night === 'returning' || night === 'escort',
    blackout: !!state.district.loss, backupPower:!!state.flags.gridOnline,
    cabinet: isSite(room) && taken.includes(room) ? 'empty' : isSite(room) && searched.includes(room) ? 'open' : 'closed',
    porterHome: !!state.flags.porterHome,
    player: { id: state.player.id, point: project(state.player.position), health: state.player.health, stamina: state.player.stamina },
    buildings: room ? [] : state.buildings.map(building => ({ id: building.id, name: building.name, kind: building.kind, point: projectMapPoint(building.position, state.mode), open: building.open, looted: building.looted, repaired: building.repaired, highlighted: interactionIds.has(building.id) })),
    actors: [...actors,...state.enemies].filter(actor => actor.active && actor.alive && actor.id !== 'player').map(actor => ({ id: actor.id, name: actor.name, role: actor.role, point: project(actor.position), health: actor.health, player: false })),
    interactions,
  }
}
