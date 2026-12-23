import { inYard, posts, station, yardCover } from './courtyard'
import { CREW, crewName } from './shelter'
import { fieldCover } from './field-map'
import { canDepart } from './shelter'
import type { EnemyState, GameState } from './game-state'
import { atWard, vanStatus, facilities, personVisible, patientPlace, patientPoint, patientNames, dutyPosition } from './shelter'
import { isSite, weather, type Room } from './district'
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

function courtyard(s:GameState) {
  const a=s.finale
  const task=a.live?station(s):null
  return {
    open:!!s.flags.settlementEntryOpen, closed:!!s.flags.settlementEntryClosed,
    newNeighbours:!!s.flags.newNeighbours, evacuated:!!s.flags.evacuated,
    dark:a.outageUntil>s.clock.absoluteMinutes, damage:a.damage, gate:a.gate, live:a.live,
    target:task?{...task,point:{...task.point}}:null,
    rescue:a.plan==='raid.move_wounded',
    escort:a.live && a.plan==='raid.move_wounded' && a.stage===1,
    injured:s.flags.eveRefused?'哨兵':'周岚与陈川',
    crew:CREW.map(id=>({id,name:crewName(s,id),point:{...posts[id]},visited:a.reviews.includes(id),
      present:s.characters.some(c=>c.id===id&&c.joined)}))
  }
}
type SnapshotData<T> = { readonly [K in keyof T]: SnapshotData<T[K]> }

function enemyView({id,kind,role,name,health,maxHealth,position,aim,facing,weak,hit}:EnemyState) {
  return {id,kind,role,name,health,maxHealth,weak,hit,position:{...position},
    aim:aim && {...aim},facing:facing && {...facing}}
}

export type WorldSnapshot = SnapshotData<{
  readonly yard:ReturnType<typeof courtyard>|null
  readonly gateways:boolean
  readonly upgrades:GameState['bunkerUpgrades']
  readonly cover:ReturnType<typeof fieldCover>
  readonly night:boolean
  readonly weather:string
  readonly working:boolean
  readonly target:string|null
  readonly destination?:string
  readonly foes:ReturnType<typeof enemyView>[]
  readonly combat:Pick<GameState['field'],'cooldown'|'muzzle'|'flash'|'target'>
  readonly mode: GameState['mode']
  readonly room: Room | null
  readonly blackout: boolean
  readonly backupPower: boolean
  readonly generatorRunning: boolean
  readonly cabinet: 'closed' | 'open' | 'empty'
  readonly van: ReturnType<typeof vanStatus>
  readonly ward: boolean
  readonly clinic: boolean
  readonly waterOn: boolean
  readonly patients: ReadonlyArray<{name:string; injury:number; place:string; point:WorldPoint; treated:boolean}>
  readonly sealing: boolean
  readonly rescuing: boolean
  readonly porterHome: boolean
  readonly player: Readonly<{ id: string; point: WorldPoint; health: number; stamina: number }>
  readonly buildings: ReadonlyArray<Readonly<{ id: string; name: string; kind: string; point: WorldPoint; open: boolean; highlighted: boolean; repaired: boolean; looted: boolean }>>
  /** 按当前楼层、岗位和队伍投影可见角色与敌人。 */
  readonly actors: ReadonlyArray<Readonly<{ id: string; name: string; role: string; point: WorldPoint; health: number; player: boolean }>>
  readonly interactions: ReadonlyArray<Readonly<ReturnType<typeof getNearbyInteractions>[number]>>
}>

export function createWorldSnapshot(state: GameState): WorldSnapshot {
  const interactions = getNearbyInteractions(state)
  const interactionIds = new Set(interactions.map(item => item.id))
  const { room, taken, searched, night } = state.district
  const yard=inYard(state)?courtyard(state):null
  const actors = yard || state.mode !== 'district' ? state.party : state.characters.filter(c => {
    if (!personVisible(state,c.id)) return false
    return (state.phase !== 'preparation' && state.phase !== 'disaster') ||
      !['eve','lin_zhixia','xu_xingyao','raider_scout'].includes(c.id)
  })
  const project = (p: Vec2) => room ? projectRoomPoint(p,.09) : projectMapPoint(p,state.mode,.09)
  const ward=atWard(state)
  const f=facilities(state)
  const {cooldown,muzzle,flash,target}=state.field
  const showPatients=state.mode==='district' && !state.flags.eveRefused && (state.flags.evacuated?room==='passage':state.flags.eveAccepted?ward:!room)
  return {
    yard,gateways:!!canDepart(state),upgrades:{...state.bunkerUpgrades},
    combat:{cooldown,muzzle,flash,target:target && {...target}},
    cover:yard?yardCover.map(b=>({...b})):state.mode==='district'?[]:fieldCover(state.mode,state.worldSeed,state.field.broken),
    weather:weather(state),working:state.district.searchUntil!==null || !!state.field.task,
    night:!!yard?.live || state.clock.minuteOfDay>=1200 || state.clock.minuteOfDay<360,
    target:state.selectedTargetId,destination:state.expedition?.currentNode,foes:state.enemies.map(enemyView),
    van:vanStatus(state),ward,clinic:f.medical,waterOn:f.pump,
    patients:showPatients?state.shelter.patients.map((p,i)=>({name:patientNames[i],injury:p.injury,place:patientPlace(state,i),
      point:project(patientPoint(state,i)),treated:p.treatedAt!==null})):[],
    mode: state.mode, room, sealing:night === 'seal', rescuing:night === 'returning' || night === 'escort',
    blackout: !!state.district.loss, backupPower:f.online, generatorRunning:f.gen,
    cabinet: isSite(room) && taken.includes(room) ? 'empty' : isSite(room) && searched.includes(room) ? 'open' : 'closed',
    porterHome: !!state.flags.porterHome,
    player: { id: state.player.id, point: project(state.player.position), health: state.player.health, stamina: state.player.stamina },
    buildings: room || yard ? [] : state.buildings.map(building => ({ id: building.id, name: building.name, kind: building.kind, point: projectMapPoint(building.position, state.mode), open: building.open, looted: building.looted, repaired: building.repaired, highlighted: interactionIds.has(building.id) })),
    actors: [...actors,...(state.expedition||yard?[]:state.enemies)].filter(actor => actor.active && actor.alive && actor.id !== 'player').map(actor => ({ id: actor.id, name: actor.name, role: actor.role, point: project(ward ? dutyPosition(state,actor.id) : actor.position), health: actor.health, player: false })),
    interactions,
  }
}
