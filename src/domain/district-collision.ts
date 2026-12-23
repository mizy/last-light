import type { GameMode, Vec2 } from './types'

import { districtMap } from './district-map'
import { bridgeBoxes, roomBounds, roomBoxes, snowBlock, type DistrictState } from './district'

import { yardBounds, yardCover, type Finale } from './courtyard'
import { fieldCover } from './field-map'
type CollisionState = {
  finale?:Finale
  phase?:string
  worldSeed?: string
  field?: { broken: string[] }
  mode: GameMode
  district?: DistrictState
  player: { position: Vec2 }
  buildings: ReadonlyArray<{ id: string; kind: string; position: Vec2; repaired?: boolean }>
}

export type CollisionBox = { id: string; x: number; y: number; width: number; height: number }

const buildingSize: Record<string, { width: number; height: number }> = {
  bunker: { width: 92, height: 72 }, cafe: { width: 84, height: 68 }, gas: { width: 100, height: 78 },
  factory: { width: 120, height: 94 }, hospital: { width: 110, height: 82 }, checkpoint: { width: 108, height: 64 }, supermarket: { width: 98, height: 76 },
}

export function getMapBounds(mode: GameMode) {
  return mode === 'district'
    ? { x: districtMap.river.width + 18, y: 70, right: 1600, bottom: 1150 }
    : { x: 45, y: 80, right: 1550, bottom: 980 }
}

export function getBuildingCollisionBoxes(state: CollisionState): CollisionBox[] {
  if (state.finale?.live && state.finale.gate>0) return [...yardCover,{id:'gate',x:741,y:962,width:188,height:8}]
  if (state.finale?.live || state.phase==='summary') return yardCover
  if (state.mode !== 'district') return fieldCover(state.mode,state.worldSeed ?? '',state.field?.broken)
  const room = state.district?.room
  if (room) return room === 'bridge' || room === 'passage' ? bridgeBoxes : roomBoxes
  const boxes = state.buildings.flatMap(building => {
    const { x, y } = building.position
    if (building.kind === 'garage' || building.kind === 'pharmacy') {
      const shop = building.kind === 'pharmacy'
      const walls = [-60, 52].map(dx => ({ id: building.id, x: x + dx, y: y - 46, width: 8, height: 92 }))
      if (shop || !building.repaired) walls.push({ id: building.id, x: x - 52, y: y + (shop ? -46 : 12), width: 104, height: 8 })
      return walls
    }
    const size = buildingSize[building.kind] ?? { width: 86, height: 68 }
    return { id: building.id, x: building.position.x - size.width / 2, y: building.position.y - size.height / 2, ...size }
  })
  if (state.mode === 'district' && state.district?.loss) boxes.push(snowBlock)
  return boxes
}

function circleIntersectsBox(point: Vec2, radius: number, box: CollisionBox) {
  const closestX = Math.max(box.x, Math.min(point.x, box.x + box.width))
  const closestY = Math.max(box.y, Math.min(point.y, box.y + box.height))
  return Math.hypot(point.x - closestX, point.y - closestY) < radius
}

export function resolvePlayerPosition(state: CollisionState, candidate: Vec2, radius = 18): Vec2 {
  const bounds = state.finale?.live || state.phase==='summary' ? yardBounds : state.district?.room ? roomBounds : getMapBounds(state.mode)
  const bounded = { x: Math.max(bounds.x, Math.min(bounds.right, candidate.x)), y: Math.max(bounds.y, Math.min(bounds.bottom, candidate.y)) }
  const boxes = getBuildingCollisionBoxes(state)
  if (!boxes.some(box => circleIntersectsBox(bounded, radius, box))) return bounded
  const previous = state.player.position
  const horizontalSlide = { x: bounded.x, y: previous.y }
  if (!boxes.some(box => circleIntersectsBox(horizontalSlide, radius, box))) return horizontalSlide
  const verticalSlide = { x: previous.x, y: bounded.y }
  if (!boxes.some(box => circleIntersectsBox(verticalSlide, radius, box))) return verticalSlide
  return previous
}
