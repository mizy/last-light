import {
  initialShelter, shelterObjective, shiftEvent, crewEvent, careEvent, deskEvent, settleShift, arriveDecision,
  recover, dutyDay, canDepart, atWard, arrivals, vanStatus, personVisible, crewName, remember, dawnReport,
  addBed, dutyPosition, nextSupplyChange, runShelter, tend, type ShelterState,
} from './shelter'
import { initialDistrict, getCityActions, outdoorDoor, accessSite, isSite, roomName, roomDoor, stair, west, east, post, near,
  STATIONS, discoverRoads, preparationStatus, lossText, searchMinutes, cargoNames, snowBlock,
  type DistrictState, type Room, type Site, type CityAction, type CityInteraction, type Cargo } from './district'
import { getMapBounds, resolvePlayerPosition } from './district-collision'
import { CONTENT_VERSION, SAVE_SCHEMA_VERSION, type ChoiceId, type EventId, type ExpeditionNodeId } from './content-ids'
import type { BunkerUpgradeId, GameMode, GamePhase, PauseReason, Vec2 } from './types'

export const CONTROLLER_KINDS = ['human', 'npc-ai', 'agent', 'script'] as const
export type ControllerKind = typeof CONTROLLER_KINDS[number]
export const RESOURCE_IDS = ['food', 'water', 'fuel', 'power', 'medicine', 'materials', 'ammunition'] as const
export type ResourceId = typeof RESOURCE_IDS[number]
export const ENEMY_KINDS = ['灰壳犬', '辐甲兽', '流寇'] as const
export type EnemyKind = typeof ENEMY_KINDS[number]
export const BUILDING_KINDS = ['tower', 'property', 'water', 'substation', 'bunker', 'garage', 'pharmacy', 'cafe', 'gas', 'factory', 'hospital', 'checkpoint', 'supermarket', 'entrance', 'logistics', 'warehouse', 'workshop', 'raider_camp', 'parking', 'exit'] as const
export type BuildingKind = typeof BUILDING_KINDS[number]
export const LOG_KINDS = ['info', 'warning', 'success', 'danger'] as const
export type LogKind = typeof LOG_KINDS[number]

export type ResourceState = Record<ResourceId, number>
export type ActorState = {
  id: string
  name: string
  role: string
  position: Vec2
  health: number
  maxHealth: number
  stamina: number
  cold: number
  injury: number
  joined: boolean
  recruitable: boolean
  controller: ControllerKind
  alive: boolean
  active: boolean
}
export type SettlementStats = {
  population: number
  capacity: number
  morale: number
  trust: number
  threat: number
  security: number
}
export type CharacterState = ActorState
export type EnemyState = ActorState & {
  kind: EnemyKind
  alert: number
  attackCooldown: number
  speed: number
  damage: number
}
export type BuildingState = {
  id: string
  name: string
  position: Vec2
  kind: BuildingKind
  open: boolean
  looted: boolean
  repaired: boolean
  highlighted?: boolean
}
export type EventChoice = {
  id: ChoiceId
  label: string
  detail: string
  disabled?: boolean
}
export type ActiveEvent = {
  id: EventId
  title: string
  body: string
  speaker?: string
  choices: EventChoice[]
}
export type LogEntry = { id: string; text: string; time: number; kind: LogKind }
export type ExpeditionState = {
  vehicle: boolean
  carried: ResourceState
  loot: ResourceState
  objectiveDone: boolean
  driverRescued: boolean
  currentNode: ExpeditionNodeId
  startedAt: number
}
export type GameState = {
  schemaVersion: number
  contentVersion: string
  worldSeed: string
  phase: GamePhase
  prepDay: number
  shelter: ShelterState
  district: DistrictState
  money: number
  bunkerUpgrades: Record<BunkerUpgradeId, boolean>
  pausedBy: PauseReason
  clock: { absoluteMinutes: number; day: number; minuteOfDay: number; timeScale: number }
  mode: GameMode
  paused: boolean
  player: CharacterState
  party: CharacterState[]
  characters: CharacterState[]
  enemies: EnemyState[]
  buildings: BuildingState[]
  inactiveBuildings: BuildingState[]
  explored: string[]
  reportStart: ResourceState
  resources: ResourceState
  settlement: SettlementStats
  flags: Record<string, boolean>
  objective: string
  currentEvent: ActiveEvent | null
  eventLog: LogEntry[]
  expedition: ExpeditionState | null
  vehicleHealth: number
  vehicleMaxHealth: number
  selectedTargetId: string | null
  lastReportAt: number
  step: number
}

export type CharacterAction =
  | { type: 'move' | 'sprint'; direction: Vec2; durationMs: number; characterId?: string }
  | { type: 'crouch'; enabled: boolean; characterId?: string }
  | { type: 'interact' | 'talk' | 'search' | 'rescue'; targetId: string; characterId?: string }
  | { type: 'attack'; targetId?: string; mode: 'melee' | 'ranged'; characterId?: string }
  | { type: 'wait'; durationMs: number; characterId?: string }

export type CharacterObservation = {
  character: ActorState | undefined
  clock: GameState['clock']
  objective: string
  settlement: GameState['settlement']
  supplies: GameState['resources']
  nearbyInteractions: ReturnType<typeof getNearbyInteractions>
  visibleThreats: EnemyState[]
  validChoices: EventChoice[]
}

const cloneResources = (r: ResourceState): ResourceState => ({ ...r })
const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v))
const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y)
const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y })
const scale = (a: Vec2, amount: number): Vec2 => ({ x: a.x * amount, y: a.y * amount })
const normalize = (a: Vec2): Vec2 => { const d = Math.hypot(a.x, a.y) || 1; return { x: a.x / d, y: a.y / d } }

const districtBuildings: BuildingState[] = [
  { id: 'district.bunker', name: '地堡', kind: 'bunker', position: { x: 835, y: 650 }, open: true, looted: false, repaired: true },
  { id: 'district.garage', name: '地下车库', kind: 'garage', position: { x: 650, y: 590 }, open: true, looted: false, repaired: false },
  { id: 'district.pharmacy', name: '商街药店', kind: 'pharmacy', position: { x: 650, y: 400 }, open: true, looted: false, repaired: false },
  { id: 'district.substation', name: '变电站', kind: 'substation', position: { x: 1180, y: 1000 }, open: true, looted: false, repaired: false },
  { id: 'district.water_station', name: '河岸水站', kind: 'water', position: { x: 220, y: 250 }, open: true, looted: false, repaired: false },
  { id: 'district.property_center', name: '物业中心', kind: 'property', position: { x: 400, y: 400 }, open: true, looted: false, repaired: false },
  { id: 'district.residential_tower_a', name: '住宅楼', kind: 'tower', position: { x: 400, y: 625 }, open: true, looted: false, repaired: false },
  { id: 'district.cafe', name: '咖啡厅', kind: 'cafe', position: { x: 1190, y: 465 }, open: true, looted: false, repaired: false },
  { id: 'district.gas_station', name: '加油站', kind: 'gas', position: { x: 995, y: 650 }, open: true, looted: false, repaired: false },
  { id: 'district.factory', name: '维修厂', kind: 'factory', position: { x: 1420, y: 650 }, open: true, looted: false, repaired: false },
  { id: 'district.hospital', name: '社区医院', kind: 'hospital', position: { x: 1225, y: 270 }, open: true, looted: false, repaired: false },
  { id: 'district.highway_checkpoint', name: '环线检查站', kind: 'checkpoint', position: { x: 1525, y: 110 }, open: true, looted: false, repaired: false },
  { id: 'district.supermarket', name: '社区超市', kind: 'supermarket', position: { x: 1010, y: 460 }, open: true, looted: false, repaired: false },
]
const logisticsBuildings: BuildingState[] = [
  { id: 'region.logistics.entrance', name: '物流区入口', kind: 'entrance', position: { x: 90, y: 420 }, open: true, looted: false, repaired: true },
  { id: 'region.logistics.tollgate', name: '堵塞收费站', kind: 'logistics', position: { x: 170, y: 420 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.warehouse', name: '物流仓库', kind: 'warehouse', position: { x: 500, y: 220 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.workshop', name: '维修车间', kind: 'workshop', position: { x: 500, y: 700 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.raider_camp', name: '流寇营地', kind: 'raider_camp', position: { x: 900, y: 380 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.parking', name: '房车停车场', kind: 'parking', position: { x: 1200, y: 700 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.exit', name: '撤离点', kind: 'exit', position: { x: 1400, y: 180 }, open: true, looted: false, repaired: true },
]

const char = (id: string, name: string, role: string, position: Vec2, options: Partial<CharacterState> = {}): CharacterState => ({
  id, name, role, position, health: options.maxHealth ?? 100, maxHealth: options.maxHealth ?? 100, stamina: 100, cold: 0, injury: 0, joined: false, recruitable: false, controller: 'npc-ai', alive: true, active: true, ...options,
})

const resourceBlank = (): ResourceState => ({ food: 0, water: 0, fuel: 0, power: 0, medicine: 0, materials: 0, ammunition: 0 })

const supplies = { food: 60, water: 40, fuel: 20, power: 30, medicine: 8, materials: 20, ammunition: 18 }
export const initialGameState: GameState = {
  schemaVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION, worldSeed: 'last-light-slice-001',
  shelter: initialShelter, district: initialDistrict, phase: 'preparation', prepDay: -7, money: 40,
  bunkerUpgrades: { medical: false, workshop: false, water: false, gate: false }, pausedBy: null,
  clock: { absoluteMinutes: -7 * 1440 + 600, day: -7, minuteOfDay: 600, timeScale: 4 },
  mode: 'district', paused: false,
  player: char('player', '主角', '地堡继承人', { x: 835, y: 712 }, { controller: 'human', maxHealth: 100 }),
  party: [],
  characters: [
    char('porter', '车库值守员', '受伤的值守员', { x: 673, y: 574 }, { health: 36, injury: 2 }),
    char('sela', '塞拉', '护契侍女', { x: 875, y: 755 }, { joined: true, recruitable: true, controller: 'npc-ai', maxHealth: 110 }),
    char('eve', '伊芙', '旧水站队领队', { x: 1260, y: 330 }, { recruitable: true, maxHealth: 80 }),
    char('lin_zhixia', '林知夏', '外科医生', { x: 1300, y: 325 }, { recruitable: true, maxHealth: 90 }),
    char('xu_xingyao', '许星遥', '机械工程师', { x: 1435, y: 715 }, { recruitable: true, maxHealth: 90 }),
    char('martha_cafe', '玛莎', '咖啡厅老板', { x: 1190, y: 525 }, { recruitable: true, maxHealth: 75 }),
    char('raider_scout', '流寇观察员', '流寇', { x: 1480, y: 165 }, { recruitable: false, maxHealth: 70 }),
  ],
  enemies: [],
  buildings: districtBuildings.map(b => ({ ...b })),
  inactiveBuildings: logisticsBuildings.map(b => ({ ...b })),
  explored: ['district.bunker'],
  reportStart: { ...supplies },
  resources: { ...supplies },
  settlement: { population: 2, capacity: 4, morale: 60, trust: 50, threat: 0, security: 50 },
  flags: { signal: false, eveContact: false, eveAccepted: false, eveAided: false, eveOutside: false, eveRefused: false, vehicleRepaired: false, vehicleUnavailable: false, linFound: false, xuFound: false, driverRescued: false, raidDone: false, completed: false, warehouseLooted: false, workshopCleared: false, raiderCampResolved: false, shelterSettled: false, returnPending: false, act2ChoiceMade: false, prepBunkerInspected: false, prepGeneratorRepaired: false, prepWaterRepaired: false, prepStorageExpanded: false, prepRouteChecked: false, prepMedicineReady: false, prepFoodReady: false, prepSignalIgnored: false, prepGateReinforced: false, prepContactEscorted: false },
  objective: '前往地堡确认灾难预警',
  currentEvent: null,
  eventLog: [{ id: 'start', text: '塞拉把维修记录摊在门前。西边的车库传来求救声。', time: -7 * 1440 + 600, kind: 'info' }],
  expedition: null,
  vehicleHealth: 45,
  vehicleMaxHealth: 100,
  selectedTargetId: null,
  lastReportAt: -7 * 1440 + 360,
  step: 0,
}

const log = (state: GameState, text: string, kind: LogEntry['kind'] = 'info'): GameState => ({ ...state, eventLog: [{ id: `${state.step}-${state.eventLog.length}`, text, time: state.clock.absoluteMinutes, kind }, ...state.eventLog].slice(0, 80) })
const withClock = (state: GameState, absoluteMinutes: number): GameState => ({ ...state, clock: { ...state.clock, absoluteMinutes, day: Math.floor(absoluteMinutes / 1440), minuteOfDay: absoluteMinutes - Math.floor(absoluteMinutes / 1440) * 1440 } })
const updateCharacter = (state: GameState, id: string, update: Partial<CharacterState>): GameState => {
  const characters = state.characters.map(c => c.id === id ? { ...c, ...update } : c)
  const player = id === 'player' ? { ...state.player, ...update } : state.player
  const party = state.party.map(c => c.id === id ? { ...c, ...update } : c)
  return { ...state, characters, player, party }
}
const updateActorController = (state: GameState, id: string, controller: ControllerKind): GameState => {
  if (id === 'player') return { ...state, player: { ...state.player, controller } }
  if (state.enemies.some(enemy => enemy.id === id)) return { ...state, enemies: state.enemies.map(enemy => enemy.id === id ? { ...enemy, controller } : enemy) }
  return updateCharacter(state, id, { controller })
}
const updateBuilding = (state: GameState, id: string, update: Partial<BuildingState>): GameState => ({ ...state, buildings: state.buildings.map(b => b.id === id ? { ...b, ...update } : b) })
const getCharacter = (state: GameState, id: string) => id === 'player' ? state.player : state.characters.find(c => c.id === id)
const getBuilding = (state: GameState, id: string) => state.buildings.find(b => b.id === id)

function makeChoiceEvent(id: EventId, title: string, body: string, choices: EventChoice[], speaker?: string): ActiveEvent { return { id, title, body, ...(speaker ? { speaker } : {}), choices } }

function buildingNear(state: GameState, kind: BuildingState['kind'], radius = 82) { const b = state.buildings.find(x => x.kind === kind); return !!b && distance(state.player.position, b.position) < radius ? b : undefined }

function nearbyBuildings(state: GameState) {
  if (state.district.room) return []
  const p = state.player.position
  return state.buildings.filter(b => {
    if (!b.open) return false
    if (state.mode === 'logistics' && (state.enemies.length || state.expedition?.currentNode !== b.id)) return false
    if (b.kind === 'pharmacy') return Math.abs(p.x - b.position.x) <= 34 && p.y >= b.position.y - 20 && p.y <= b.position.y + 55
    if (b.kind === 'garage') return Math.abs(p.x - b.position.x) <= 40 && Math.abs(p.y - b.position.y) < 84
    return distance(p, b.position) < 82
  })
}

export function isAtHome(state: GameState) {
  return state.mode === 'district' && (state.district.room ? state.district.room === 'bunker' : !!buildingNear(state, 'bunker'))
}

export function getLocation(state: GameState) {
  if (atWard(state)) return '地堡 · 医疗与值班室'
  if (state.district.room) return roomName(state.district.room)
  if (state.mode === 'district' && near(state.player.position, post,42)) return '商街值守点'
  return nearbyBuildings(state)[0]?.name ?? (state.mode === 'district' ? '住宅街区' : '东部物流区')
}

export type Interaction = CityInteraction | { id: string; label: string; detail: string; type: 'building' | 'character' | 'enemy' }
export function getNearbyInteractions(state: GameState): Interaction[] {
  const city = getCityActions(state)
  if (atWard(state) && state.district.searchUntil===null) {
    const onDuty:Interaction[]=state.characters.filter(c=>c.active && c.alive && personVisible(state,c.id) &&
      near(state.player.position,dutyPosition(state,c.id),48)).map(c=>({type:'character',id:c.id,label:`与 ${c.name} 交谈`,detail:c.role}))
    return [...city,...onDuty]
  }
  if (state.district.room || state.phase === 'disaster' || city.some(a => a.id === 'watch') ||
      (state.mode === 'district' && state.enemies.length)) return city
  const result: Interaction[] = []
  for (const b of nearbyBuildings(state)) {
    if (['tower','property','water','substation'].includes(b.kind)) continue
    if (state.phase === 'preparation' && ['checkpoint','hospital','factory','cafe','supermarket'].includes(b.kind)) continue
    if (b.looted || (b.kind === 'garage' && b.repaired)) continue
    const label = b.kind === 'garage' ? '升起车库卷门' : b.kind === 'pharmacy' ? '取出止血包' : `进入 ${b.name}`
    const detail = b.kind==='bunker' && state.phase==='shelter' ? shelterObjective(state) : b.kind === 'garage' ? '10 分钟' : b.kind === 'pharmacy' ? '药品 +2 · 15 分钟' : b.name
    result.push({ id: b.id, label, detail, type: 'building' })
  }
  result.push(...city)
  const actors = state.mode === 'logistics' ? state.party : state.characters
  for (const c of actors) {
    if (!personVisible(state,c.id)) continue
    if (state.phase === 'preparation' && ['eve','lin_zhixia','xu_xingyao','raider_scout'].includes(c.id)) continue
    if (!c.active || !c.alive || c.id === 'player' || distance(state.player.position, c.position) >= 60) continue
    if (c.id === 'porter') {
      if (state.flags.porterSaved || !getBuilding(state, 'district.garage')?.repaired || state.player.position.y > 603) continue
      const ready = getBuilding(state, 'district.pharmacy')?.looted && state.resources.medicine >= 1
      result.unshift({ id: c.id, label: ready ? '救助值守员' : '查看伤势', detail: ready ? '药品 −1 · 20 分钟' : '需要止血包', type: 'character' })
    } else result.push({ id: c.id, label: `与 ${c.name} 交谈`, detail: c.role, type: 'character' })
  }
  state.enemies.filter(e => distance(state.player.position, e.position) < 95).forEach(e => result.unshift({ id: e.id, label: `锁定 ${e.name}`, detail: e.alert > 50 ? '已警戒' : '未完全警戒', type: 'enemy' }))
  return result
}

export function getReachableInteractions(state: GameState) { return getNearbyInteractions(state) }
export function getValidChoices(state: GameState) { return state.currentEvent?.choices.filter(choice => !choice.disabled) ?? [] }
export function getVisibleThreats(state: GameState) { return state.enemies.filter(enemy => distance(state.player.position, enemy.position) < 230) }
export function getKnownExits(state: GameState) { return state.buildings.filter(building => building.kind === 'checkpoint' || building.kind === 'exit') }
export function observeCharacter(state: GameState, characterId = 'player'): CharacterObservation {
  const character = characterId === 'player' ? state.player : [...state.characters, ...state.enemies].find(actor => actor.id === characterId)
  return { character, clock: state.clock, objective: state.objective, settlement: state.settlement, supplies: state.resources, nearbyInteractions: getNearbyInteractions(state), visibleThreats: getVisibleThreats(state), validChoices: getValidChoices(state) }
}

function startEveEvent(state: GameState): GameState {
  return { ...state, currentEvent: makeChoiceEvent('eve.contact', '白布来客', `伊芙扶着周岚和陈川停在门外。“让他们在暖气旁过一晚就好。” 伤势 ${state.shelter.patients.map(p=>p.injury).join(' / ')} · 床位 ${state.settlement.population}/${state.settlement.capacity}。`, [
    { id: 'eve.accept', label: '接纳她们进入地堡', detail: `食物 −6，净水 −3，人口 +3，士气 +${state.flags.prepFoodReady?6:4}，陈川缺床` + (state.resources.food<6 || state.resources.water<3 ? ' · 不足则用尽现有配给，额外士气 −6' : '') },
    { id: 'eve.limited_aid', label: '只提供有限援助', detail: '食物 −3，药品 −1，信任 +5，车库暖棚', disabled: state.resources.food<3 || state.resources.medicine<1 },
    { id: 'eve.outside_shelter', label: '让她们留在外围', detail: '资源不变，信任 -2，伤员状态恶化' },
    { id: 'eve.refuse', label: '拒绝，让她们离开', detail: '士气 -3，信任 -5，可自行调查河岸水站' },
  ], '伊芙') }
}

function startExpeditionEvent(state: GameState): GameState {
  const van=vanStatus(state)
  const prep=van.ready?'可乘车 · 载重 32':'仅徒步 · 载重 18'
  const summary=`主角与${crewName(state,state.shelter.companion)} · 寒冷 ${Math.round(state.player.cold)}　房车${van.reason} · 耐久 ${state.vehicleHealth}/${state.vehicleMaxHealth} · 燃料 ${state.resources.fuel.toFixed(1)}。${prep}。沿东路到物流区撤离点返回。`
  return { ...state, currentEvent: makeChoiceEvent('expedition.prepare', '准备远征', summary, [
    { id: 'expedition.prepare.logistics', label: van.ready ? '驾驶房车出发' : '徒步出发', detail: van.ready ? '燃料 −3 · 15 分钟，携带量更高' : '无需燃料 · 60 分钟，低温风险较高' },
    { id: 'expedition.prepare.radio', label: '确认徒步路线', detail: '徒步出发 · 60 分钟 · 载重 18，不消耗交通燃料' },
    { id: 'expedition.prepare.rest', label: '在岗亭休息', detail: '经过 6 小时，恢复伤势' },
    { id: 'shift.cancel', label: '返回街区', detail: '继续准备' },
  ], '塞拉') }
}

function startRaidEvent(state: GameState): GameState {
  return { ...state, currentEvent: makeChoiceEvent('raid.small', '地堡袭扰', '外面有人在试门。他们知道这里还有电。你需要在实时世界里决定先保护什么。', [
    { id: 'raid.defend', label: '迎战', detail: '弹药 -4，设施安全，可能轻伤' },
    { id: 'raid.negotiate', label: '谈判', detail: '食物 -4 或燃料 -2，敌意下降' },
    { id: 'raid.hide', label: '隐藏灯光', detail: '一个设施停摆 24 个游戏小时' },
    { id: 'raid.move_wounded', label: '转移伤员', detail: '燃料 -3，入口受损' },
  ], '塞拉') }
}

function startPreparationEvent(state: GameState): GameState {
  const day = state.clock.day
  const events: Record<number, ActiveEvent> = {
    [-7]: makeChoiceEvent('prep.day7', '确认预警', '新闻里的高能异常只剩七天。你需要先确认地堡能否撑过第一晚。', [
      { id: 'prep7.inspect_bunker', label: '查看地堡维修记录', detail: '确认发电机和净水站只能优先修复一项' },
      { id: 'prep7.investigate_lab', label: '调查高能实验设施', detail: '获得实验区传闻，保留后续线索' },
      { id: 'prep7.visit_cafe', label: '访问咖啡厅', detail: '提前听见城区里的求救传闻' },
    ]),
    [-6]: makeChoiceEvent('prep.day6', '地堡优先级', '维修记录确认有一处关键设施能在灾难前恢复。仓库扩建会提高资源容量。', [
      { id: 'prep6.repair_generator', label: '修复发电机', detail: '建材 -8，每日额外提供电力', disabled: state.resources.materials < 8 },
      { id: 'prep6.repair_water', label: '修复净水站', detail: '建材 -8，每日额外生产净水', disabled: state.resources.materials < 8 },
      { id: 'prep6.expand_storage', label: '扩建仓库', detail: '建材 -8，密封仓可防止停电损失食物', disabled: state.resources.materials < 8 },
    ]),
    [-5]: makeChoiceEvent('prep.day5', '采购压力', '还有四十点现金。每一项采购都会挤压其他准备。', [
      { id: 'prep5.work', label: '外出工作', detail: '金钱 +30' },
      { id: 'prep5.buy_food', label: '采购食物', detail: '金钱 -20，食物 +12', disabled: state.money < 20 },
      { id: 'prep5.buy_medicine', label: '采购药品', detail: '金钱 -20，药品 +4', disabled: state.money < 20 },
      { id: 'prep5.buy_fuel', label: '采购燃料', detail: '金钱 -20，燃料 +8', disabled: state.money < 20 },
      { id: 'prep5.borrow', label: '借贷', detail: '金钱 +50，后续留下债务标记' },
    ]),
    [-4]: makeChoiceEvent('prep.day4', '塞拉的安排', '塞拉把路线图铺在工作台上。她只能先做一件准备工作。', [
      { id: 'prep4.organize_shelter', label: '整理地堡', detail: '士气 +3，降低早期风险' },
      { id: 'prep4.check_route', label: '调查撤离路线', detail: '提前取得绞盘钥匙，夜间起闸只需两分钟' },
      { id: 'prep4.contact_old_relations', label: '联系旧关系', detail: '约定备用频率，塞拉能更快找到你' },
    ], '塞拉'),
    [-3]: makeChoiceEvent('prep.day3', '伊芙线索', '旧水站队的通信被截获。你要为可能到来的伤员留出资源。', [
      { id: 'prep3.prepare_medicine', label: '准备药品', detail: '药品 -2，降低伤员风险', disabled: state.resources.medicine < 2 },
      { id: 'prep3.prepare_food', label: '准备食物', detail: '食物 -6，接纳后的士气更高', disabled: state.resources.food < 6 },
      { id: 'prep3.ignore_signal', label: '忽略线索', detail: '保留资源，伊芙状态会恶化' },
    ], '无线电'),
    [-2]: makeChoiceEvent('prep.day2', '房车选择', '车库里有一辆还能修复的房车。维修会消耗建材，拆解则能立即回收材料。', [
      { id: 'prep2.repair_vehicle', label: '修复房车', detail: '建材 -8，灾后可驾驶远征', disabled: state.resources.materials < 8 },
      { id: 'prep2.dismantle_vehicle', label: '拆解房车', detail: '建材 +4，失去远征车辆' },
      { id: 'prep2.defer_vehicle', label: '暂不处理', detail: '灾后需要额外一次修复行动' },
    ]),
    [-1]: makeChoiceEvent('prep.day1', '秩序崩坏', '城区的秩序开始失效。你只能在黑暗降临前完成一项紧急行动。', [
      { id: 'prep1.save_medicine', label: '抢救药品', detail: '药品 +4，备好夜间急救包' },
      { id: 'prep1.get_fuel', label: '获取燃料', detail: '燃料 +8，弹药 -2', disabled: state.resources.ammunition < 2 },
      { id: 'prep1.reinforce_gate', label: '加固入口', detail: '建材 -6，第一次袭扰损失降低', disabled: state.resources.materials < 6 },
      { id: 'prep1.escort_contact', label: '护送旧关系', detail: '信任 +6，消耗三小时' },
    ]),
  }
  const event = events[day]
  const done = state.flags[`prepared${day}`]
  const options: EventChoice[] = [
    { id: 'prep.explore', label: '继续探索', detail: '留在今天，自由行动' },
    { id: 'prep.rest', label: day === -1 ? '接下商街夜班' : '休息至次日 06:00', detail: day === -1 ? '到药店南侧斑马线等到午夜' : done ? '结算休息期间的收支' : '放弃今天尚未完成的安排' },
  ]
  if (done) return { ...state, currentEvent: makeChoiceEvent('prep.evening', '地堡值班室', '今天的安排已完成。可以出门，也可以留下休息。', options) }
  return { ...state, currentEvent: { ...event, choices: [
    ...event.choices.map(choice => ({ ...choice, detail: `${choice.detail} · ${preparationCost(choice.id)} 分钟` })), ...options,
  ] } }
}

function startShelterEvent(state: GameState): GameState {
  return { ...state, currentEvent: makeChoiceEvent('shelter.day1', '灾后第一天', '地堡封闭后，第一份日报落在桌面上。先决定要把有限的电力用在哪里。', [
    { id: 'shelter1.repair_power', label: '修复基础电力', detail: '电力 +2，威胁 +1' },
    { id: 'shelter1.check_radio', label: '调查无线电', detail: '确认伊芙的求救信号' },
    { id: 'shelter1.organize_supplies', label: '整理仓库', detail: '士气 +2，补给清点完成' },
  ]) }
}

function nextPatient(s:GameState) {
  return s.flags.eveAccepted ? s.shelter.patients.findIndex(p=>p.injury>0 && p.treatedAt!==dutyDay(s)) : -1
}
function startReturnEvent(state: GameState): GameState {
  return { ...state, currentEvent: makeChoiceEvent('return.settlement', '远征返回结算', '带回来的物资已经放到地堡门口。你要先照顾伤员，还是先把这次路线记录整理出来？', [
    { id: 'return1.treat_wounded', label: '治疗伤员', detail: '药品 −1，为堡内一名伤员换药', disabled: state.resources.medicine < 1 || nextPatient(state)<0 },
    { id: 'return1.store_resources', label: '清点并入库', detail: '士气 +1，补给进入地堡' },
    { id: 'return1.review_logs', label: '复盘远征日志', detail: '解锁高能实验区线索' },
  ]) }
}

function startUpgradeEvent(state: GameState): GameState {
  const options: EventChoice[] = [
    { id: 'upgrade.medical', label: '启用医疗室', detail: '建材 -10，电力 -2，夜间治疗伤员', disabled: state.resources.materials < 10 || state.resources.power < 2 },
    { id: 'upgrade.workshop', label: '启用制造间', detail: '建材 -10，电力 -2，后续修理更容易', disabled: state.resources.materials < 10 || state.resources.power < 2 },
    { id: 'upgrade.water', label: '升级净水站', detail: '建材 -8，电力 -1，每日净水产出提高', disabled: state.resources.materials < 8 || state.resources.power < 1 },
    { id: 'upgrade.gate', label: '升级防爆门', detail: '建材 -10，袭扰损失降低', disabled: state.resources.materials < 10 },
  ]
  const choices = options.filter(choice => !choice.disabled && !state.bunkerUpgrades[choice.id.slice(8) as BunkerUpgradeId])
  if (choices.length === 0) return log({ ...state, phase: 'raid', objective: '回到地堡入口处理即将到来的袭扰' }, '建材或电力不足，无法完成升级，直接准备应对袭扰。', 'warning')
  return { ...state, currentEvent: makeChoiceEvent('bunker.upgrade', '地堡升级', '物流区带回的材料只够完成一项基础升级。选择会改变下一次袭扰的风险。', choices) }
}

function startAct2Event(state: GameState): GameState {
  return { ...state, currentEvent: makeChoiceEvent('act2.hook', '高能实验区的信号', '远处的灯在雪线后重新亮起。你可以把地堡关成一个安全的壳，也可以向新的幸存者开放入口。', [
    { id: 'hook.close_bunker', label: '关闭地堡', detail: '安全 +1，保持封闭' },
    { id: 'hook.open_settlement', label: '开放聚落', detail: '人口容量 +2，威胁 +1，迎来更多线索' },
    { id: 'hook.record_signal', label: '记录信号后观望', detail: '获得高能实验区线索，暂不改变入口' },
  ]) }
}

function startSummaryEvent(state: GameState): GameState {
  return { ...state, currentEvent: makeChoiceEvent('slice.summary', '首个切片完成', '你已经看到一次准备、远征、结算、升级和袭扰的完整后果。第二幕从这条高能信号继续。', [
    { id: 'summary.continue', label: '继续保留当前世界', detail: '停在第二幕开端，后续内容仍可接入' },
    { id: 'summary.restart', label: '重新开始', detail: '回到第 -7 天，保留本地设置' },
    { id: 'summary.exit', label: '返回标题', detail: '先保存当前世界' },
  ]) }
}

function preparationCost(choice: ChoiceId) {
  if (choice === 'prep1.escort_contact' || choice === 'prep5.work') return 180
  return choice.startsWith('prep6.') || choice === 'prep2.repair_vehicle' ? 90 : 30
}

function preparationObjective(state: GameState) {
  if (state.clock.day === -1 && (state.flags['prepared-1'] || state.flags.nightWatch)) return '去商街药店南侧斑马线，值守至午夜'
  if (!state.flags[`prepared${state.clock.day}`]) return '前往地堡确认今天的安排'
  if (!getBuilding(state, 'district.garage')?.repaired) return '从地堡向西，沿坡道向北开启车库'
  if (!getBuilding(state, 'district.pharmacy')?.looted) return '穿过车库，去北面的商街药店取药'
  if (!state.flags.porterSaved) return '在车库内救助值守员'
  if (!state.flags.porterHome) return '向南走出坡道，往东返回地堡'
  return '救助完成 · 自由探索或回地堡休息'
}

function finishStreetAction(state: GameState, minutes: number, message: string) {
  const objective = state.phase === 'preparation' ? preparationObjective(state) : state.objective
  return advanceTime(log({ ...state, objective }, message, 'success'), minutes)
}

function changeRoom(s: GameState, room: Room | null, position: Vec2): GameState {
  const place = s.buildings.find(b => b.kind === room)
  const explored = place && !s.explored.includes(place.id) ? [...s.explored, place.id] : s.explored
  const next = { ...s, explored, district: { ...s.district, room, searchUntil: null },
    player: { ...s.player, position: { ...position } } }
  if(s.shelter.order!=='follow') return next
  return updateCharacter(next, s.shelter.companion, { position: { x: position.x + 22, y: position.y + 13 } })
}

export function startDisaster(s: GameState): GameState {
  if (s.district.loss || s.clock.day < 0 || !['preparation','disaster'].includes(s.phase)) return s
  const ready = preparationStatus(s)
  const r = s.resources
  const loss = {
    food: Math.min(Math.floor(r.food), ready.stores ? 0 : ready.broadcast ? 2 : 5),
    water: Math.min(Math.floor(r.water), ready.water ? 0 : 4),
    power: Math.min(Math.floor(r.power), ready.power ? 2 : 12),
    injury: ready.aid ? 0 : ready.route ? 1 : 2,
  }
  const { room } = s.district
  const site = room === 'bridge' ? 'tower' : room === 'passage' ? 'garage' : room
  let position = site ? outdoorDoor(s.buildings.find(b => b.kind === site)!) : s.player.position
  if (position.x > snowBlock.x-18 && position.x < snowBlock.x+snowBlock.width+18 &&
      position.y > snowBlock.y-18 && position.y < snowBlock.y+snowBlock.height+18) position = { ...position, y: 475 }
  const next: GameState = {
    ...s, phase: 'disaster', prepDay: 0, objective: '去药店南侧的斑马线发信号 · 绕开东侧雪障',
    player: { ...s.player, position, injury: clamp(s.player.injury + loss.injury, 0, 3), health: Math.max(1,s.player.health - loss.injury*12) },
    resources: { ...r, food:r.food-loss.food, water:r.water-loss.water, power:r.power-loss.power },
    flags: { ...s.flags, prepComplete: true, disasterStarted: true, gridOnline: ready.power, reserveWater: ready.water },
    district: { ...s.district, room:null, searchUntil:null, night:'outside', loss },
    party: [], characters:s.characters.map(c => c.id === 'sela' ? { ...c, position:{x:835,y:650}, active:false } : c),
    currentEvent: makeChoiceEvent('disaster.day0','00:00 · 全城失电',
      '新闻断了。两道白光之后，地面开始震动，积雪封住商街东口。塞拉随工作人员先入堡。清点名单时，她发现你还在外面。', [
        { id:'disaster.enter_shelter', label:'回应塞拉，寻找维护通道', detail:'到商街药店南侧发信号，再跟她撤离' },
      ],'应急广播'),
  }
  return log(next, lossText(next), 'danger')
}

function completeSearch(s: GameState, site: Site): GameState {
  const flags = { ...s.flags }
  if (site === 'property' || site === 'tower') flags.districtDirectory = true
  if (site === 'cafe' || site === 'water') flags.signal = true
  if (site === 'substation') flags.gridOnline = true
  if (site === 'water') flags.reserveWater = true
  if (site === 'hospital') flags.clinicReady = true
  if (site === 'garage') flags.vehicleInspected = true
  const next = { ...s, flags, district: { ...s.district, searchUntil:null, searched:[...s.district.searched,site] } }
  return log(next, STATIONS[site].outcome, 'success')
}

function retreatDistrict(s: GameState) {
  const next = changeRoom({ ...s, enemies: [], selectedTargetId:null, paused:false, pausedBy:null,
    player:{ ...s.player, alive:true, health:Math.max(20,s.player.health) },
    district:{ ...s.district, bag:{...initialDistrict.bag} } }, null, { x:835,y:712 })
  return advanceTime(log(next, '撤回地堡，丢下了随身背包。','warning'),60)
}

// The caller resolves an id against the current position, floor and story phase first.
function cityAction(s: GameState, id: CityAction): GameState {
  const d = s.district
  const room = d.room
  switch (id) {
    case 'enter': {
      const entry = accessSite(s)
      if (!entry || !isSite(entry.kind)) return s
      const next=changeRoom(s, entry.kind, roomDoor)
      return log(next, `${getLocation(next)} · 从南门进入`)
    }
    case 'leave': {
      const entry = s.buildings.find(b => b.kind === room)!
      return log(changeRoom(s, null, outdoorDoor(entry)), `走出${entry.name}，回到街道。`)
    }
    case 'climb': {
      const floor = room === 'tower' || room === 'property' ? 'bridge' : 'passage'
      const at = room === 'tower' || room === 'garage' ? west : east
      return advanceTime(log(changeRoom(s, floor, at), roomName(floor)), 3)
    }
    case 'downWest':
    case 'downEast': {
      const destination = room === 'bridge' ? (id === 'downWest' ? 'tower' : 'property') : (id === 'downWest' ? 'garage' : 'bunker')
      return advanceTime(log(changeRoom(s,destination,stair), `抵达${roomName(destination)}。`),3)
    }
    case 'search':
      if (!isSite(room)) return s
      return log({ ...s, district: { ...d, searchUntil:s.clock.absoluteMinutes+searchMinutes(s, room) } }, '调查中 · 移动或再次互动可取消')
    case 'cancel':
      return log({ ...s, district: { ...d, searchUntil:null } }, '已停止搜索，未消耗物资。')
    case 'take': {
      if (!isSite(room)) return s
      const { item, count } = STATIONS[room]
      const bag = { ...d.bag, [item]:d.bag[item]+count }
      return log({ ...s, district:{ ...d, bag, taken:[...d.taken,room] } }, `背包 · ${cargoNames[item]} +${count}，回地堡可入库。`,'success')
    }
    case 'watch':
      return advanceTime(s, -s.clock.absoluteMinutes)
    case 'signal': {
      const next = updateBuilding(s, 'district.garage', { repaired:true })
      return log({ ...next, objective:'留在药店南侧斑马线，等候塞拉沿维护通道折返', district: { ...d, night:'returning', calledAt:s.clock.absoluteMinutes } },
        '塞拉：收到！我从地堡的备用通道回来。留在路灯旁。')
    }
    case 'descend':
      return log(changeRoom({ ...s, objective:'沿维护通道向东走，拉起闸门', district:{ ...d, night:'passage' } }, 'passage', west),
        '塞拉挡住身后的风雪。沿琥珀色灯带走。')
    case 'cross': {
      const quick = preparationStatus(s).route
      return advanceTime(log(changeRoom({ ...s, objective:'向北走到封门控制台', district:{ ...d, night:'seal' } }, 'bunker', roomDoor),
        quick ? '预备的钥匙打开了闸门。' : '应急锁卡住了。你和塞拉轮换摇动绞盘。'), quick ? 2 : 25)
    }
    case 'seal': {
      const sealed: GameState = { ...s, phase:'shelter', objective:'前往地堡完成灾后结算',
        district:{ ...d, night:'sealed' }, flags:{ ...s.flags, gateSealed:true },
        settlement:{ ...s.settlement, security:clamp(s.settlement.security + (s.flags.prepGateReinforced ? 3 : -3)) } }
      const home = changeRoom(remember(sealed,'sela','从维护通道折返，与你一起封住内门。'), null, {x:835,y:712})
      const dawn = Math.max(1440 + 360, (s.clock.day + Number(s.clock.minuteOfDay >= 360))*1440 + 360)
      return log(advanceTime(home, dawn - s.clock.absoluteMinutes), `塞拉扶你进堡，内门已封。${lossText(home)}`, 'success')
    }
    case 'desk': return {...s,currentEvent:deskEvent(s)}
    case 'care': return {...s,currentEvent:careEvent(s)}
    case 'camp': return advanceTime(log(addBed(s),'门厅增设临时床，陈川有地方休息了。'),15)
    case 'retreat': return retreatDistrict(s)
  }
}

export type CargoCommand = 'store' | 'pack' | 'use'
export function manageCargo(s: GameState, command: CargoCommand, item: Cargo) {
  if (s.mode !== 'district' || s.paused || s.currentEvent || s.enemies.length || s.district.searchUntil !== null) return s
  const bag = { ...s.district.bag }, resources = { ...s.resources }, player = { ...s.player }
  if (command === 'use') {
    if (bag[item] < 1 || item === 'materials') return s
    if (item === 'medicine') {
      if (!player.injury && player.health >= player.maxHealth) return s
      player.injury = Math.max(0,player.injury-1)
      player.health = Math.min(player.maxHealth, player.health+25)
    } else {
      const need=item==='food' ? s.shelter.needs.hunger : s.shelter.needs.thirst
      if (player.stamina >= 100 && need<=0) return s
      player.stamina = clamp(player.stamina+(item === 'water' ? 20 : 35))
    }
    bag[item]--
  } else {
    if (!isAtHome(s) || s.phase === 'disaster') return s
    if (command === 'store') {
      if (!bag[item]) return s
      resources[item] += bag[item]
      bag[item] = 0
    } else {
      if (resources[item] < 1) return s
      resources[item]--
      bag[item]++
    }
  }
  const district = { ...s.district, bag, medicineUsed:s.district.medicineUsed+Number(command === 'use' && item === 'medicine') }
  const needs={...s.shelter.needs}
  if (command==='use' && item==='food') needs.hunger=clamp(needs.hunger-45)
  if (command==='use' && item==='water') needs.thirst=clamp(needs.thirst-50)
  return log({ ...s, player, resources, district, shelter:{...s.shelter,needs} }, `${{store:'入库',pack:'装包',use:'使用'}[command]} · ${cargoNames[item]}`)
}

function tickDistrict(s: GameState) {
  const d = s.district
  if (d.searchUntil !== null && s.clock.absoluteMinutes >= d.searchUntil && isSite(d.room)) return completeSearch(s, d.room)
  if (d.night !== 'returning' || d.calledAt === null) return s
  const ready = preparationStatus(s)
  const elapsed = s.clock.absoluteMinutes - d.calledAt
  const progress = Math.min(1, elapsed / (ready.broadcast ? 9 : 16))
  const next = updateCharacter(s, 'sela', {
    active:progress >= .25, position:{ x:650-32*Math.max(0,(progress-.8)/.2), y:640-135*Math.max(0,(progress-.25)/.75) },
  })
  if (progress < 1 || !near(s.player.position, post, 55)) return next
  return log({ ...next, district:{ ...d, night:'escort' }, objective:'跟塞拉向南穿过车库坡道，进入 B1' },
    '塞拉：找到你了。东口已封，跟我从车库回去。','success')
}

function completePreparationEvent(state: GameState, choiceId: ChoiceId): GameState {
  if (choiceId === 'prep.explore') return state
  if (choiceId === 'prep.rest' && state.clock.day === -1) return { ...state, objective:'前往商街药店南侧斑马线，值守至午夜', flags:{ ...state.flags, nightWatch:true } }
  if (choiceId === 'prep.rest') return advanceTime(state, 1440 - state.clock.minuteOfDay + 360)
  const key = `prepared${state.clock.day}`
  if (state.flags[key]) return state
  let next = { ...state, flags: { ...state.flags, [key]: true } }
  if (choiceId === 'prep7.inspect_bunker') next.flags = { ...next.flags, prepBunkerInspected: true }
  if (choiceId === 'prep7.investigate_lab') next.flags = { ...next.flags, labRumor: true }
  if (choiceId === 'prep7.visit_cafe') next.flags = { ...next.flags, signal: true }
  if (choiceId === 'prep6.repair_generator') { next.resources = { ...next.resources, materials: next.resources.materials - 8 }; next.flags = { ...next.flags, prepGeneratorRepaired: true } }
  if (choiceId === 'prep6.repair_water') { next.resources = { ...next.resources, materials: next.resources.materials - 8 }; next.flags = { ...next.flags, prepWaterRepaired: true } }
  if (choiceId === 'prep6.expand_storage') { next.resources = { ...next.resources, materials: next.resources.materials - 8 }; next.flags = { ...next.flags, prepStorageExpanded: true } }
  if (choiceId === 'prep5.work') next.money += 30
  if (choiceId === 'prep5.buy_food') { next.money -= 20; next.resources = { ...next.resources, food: next.resources.food + 12 } }
  if (choiceId === 'prep5.buy_medicine') { next.money -= 20; next.resources = { ...next.resources, medicine: next.resources.medicine + 4 } }
  if (choiceId === 'prep5.buy_fuel') { next.money -= 20; next.resources = { ...next.resources, fuel: next.resources.fuel + 8 } }
  if (choiceId === 'prep5.borrow') { next.money += 50; next.flags = { ...next.flags, debt: true } }
  if (choiceId === 'prep4.organize_shelter') {
    next.flags = { ...next.flags, shelterOrganized:true }
    next.settlement = { ...next.settlement, morale: clamp(next.settlement.morale + 3) }
  }
  if (choiceId === 'prep4.check_route') next.flags = { ...next.flags, prepRouteChecked: true }
  if (choiceId === 'prep4.contact_old_relations') next.flags = { ...next.flags, contactTrustReduced: true }
  if (choiceId === 'prep3.prepare_medicine') { next.resources = { ...next.resources, medicine: next.resources.medicine - 2 }; next.flags = { ...next.flags, prepMedicineReady: true } }
  if (choiceId === 'prep3.prepare_food') { next.resources = { ...next.resources, food: next.resources.food - 6 }; next.flags = { ...next.flags, prepFoodReady: true } }
  if (choiceId === 'prep3.ignore_signal') next.flags = { ...next.flags, prepSignalIgnored: true }
  if (choiceId === 'prep2.repair_vehicle') { next.resources = { ...next.resources, materials: next.resources.materials - 8 }; next.flags = { ...next.flags, vehicleRepaired: true }; next.vehicleHealth=next.vehicleMaxHealth }
  if (choiceId === 'prep2.dismantle_vehicle') { next.resources = { ...next.resources, materials: next.resources.materials + 4 }; next.flags = { ...next.flags, vehicleUnavailable: true }; next.vehicleHealth=0 }
  if (choiceId === 'prep2.defer_vehicle') next.flags = { ...next.flags, vehicleDeferred: true }
  if (choiceId === 'prep1.save_medicine') {
    next.flags = { ...next.flags, rescueKit:true }
    next.resources = { ...next.resources, medicine: next.resources.medicine + 4 }
  }
  if (choiceId === 'prep1.get_fuel') next.resources = { ...next.resources, fuel: next.resources.fuel + 8, ammunition: next.resources.ammunition - 2 }
  if (choiceId === 'prep1.reinforce_gate') { next.resources = { ...next.resources, materials: next.resources.materials - 6 }; next.flags = { ...next.flags, prepGateReinforced: true } }
  if (choiceId === 'prep1.escort_contact') { next.settlement = { ...next.settlement, trust: clamp(next.settlement.trust + 6) }; next.flags = { ...next.flags, prepContactEscorted: true } }
  if (state.clock.day === -7) next.flags = { ...next.flags, districtDirectory:true }
  return advanceTime(log({ ...next, objective: preparationObjective(next) }, state.clock.day === -7 ? '塞拉：门口的指路牌已录入地图，先去西边车库看看。' : '今天的安排已记下，还可以继续探索。', 'success'), preparationCost(choiceId))
}

function enterLogistics(state: GameState, vehicle: boolean): GameState {
  const carried = resourceBlank()
  const take = (key: ResourceId, amount: number) => { const actual = Math.min(state.resources[key], amount); carried[key] = actual; return actual }
  take('materials', vehicle?5:3)
  take('fuel', vehicle ? Math.min(2,Math.max(0,state.resources.fuel-3)) : 1)
  take('food', vehicle?6:4); take('water', vehicle?6:4)
  take('medicine', vehicle?2:1); take('ammunition', vehicle?6:4)
  const resources = cloneResources(state.resources)
  RESOURCE_IDS.forEach(k => { resources[k] -= carried[k] })
  if (vehicle) {
    resources.fuel = Math.max(0, resources.fuel - 3)
    state={...state,shelter:{...state.shelter,rates:{...state.shelter.rates,transit:state.shelter.rates.transit+3}}}
  }
  const expedition: ExpeditionState = { vehicle, carried, loot: resourceBlank(), objectiveDone: false, driverRescued: false, currentNode: 'region.logistics.entrance', startedAt: state.clock.absoluteMinutes }
  for (const who of ['lin_zhixia','xu_xingyao'] as const) {
    if (!state.shelter.history[who].length) state=remember(state,who,'出发前未能会面，本次远征没有专业支援。')
  }
  const expeditionMembers = state.characters.filter(c => c.id===state.shelter.companion && c.joined && c.alive).map((c, index) => ({ ...c, active: true, position: { x: 90, y: 445 + index * 24 } }))
  return log({ ...state, mode: 'logistics', phase: 'expedition', buildings: state.inactiveBuildings, inactiveBuildings: state.buildings, resources, expedition, enemies: [], objective: '进入物流区并穿过收费站，取得房车零件', currentEvent: null, player: { ...state.player, position: { x: 90, y: 420 } }, party: expeditionMembers, characters: state.characters.map(c => expeditionMembers.find(m=>m.id===c.id) ?? c), shelter:{...state.shelter,order:'follow'} }, vehicle ? '房车驶向东部物流区。' : '你们背着物资徒步进入物流区，寒冷开始上升。', 'info')
}

function returnFromLogistics(state: GameState): GameState {
  if (!state.expedition) return state
  const resources = cloneResources(state.resources)
  ;(['food', 'water', 'fuel', 'power', 'medicine', 'materials', 'ammunition'] as ResourceId[]).forEach(k => { resources[k] += state.expedition!.loot[k] + state.expedition!.carried[k] })
  const completed = state.expedition.objectiveDone || state.expedition.loot.materials > 0
  const next = { ...state, mode: 'district' as GameMode, phase: 'return' as GamePhase, buildings: state.inactiveBuildings, inactiveBuildings: state.buildings, resources, expedition: null, enemies: [], player: { ...state.player, position: { x: 835, y: 755 } }, party: [], objective: '返回地堡查看资源和伤势', characters: state.characters.map(c => c.id === 'sela' || c.joined ? { ...c, active: true, position: { x: 875, y: 755 } } : c), flags: { ...state.flags, driverRescued: state.flags.driverRescued || state.expedition.driverRescued, returnPending: true } }
  return log(next, completed ? '远征成功返回。房车零件和物流区线索已经带回地堡。' : '远征撤离。你们带回了有限物资，但主要目标还未完成。', completed ? 'success' : 'warning')
}

function spawnEnemies(state: GameState, kind: EnemyState['kind'], position: Vec2, count: number): GameState {
  const templates: Record<EnemyState['kind'], Omit<EnemyState, 'id' | 'position'>> = {
    灰壳犬: { name: '灰壳犬', role: '辐射异变生物', kind: '灰壳犬', health: 45, maxHealth: 45, stamina: 100, cold: 0, injury: 0, joined: false, recruitable: false, controller: 'npc-ai', alive: true, active: true, alert: 100, attackCooldown: 0, speed: 78, damage: 12 },
    辐甲兽: { name: '辐甲兽', role: '辐射异变生物', kind: '辐甲兽', health: 180, maxHealth: 180, stamina: 100, cold: 0, injury: 0, joined: false, recruitable: false, controller: 'npc-ai', alive: true, active: true, alert: 100, attackCooldown: 0, speed: 38, damage: 28 },
    流寇: { name: '流寇', role: '敌对人类', kind: '流寇', health: 70, maxHealth: 70, stamina: 100, cold: 0, injury: 0, joined: false, recruitable: false, controller: 'npc-ai', alive: true, active: true, alert: 100, attackCooldown: 0, speed: 52, damage: 14 },
  }
  const created = Array.from({ length: count }, (_, index) => ({ ...templates[kind], id: `${kind}-${state.step}-${index}`, position: { x: position.x + index * 28, y: position.y + index * 20 } }))
  return log({ ...state, enemies: [...state.enemies, ...created] }, `${kind}进入警戒，实时战斗开始。`, 'danger')
}

function completeEvent(state: GameState, event: ActiveEvent, choiceId: ChoiceId): GameState {
  let next: GameState = { ...state, currentEvent: null, expedition: state.expedition && {
    ...state.expedition, loot: { ...state.expedition.loot }, carried: { ...state.expedition.carried },
  } }
  if (choiceId==='shift.cancel') return next
  if (['shelter.shift','shelter.signal','shelter.desk','shelter.care','crew.lin','crew.xu'].includes(event.id)) {
    const {state:changed,minutes,message}=settleShift(next,choiceId,event)
    const timed=advanceTime(changed,minutes)
    const rested=choiceId==='shift.wait'||choiceId==='shift.rest' ? recover(timed,minutes) : timed
    const result=rested.phase==='shelter' ? {...rested,objective:shelterObjective(rested)} : rested
    return result.lastReportAt!==next.lastReportAt ? result : log(result,message,'success')
  }
  if (event.id.startsWith('prep.day') || event.id === 'prep.evening') {
    return completePreparationEvent(next, choiceId)
  } else if (event.id === 'disaster.day0') {
    if (choiceId !== 'disaster.enter_shelter') return state
    return log(next, '无线电中断。商街南侧还剩一只手摇警铃。','warning')
  } else if (event.id === 'shelter.day1') {
    next.flags = { ...next.flags, shelterSettled: true }
    if (choiceId === 'shelter1.repair_power') {
      next.flags.gridOnline = true
      next.resources = { ...next.resources, power: next.resources.power + 2 }
      next.settlement = { ...next.settlement, threat: next.settlement.threat + 1 }
    } else if (choiceId === 'shelter1.check_radio') {
      next.flags = { ...next.flags, signal: true }
      next.objective = '前往医院或地堡处理伊芙的求救信号'
    } else {
      next.flags = { ...next.flags, signal: true }
      next.settlement = { ...next.settlement, morale: clamp(next.settlement.morale + 2) }
      next.objective = '前往医院或地堡处理伊芙的求救信号'
    }
    next.phase = 'shelter'
    next.objective = shelterObjective(next)
    return log(next, '灾后第一份地堡结算已经完成。', 'success')
  } else if (event.id === 'eve.contact') {
    next=arriveDecision(next,choiceId)
    next.objective=shelterObjective(next)
    const lines=next.shelter.history.eve
    next=log(next,lines[lines.length-1],next.flags.eveRefused?'warning':'success')
  } else if (event.id === 'expedition.prepare') {
    if (choiceId === 'expedition.prepare.rest') {
      next = recover(advanceTime(next, 360),360)
      next = updateCharacter(next, 'player', { injury: Math.max(0, next.player.injury - 1), health: Math.min(next.player.maxHealth, next.player.health + 20) })
      next.objective = '准备队伍和远征资源'
      next = log(next, '你在地堡休息了 6 个游戏小时，世界没有停下来。', 'info')
    } else {
      const driving=choiceId === 'expedition.prepare.logistics' && vanStatus(next).ready
      next = advanceTime(enterLogistics(next,driving),driving ? 15 : 60)
    }
  } else if (event.id === 'region.logistics') {
    if (choiceId === 'region.logistics.tollgate.clear_road') {
      next.expedition!.carried.materials -= 2
      next.expedition!.currentNode = 'region.logistics.warehouse'
      next = advanceTime(next, 120)
      next.objective = '前往物流仓库寻找补给'
      next = log(next, '你用建材清理收费站，物流仓库的路线被打通。', 'success')
    } else if (choiceId === 'region.logistics.tollgate.detour') {
      next.expedition!.currentNode = 'region.logistics.warehouse'
      next.player = { ...next.player, cold: clamp(next.player.cold + 1) }
      next = advanceTime(next, 240)
      next.objective = '前往物流仓库寻找补给'
      next = log(next, '你绕过收费站，花费半天时间让开了主路。', 'warning')
    } else if (choiceId === 'region.logistics.tollgate.ram') {
      next.expedition!.currentNode = 'region.logistics.warehouse'
      next.vehicleHealth = Math.max(0, next.vehicleHealth - 15)
      next.objective = '前往物流仓库寻找补给'
      next = log(next, '房车撞开路障，车身耐久下降 15。', 'warning')
    }
  } else if (event.id === 'region.logistics.warehouse') {
    if (choiceId === 'region.logistics.warehouse.stealth') {
      next = updateBuilding(next, 'region.logistics.warehouse', { looted: true }); next.expedition = { ...next.expedition!, loot: { ...next.expedition!.loot, food: next.expedition!.loot.food + 6, fuel: next.expedition!.loot.fuel + 3 }, currentNode: 'region.logistics.workshop' }; next.objective = '前往维修车间寻找房车零件'; next = log(next, '你避开灰壳犬群，快速搜走仓库里的食物和燃料。', 'success')
    } else if (choiceId === 'region.logistics.warehouse.light') {
      next.expedition!.carried.fuel -= 1; next = updateBuilding(next, 'region.logistics.warehouse', { looted: true }); next.expedition = { ...next.expedition!, loot: { ...next.expedition!.loot, food: next.expedition!.loot.food + 6, fuel: next.expedition!.loot.fuel + 2 }, currentNode: 'region.logistics.workshop' }; next = log(next, '强光逼退灰壳犬，消耗了 1 单位燃料。', 'success')
    } else if (choiceId === 'region.logistics.warehouse.combat') {
      next = spawnEnemies(next, '灰壳犬', { x: 550, y: 220 }, 3); next.expedition!.currentNode = 'region.logistics.warehouse'; next.objective = '清除灰壳犬或从仓库撤出'
    } else {
      next.expedition!.currentNode = 'region.logistics.workshop'; next.objective = '前往维修车间寻找房车零件'; next = log(next, '你放弃了仓库，保留时间和生命。', 'warning')
    }
  } else if (event.id === 'region.logistics.workshop') {
    if (choiceId === 'region.logistics.workshop.stealth' || choiceId === 'region.logistics.workshop.repair_power') next = updateBuilding(next, 'region.logistics.workshop', { looted: true })
    if (choiceId === 'region.logistics.workshop.stealth') { next.expedition!.loot.materials += 3; next.expedition!.objectiveDone = true; next.expedition!.currentNode = 'region.logistics.raider_camp'; next.objective = '处理流寇营地或前往停车场'; next = log(next, '你从维修车间带走了房车零件。', 'success') }
    else if (choiceId === 'region.logistics.workshop.repair_power') { next.expedition!.carried.materials -= 1; next.expedition!.loot.materials += 2; next.expedition!.objectiveDone = true; next.expedition!.currentNode = 'region.logistics.raider_camp'; next.objective = '处理流寇营地或前往停车场'; next = log(next, '你用建材修复车间电源，取得了额外房车零件。', 'success') }
    else if (choiceId === 'region.logistics.workshop.combat') { next = spawnEnemies(next, '辐甲兽', { x: 580, y: 700 }, 1); next.objective = '击败辐甲兽或撤离维修车间' }
  } else if (event.id === 'region.logistics.raider_camp') {
    const exp = next.expedition!
    if (choiceId === 'region.logistics.raider_camp.food') { const offered = Math.min(4, exp.carried.food + exp.loot.food); next.expedition = { ...exp, carried: { ...exp.carried, food: Math.max(0, exp.carried.food - Math.min(4, exp.carried.food)) }, loot: { ...exp.loot, food: Math.max(0, exp.loot.food - Math.max(0, offered - exp.carried.food)) }, currentNode: 'region.logistics.parking' }; next.objective = '前往房车停车场处理司机事件'; next = log(next, `流寇收下 ${offered} 单位食物，让出一条通往停车场的路线。`, 'success') }
    else if (choiceId === 'region.logistics.raider_camp.ammunition') { next.expedition!.carried.ammunition -= 2; next.expedition = { ...exp, currentNode: 'region.logistics.parking' }; next.objective = '前往房车停车场处理司机事件'; next = log(next, '你用两发弹药换来一条替代路线。', 'success') }
    else if (choiceId === 'region.logistics.raider_camp.intimidate') { next.expedition = { ...exp, currentNode: 'region.logistics.parking' }; next.objective = '前往房车停车场处理司机事件'; next = log(next, '塞拉亮出地堡的标记，流寇让开了道路。', 'success') }
    else if (choiceId === 'region.logistics.raider_camp.stealth') { next.expedition = { ...exp, currentNode: 'region.logistics.parking' }; next.objective = '前往房车停车场处理司机事件'; next = log(advanceTime(next, 180), '你从营地后方绕过，时间被拖长了。', 'info') }
    else if (choiceId === 'region.logistics.raider_camp.combat') { next = spawnEnemies(next, '流寇', { x: 920, y: 380 }, 3); next.objective = '击败流寇或撤离营地' }
  } else if (event.id === 'region.logistics.parking') {
    if (choiceId === 'region.logistics.parking.rescue_driver') { next.expedition!.carried.medicine -= 1; next.expedition!.driverRescued = true; next.expedition!.objectiveDone = true; next.expedition!.currentNode = 'region.logistics.exit'; next.flags = { ...next.flags, driverRescued: true }; next.objective = '前往撤离点带回高能实验区线索'; next = log(next, '司机交出一张被雪水浸透的路线图，标出了高能实验区入口。', 'success') }
    else if (choiceId === 'region.logistics.parking.water') { next.expedition!.carried.water -= 1; next.expedition!.driverRescued = true; next.expedition!.currentNode = 'region.logistics.exit'; next.objective = '前往撤离点带回有限路线信息'; next = log(next, '你给司机净水，他只来得及说出“西边的灯还亮着”。', 'info') }
    else { next.expedition!.currentNode = 'region.logistics.exit'; next.objective = '前往撤离点'; next = log(next, '你留下司机，带着已经搜到的零件撤离。', 'warning') }
  } else if (event.id === 'region.logistics.exit') {
    if (choiceId === 'region.logistics.exit.evacuate') return returnFromLogistics(next)
    if (choiceId === 'region.logistics.exit.continue') {
      next.expedition!.currentNode = 'region.logistics.parking'
      next = advanceTime(next, 60)
      next.objective = '返回停车场寻找遗漏线索'
      return log(next, '你决定继续深入物流区，房车在风雪中掉头。', 'warning')
    }
    next.expedition!.currentNode = 'region.logistics.raider_camp'
    next = advanceTime(next, 120)
    next.objective = '回到流寇营地检查遗漏线索'
    return log(next, '你回到流寇营地，寻找被遗漏的路线记录。', 'info')
  } else if (event.id === 'return.settlement') {
    if (choiceId === 'return1.treat_wounded') {
      next=tend(next,nextPatient(next))
    } else if (choiceId === 'return1.store_resources') {
      next.settlement = { ...next.settlement, morale: clamp(next.settlement.morale + 1) }
    } else {
      next.flags = { ...next.flags, labRumor: true }
    }
    next.flags = { ...next.flags, returnPending: false }
    next.phase = 'upgrade'
    next.objective = '在地堡选择一项基础升级'
    return log(next, '远征结算完成，地堡进入升级阶段。', 'success')
  } else if (event.id === 'bunker.upgrade') {
    const costs: Record<string, { materials: number; power: number }> = { 'upgrade.medical': { materials: 10, power: 2 }, 'upgrade.workshop': { materials: 10, power: 2 }, 'upgrade.water': { materials: 8, power: 1 }, 'upgrade.gate': { materials: 10, power: 0 } }
    const upgrade = costs[choiceId]
    if (upgrade) {
      next.resources = { ...next.resources, materials: next.resources.materials - upgrade.materials, power: next.resources.power - upgrade.power }
      next.shelter={...next.shelter,rates:{...next.shelter.rates,installation:next.shelter.rates.installation+upgrade.power}}
      const id = choiceId.replace('upgrade.', '') as BunkerUpgradeId
      next.bunkerUpgrades = { ...next.bunkerUpgrades, [id]: true }
    }
    next.phase = 'raid'
    next.objective = '回到地堡入口处理即将到来的袭扰'
    return log(next, `地堡升级完成：${choiceId.replace('upgrade.', '')}。`, 'success')
  } else if (event.id === 'raid.small') {
    if (choiceId === 'raid.defend') { next.resources = { ...next.resources, ammunition: Math.max(0, next.resources.ammunition - 4) }; next.settlement = { ...next.settlement, security: clamp(next.settlement.security + 4), threat: Math.max(0, next.settlement.threat - 1) }; next = log(next, '你用弹药守住了防爆门。', 'success') }
    else if (choiceId === 'raid.negotiate') { const useFuel = next.resources.food < 4; next.resources = { ...next.resources, food: useFuel ? next.resources.food : next.resources.food - 4, fuel: useFuel ? Math.max(0, next.resources.fuel - 2) : next.resources.fuel }; next.settlement = { ...next.settlement, threat: Math.max(0, next.settlement.threat - 2), trust: clamp(next.settlement.trust + 2) }; next = log(next, '谈判换来一晚安静，但地堡的位置已经暴露。', 'success') }
    else if (choiceId === 'raid.hide') { next.settlement = { ...next.settlement, threat: Math.max(0, next.settlement.threat - 1), security: Math.max(0, next.settlement.security - 3) }; next = log(next, '你关闭灯光，让一个设施停摆 24 个游戏小时。', 'warning') }
    else { next.resources = { ...next.resources, fuel: Math.max(0, next.resources.fuel - 3) }; next.settlement = { ...next.settlement, security: Math.max(0, next.settlement.security - 5) }; next = log(next, '伤员被转移了，但入口受到损坏。', 'warning') }
    next.flags = { ...next.flags, raidDone: true }; next.phase = 'act2'; next.objective = '查看地堡状态和高能实验区线索'
  } else if (event.id === 'act2.hook') {
    if (choiceId === 'hook.close_bunker') {
      next.flags = { ...next.flags, act2ChoiceMade: true, settlementEntryClosed: true }
      next.settlement = { ...next.settlement, security: clamp(next.settlement.security + 1) }
    } else if (choiceId === 'hook.open_settlement') {
      next.flags = { ...next.flags, act2ChoiceMade: true, settlementEntryOpen: true }
      next.settlement = { ...next.settlement, capacity: next.settlement.capacity + 2, threat: next.settlement.threat + 1 }
    } else {
      next.flags = { ...next.flags, act2ChoiceMade: true, labRumor: true }
    }
    next.flags = { ...next.flags, completed: true }
    next.phase = 'summary'
    next.objective = '首个切片完成，可继续探索第二幕开端'
    return log(startSummaryEvent(next), '高能实验区的信号已经记录。首个切片进入阶段性总结。', 'success')
  } else if (event.id === 'slice.summary') {
    if (choiceId === 'summary.continue') return { ...next, phase: 'summary', objective: '第二幕开端：等待后续内容接入' }
    if (choiceId === 'summary.restart') return resetGame()
    return { ...next, objective: '当前世界可从标题页继续' }
  }
  return next
}

// On load and on submit, a choice must still be offered by this place and duty shift.
export function validShelterEvent(s:GameState):boolean {
  const event=s.currentEvent
  if(!event) return true
  const check=(expected:ActiveEvent)=>event.id===expected.id && event.choices.length===expected.choices.length &&
    expected.choices.every((c,i)=>c.id===event.choices[i].id && !!c.disabled===!!event.choices[i].disabled)
  switch (event.id) {
    case 'shelter.signal':
    case 'shelter.shift':
      return s.phase==='shelter' && s.flags.shelterSettled && !arrivals(s) && isAtHome(s) && check(shiftEvent(s))
    case 'shelter.day1':
      return s.phase==='shelter' && !s.flags.shelterSettled && isAtHome(s) && check(startShelterEvent(s).currentEvent!)
    case 'eve.contact':
      return arrivals(s) && s.flags.shelterSettled && check(startEveEvent(s).currentEvent!)
    case 'expedition.prepare':
      return canDepart(s) && check(startExpeditionEvent(s).currentEvent!)
    case 'shelter.care':
    case 'shelter.desk':
      return atWard(s) && getCityActions(s).some(c=>'shelter.'+c.id===event.id) &&
        check(event.id==='shelter.care'?careEvent(s):deskEvent(s))
    case 'crew.lin':
    case 'crew.xu': {
      const lin=event.id==='crew.lin'
      return s.phase==='shelter' && !(lin?s.flags.linDeclined||s.flags.linFound:s.flags.xuFound||s.flags.xuDeclined) &&
        check(crewEvent(s,lin))
    }
    default:return true
  }
}

export function chooseEvent(state: GameState, choiceId: ChoiceId): GameState {
  if (state.paused || !state.currentEvent) return state
  if (!validShelterEvent(state)) return state
  const choice = state.currentEvent.choices.find(c => c.id === choiceId)
  if (!choice || choice.disabled) return state
  const next = completeEvent({ ...state, step: state.step + 1 }, state.currentEvent, choiceId)
  if (next.phase === 'summary' || next.currentEvent || next.enemies.length || next.clock.absoluteMinutes !== state.clock.absoluteMinutes ||
      choiceId === 'shift.cancel' || choiceId === 'prep.explore' || choiceId === 'prep.rest' || choiceId === 'disaster.enter_shelter') return next
  return advanceTime(next, 15)
}

export function movePlayer(state: GameState, direction: Vec2, deltaMs: number, sprint = false, crouch = false): GameState {
  if (state.paused || state.currentEvent || !state.player.alive) return state
  if (state.district.searchUntil !== null && (direction.x || direction.y)) return cityAction(state,'cancel')
  const d = normalize(direction)
  const strained=state.shelter.needs.stress>=85 || state.shelter.needs.hunger>=80 || state.shelter.needs.fatigue>=85 || state.shelter.needs.thirst>=80 || state.player.cold>=90
  const speed = sprint && !strained ? 150 : crouch ? 48 : 82
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return state
  if (deltaMs > 100) {
    let moved = state
    for (let remaining = deltaMs; remaining > 0; remaining -= 100) moved = movePlayer(moved, direction, Math.min(remaining, 100), sprint, crouch)
    return moved
  }
  const nextPos = add(state.player.position, scale(d, speed * deltaMs / 1000))
  const player = { ...state.player, position: resolvePlayerPosition(state, nextPos), stamina: clamp(state.player.stamina - (sprint ? 18 : -8) * deltaMs / 1000, 0, 100) }
  let next = { ...state, player, step: state.step + 1 }
  if (state.district.room) return state.shelter.order!=='follow'?next:updateCharacter(next,state.shelter.companion,{position:{x:player.position.x+24,y:player.position.y+14}})
  if (state.mode === 'district') {
    next = discoverRoads(next)
    if (next.phase === 'shelter' && !next.flags.gridDog && near(player.position, {x:1180,y:1071},96)) {
      next = spawnEnemies({ ...next, flags:{ ...next.flags, gridDog:true } }, '灰壳犬', {x:1270,y:1070},1)
    }
  }
  const followers = (state.mode === 'logistics' ? state.party : state.characters).filter(c => c.joined && c.alive && c.active && c.id===state.shelter.companion &&
    state.shelter.order==='follow' && !(c.id === 'sela' && state.district.night === 'returning'))
  if (followers.length) {
    const positions = [{ x: -34, y: 28 }, { x: 34, y: 28 }, { x: -42, y: -28 }, { x: 42, y: -28 }]
    const movedCharacters = next.characters.map(character => {
      const index = followers.findIndex(follower => follower.id === character.id)
      if (index < 0) return character
      const offset = positions[index % positions.length]
      return { ...character, position: distance(character.position, player.position) > 62 ? add(player.position, offset) : character.position }
    })
    next.characters = movedCharacters
    next.party = followers.map(member => ({ ...member, position: movedCharacters.find(c => c.id === member.id)?.position ?? member.position }))
  }
  const here = nearbyBuildings(next).map(b => b.id).filter(id => !next.explored.includes(id))
  if (here.length) next.explored = [...next.explored, ...here]
  if (next.mode === 'district' && next.flags.porterSaved && !next.flags.porterHome && buildingNear(next, 'bunker')) {
    next.flags = { ...next.flags, porterHome: true }
    next = updateCharacter(next, 'porter', { role: '正在地堡休养', position: { x: 754, y: 655 } })
    if (next.phase === 'preparation') next.objective = preparationObjective(next)
    return log(next, '你把值守员送回地堡。门廊里多亮了一盏灯。', 'success')
  }
  return next
}

export function setActorController(state: GameState, actorId: string, controller: ControllerKind): GameState {
  const actor = actorId === 'player' ? state.player : [...state.characters, ...state.enemies].find(item => item.id === actorId)
  if (!actor) return state
  return updateActorController(state, actorId, controller)
}

export function moveActor(state: GameState, actorId: string, direction: Vec2, deltaMs: number, sprint = false, crouch = false): GameState {
  if (actorId === 'player') return movePlayer(state, direction, deltaMs, sprint, crouch)
  if (state.paused || state.currentEvent) return state
  const actor = [...state.characters, ...state.enemies].find(item => item.id === actorId)
  if (!actor || !actor.alive) return state
  const d = normalize(direction)
  const speed = sprint ? 150 : crouch ? 48 : 82
  const nextPos = add(actor.position, scale(d, speed * deltaMs / 1000))
  const bounds = getMapBounds(state.mode)
  const position = { x: clamp(nextPos.x, bounds.x, bounds.right), y: clamp(nextPos.y, bounds.y, bounds.bottom) }
  if (state.enemies.some(enemy => enemy.id === actorId)) return { ...state, enemies: state.enemies.map(enemy => enemy.id === actorId ? { ...enemy, position } : enemy), step: state.step + 1 }
  return updateCharacter({ ...state, step: state.step + 1 }, actorId, { position })
}

export function attack(state: GameState, mode: 'melee' | 'ranged'): GameState {
  if (state.paused || state.currentEvent || state.district.searchUntil !== null) return state
  const target = state.enemies.filter(e => distance(state.player.position, e.position) < (mode === 'ranged' ? 155 : 48)).sort((a, b) => distance(state.player.position, a.position) - distance(state.player.position, b.position))[0]
  if (!target) return log(state, mode === 'ranged' ? '没有锁定到远程目标。' : '近战范围内没有目标。', 'warning')
  if (mode === 'ranged') {
    const inventory = state.expedition?.carried ?? state.resources
    if (inventory.ammunition < 1) return log(state, '弹药耗尽，无法射击。', 'warning')
    const supply = { ...inventory, ammunition: inventory.ammunition - 1 }
    const spent = state.expedition ? { expedition: { ...state.expedition, carried: supply } } : { resources: supply }
    const damage = target.kind === '辐甲兽' ? 18 : 32
    return damageEnemy({ ...state, ...spent, step: state.step + 1 }, target.id, damage, '枪声在街区里回荡。')
  }
  const stamina = state.player.stamina
  if (stamina < 20) return log(state, '体力不足，无法近战。', 'warning')
  return damageEnemy({ ...state, player: { ...state.player, stamina: stamina - 20 }, step: state.step + 1 }, target.id, 24, '你用近战武器击中目标。')
}

function damageEnemy(state: GameState, id: string, damage: number, message: string): GameState {
  const enemy = state.enemies.find(e => e.id === id)
  if (!enemy) return state
  const nextHealth = enemy.health - damage
  if (nextHealth <= 0) {
    const enemies = state.enemies.filter(e => e.id !== id)
    let next = log({ ...state, enemies }, `${enemy.name}倒下了。`, 'success')
    if (next.mode === 'logistics' && enemies.length === 0) {
      const exp = next.expedition
      if (exp?.currentNode === 'region.logistics.warehouse') { next = updateBuilding(next, 'region.logistics.warehouse', { looted: true }); next.expedition = { ...exp, loot: { ...exp.loot, food: exp.loot.food + 6, fuel: exp.loot.fuel + 3 }, currentNode: 'region.logistics.workshop' }; next.objective = '前往维修车间寻找房车零件' }
      else if (exp?.currentNode === 'region.logistics.workshop') { next = updateBuilding(next, 'region.logistics.workshop', { looted: true }); next.expedition = { ...exp, loot: { ...exp.loot, materials: exp.loot.materials + 3 }, objectiveDone: true, currentNode: 'region.logistics.raider_camp' }; next.objective = '处理流寇营地或前往停车场' }
      else if (exp?.currentNode === 'region.logistics.raider_camp') { next.expedition = { ...exp, currentNode: 'region.logistics.parking' }; next.objective = '前往房车停车场处理司机事件' }
    }
    return next
  }
  return log({ ...state, enemies: state.enemies.map(e => e.id === id ? { ...e, health: nextHealth, alert: 100 } : e) }, message, 'danger')
}

export function interact(state: GameState, targetId?: string): GameState {
  if (state.paused || state.currentEvent || !state.player.alive) return state
  const interactions = getNearbyInteractions(state)
  const target = targetId ? interactions.find(x => x.id === targetId) : interactions.find(i => i.id !== 'enter')
  if (!target) return log(state, '附近没有可交互目标。', 'warning')
  if (target.type === 'city') return cityAction(state, target.id)
  if (target.type === 'enemy') return { ...state, selectedTargetId: target.id }
  if (target.type === 'character') {
    const next = interactCharacter(state, target.id)
    return state.phase === 'preparation' && target.id !== 'porter' ? { ...next, objective: state.objective } : next
  }
  const building = getBuilding(state, target.id)
  if (!building) return state
  let next = interactBuilding(state, building)
  if (state.phase === 'preparation' && !['garage', 'pharmacy'].includes(building.kind)) next = { ...next, objective: state.objective }
  if (next.resources !== state.resources && !['garage', 'pharmacy'].includes(building.kind)) return advanceTime(next, 30)
  return next
}

function interactCharacter(state: GameState, id: string): GameState {
  if (id === 'porter') {
    if (state.flags.porterSaved) return log(state, '值守员的伤口已经包扎好了。')
    if (!getBuilding(state, 'district.pharmacy')?.looted || state.resources.medicine < 1)
      return log(state, '需要药店的止血包。穿过车库，往北走到商街。', 'warning')
    const treated = updateCharacter({ ...state, district:{ ...state.district, medicineUsed:state.district.medicineUsed+1 }, flags: { ...state.flags, porterSaved: true },
      resources: { ...state.resources, medicine: state.resources.medicine - 1 } },
      id, { health: 75, injury: 0, role: '已包扎，等待回家' })
    return finishStreetAction(treated, 20, '包扎完成，药品 −1。沿坡道向南，再往东回家。')
  }
  if (id === 'martha_cafe') {
    const next={...state, flags:{...state.flags,signal:true}}
    return log({...next,objective:next.phase==='shelter'?shelterObjective(next):next.objective},'玛莎把收音机调到了旧水站的频段。','success')
  }
  if (id==='lin_zhixia' || id==='xu_xingyao') return specialist(state,id==='lin_zhixia')
  if (id==='eve') {
    if (arrivals(state) && state.flags.shelterSettled) return startEveEvent(state)
    if (state.flags.eveAided && !state.flags.eveClue) return log(remember({...state,flags:{...state.flags,eveClue:true}},'eve','在车库交给你净水旁路图。'),'伊芙：走河岸旁路，只要一份建材就能修泵。')
    const line=state.flags.eveOutside?'伊芙：棚里没有暖气，伤员整夜都在发抖。':
      state.flags.pumpRepaired?'伊芙：听，旁路有水声了。':'伊芙：水站的旁路还能用，我给你带路。'
    return log(remember(state,'eve',line),line)
  }
  if (id === 'sela' && state.flags.gateSealed) {
    const line=state.shelter.lastGuard!==null?'塞拉：我还能挡在你前面。先把药留给他们。':'塞拉：那晚我数了两次，少的人是你。现在换我守门。'
    return log(remember(state,'sela',line),line)
  }
  if (id === 'sela') return log(state, preparationStatus(state).route ? '塞拉：钥匙和绞盘都能开闸。要是走散了，就在药店门前敲铃。' : '塞拉：先查物业门禁，或者去车库检查房车。入夜前要有备用路线。', 'info')
  return log(state, `${getCharacter(state, id)?.name ?? '这个人'}没有新的回应。`)
}

function specialist(state:GameState,lin:boolean):GameState {
  const f=state.flags
  if (lin?f.linFound:f.xuFound) {
    const message=lin ? state.shelter.patients.some(p=>p.treatedAt!==null) ? '林知夏：药已经起效，今天不用再换一遍。' : '林知夏：我在地堡巡床，一份药能多治一级伤势。'
      : f.vehicleRepaired?'许星遥：发动机转起来了。出发记得带够三份燃料。':'许星遥：旧线束还在，修车可以省两份建材。'
    return log(remember(state,lin?'lin_zhixia':'xu_xingyao',message),message)
  }
  if (state.phase!=='shelter' || (lin?f.linDeclined:f.xuDeclined)) return log(state,lin?'林知夏仍在急诊值守。':'许星遥仍在维修厂值守。')
  return {...state,currentEvent:crewEvent(state,lin)}
}

function interactBuilding(state: GameState, b: BuildingState): GameState {
  if (state.mode === 'district') {
    if (b.kind === 'garage') {
      if (b.repaired) return log(state, '车库通道已经打开。')
      return finishStreetAction(updateBuilding(state, b.id, { repaired: true }), 10, '卷门已升起。值守员受了伤，药店就在北面。')
    }
    if (b.kind === 'pharmacy') {
      if (b.looted) return log(state, '药柜已经空了。')
      return finishStreetAction(updateBuilding({ ...state, resources: { ...state.resources, medicine: state.resources.medicine + 2 } },
        b.id, { looted: true }), 15, '从药柜取出两份止血包，药品 +2。')
    }
    if (b.kind === 'bunker') {
      if (state.phase === 'preparation') return startPreparationEvent(state)
      if (state.phase === 'shelter' && !state.flags.shelterSettled) return startShelterEvent(state)
      if (state.phase === 'shelter') {
        if (arrivals(state)) return startEveEvent(state)
        return {...state,currentEvent:shiftEvent(state)}
      }
      if (state.phase === 'return' && state.flags.returnPending) return startReturnEvent(state)
      if (state.phase === 'upgrade') return startUpgradeEvent(state)
      if (state.phase === 'raid' && !state.flags.raidDone) return startRaidEvent(state)
      if (state.phase === 'act2' && !state.flags.act2ChoiceMade) return startAct2Event(state)
    }
    if (b.kind === 'cafe') {
      const next={...state,flags:{...state.flags,signal:true}}
      return log({...next,objective:next.phase==='shelter'?shelterObjective(next):next.objective},'咖啡厅无线电捕捉到水站队的呼号。','success')
    }
    if (b.kind==='hospital' || b.kind==='factory') return specialist(state,b.kind==='hospital')
    if (b.kind === 'gas') { if (b.looted) return log(state, '加油站已经被搜空，只剩冻住的油泵。', 'warning'); const next = updateBuilding({ ...state, resources: { ...state.resources, fuel: state.resources.fuel + 3 }, objective: state.objective }, b.id, { looted: true }); return log(next, '你从加油站的备用桶里找到燃料。', 'success') }
    if (b.kind === 'supermarket') { if (b.looted) return log(state, '超市货架已经空了。', 'warning'); const next = updateBuilding({ ...state, resources: { ...state.resources, food: state.resources.food + 6, water: state.resources.water + 3 }, objective: state.objective }, b.id, { looted: true }); return log(next, '你快速搜刮超市，带回食物和几箱净水。', 'success') }
    if (b.kind === 'checkpoint') {
      if (state.phase === 'preparation' || state.phase === 'disaster') return log(state, '先完成灾难前准备并进入灾后阶段，检查站才会开放远征。', 'warning')
      if (!state.flags.shelterSettled) return log(state, '先回地堡完成灾后结算。', 'warning')
      if (!state.flags.eveContact) return log(state,'先回地堡处理第三天的伤员。','warning')
      if (!canDepart(state)) return log(state,'环线第四天 06:00 开放，可回地堡休息。','warning')
      return startExpeditionEvent(state)
    }
    if (b.kind === 'bunker') { return log(state, `地堡状态：人口 ${state.settlement.population} / ${state.settlement.capacity}，当前目标：${state.objective}`, 'info') }
  } else {
    if (b.kind === 'entrance') {
      if (state.expedition?.currentNode !== b.id) return log(state, '这里已经不是当前路线节点。', 'info')
      const next = { ...state, expedition: { ...state.expedition, currentNode: 'region.logistics.tollgate' as const }, objective: '穿过收费站，取得房车零件', player: { ...state.player, position: { x: 170, y: 420 } } }
      return log(next, '你们抵达物流区入口。前方收费站的路障堵死了主路。', 'info')
    }
    if (b.kind === 'logistics') {
      if (state.expedition?.currentNode !== b.id) return log(state, '道路被障碍挡住，需要先从当前节点推进。', 'warning')
      return { ...state, currentEvent: makeChoiceEvent('region.logistics', '堵塞收费站', '收费站的路障封住了东部公路。你可以消耗建材清路、绕行，或者让房车撞开障碍。', [
        { id: 'region.logistics.tollgate.clear_road', label: '用建材清理道路', detail: '建材 -2，时间 +2 小时', disabled: state.expedition.carried.materials < 2 },
        { id: 'region.logistics.tollgate.detour', label: '绕行', detail: '寒冷 +1，时间 +4 小时' },
        { id: 'region.logistics.tollgate.ram', label: '驾驶房车撞开', detail: '房车耐久 -15', disabled: !state.expedition?.vehicle },
      ]) }
    }
    if (b.kind === 'warehouse') {
      if (state.expedition?.currentNode !== b.id || b.looted) return log(state, '仓库已经处理过，前往维修车间。', 'info')
      return { ...state, currentEvent: makeChoiceEvent('region.logistics.warehouse', '物流仓库', '灰壳犬群在货架后低声喘息。仓库里有食物和燃料，但每多停留一分钟，声音都会传得更远。', [
        { id: 'region.logistics.warehouse.stealth', label: '潜入搜刮', detail: '安全通过，带回食物和燃料' },
        { id: 'region.logistics.warehouse.light', label: '使用照明和火焰', detail: '燃料 -1，安全通过', disabled: state.expedition.carried.fuel < 1 },
        { id: 'region.logistics.warehouse.combat', label: '战斗', detail: '清除灰壳犬后获得补给' },
        { id: 'region.logistics.warehouse.abandon', label: '放弃仓库', detail: '无收益，继续前进' },
      ]) }
    }
    if (b.kind === 'workshop') {
      if (state.expedition?.currentNode !== b.id) return log(state, '维修车间还在更深处。', 'warning')
      return { ...state, currentEvent: makeChoiceEvent('region.logistics.workshop', '维修车间', '辐甲兽挡在车间电源旁。你可以潜入拿走零件，修复电源取得额外零件，或者战斗。', [
        { id: 'region.logistics.workshop.stealth', label: '潜入拿走零件', detail: '取得基础房车零件' },
        { id: 'region.logistics.workshop.repair_power', label: '修复车间电源', detail: '建材 -1，取得额外零件', disabled: state.expedition.carried.materials < 1 },
        { id: 'region.logistics.workshop.combat', label: '攻击弱点', detail: '击败辐甲兽后取得更多零件' },
      ]) }
    }
    if (b.kind === 'raider_camp') {
      if (state.expedition?.currentNode !== b.id) return log(state, '流寇营地还没有进入你的路线。', 'warning')
      return { ...state, currentEvent: makeChoiceEvent('region.logistics.raider_camp', '流寇营地', '三名流寇挡住了返回停车场的道路。他们已经看见你的房车。', [
        { id: 'region.logistics.raider_camp.food', label: '交出食物谈判', detail: '食物最多 -4，安全通过' },
        { id: 'region.logistics.raider_camp.ammunition', label: '交出弹药买路', detail: '弹药 -2，安全通过', disabled: state.expedition.carried.ammunition < 2 },
        { id: 'region.logistics.raider_camp.intimidate', label: '让塞拉出面', detail: '展示地堡标记，安全通过' },
        { id: 'region.logistics.raider_camp.stealth', label: '潜入绕过', detail: '时间 +3 小时' },
        { id: 'region.logistics.raider_camp.combat', label: '战斗', detail: '清除流寇后继续前进' },
      ]) }
    }
    if (b.kind === 'parking') {
      if (state.expedition?.currentNode !== b.id) return log(state, '停车场还没有清出路线。', 'warning')
      return { ...state, currentEvent: makeChoiceEvent('region.logistics.parking', '受伤司机', '一名司机被压在房车旁边。他手里攥着西部高能实验区的旧路线图。', [
        { id: 'region.logistics.parking.rescue_driver', label: '救援司机', detail: '药品 -1，获得高能路线', disabled: state.expedition.driverRescued || state.expedition.carried.medicine < 1 },
        { id: 'region.logistics.parking.water', label: '给司机净水', detail: '净水 -1，获得少量路线信息', disabled: state.expedition.driverRescued || state.expedition.carried.water < 1 },
        { id: 'region.logistics.parking.abandon_driver', label: '放弃司机', detail: '保留时间，失去线索' },
      ]) }
    }
    if (b.kind === 'exit') {
      if (state.expedition?.currentNode !== b.id) return log(state, '撤离点还没有进入你的路线。', 'warning')
      return { ...state, currentEvent: makeChoiceEvent('region.logistics.exit', '物流区撤离点', '房车已经到达撤离点。你可以现在返回地堡，也可以继续冒险，或者回到流寇营地寻找遗漏线索。', [
        { id: 'region.logistics.exit.evacuate', label: '现在撤离', detail: '带着已取得的物资返回地堡' },
        { id: 'region.logistics.exit.continue', label: '继续深入', detail: '回到停车场，时间和风险上升' },
        { id: 'region.logistics.exit.return_raider_camp', label: '回到流寇营地', detail: '时间 +2 小时，检查遗漏线索' },
      ]) }
    }
  }
  return state
}

export function stepSimulation(state: GameState, deltaMs: number): GameState {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return state
  return advanceTime(state, deltaMs / 1000 * state.clock.timeScale)
}

// All elapsed time, including explicit rests, crosses the same schedule boundaries.
function advanceTime(state: GameState, minutes: number): GameState {
  if (state.paused || state.currentEvent || minutes <= 0 || !Number.isFinite(minutes)) return state
  const end = state.clock.absoluteMinutes + minutes
  let next = state
  while (next.clock.absoluteMinutes < end && !next.paused && !next.currentEvent) {
    const { day, minuteOfDay: t, absoluteMinutes: now } = next.clock
    const boundary = day * 1440 + (t < 360 ? 360 : t < 1320 ? 1320 : 1440)
    const until = Math.min(end, boundary, now+nextSupplyChange(next), next.enemies.length ? now + 1 : Infinity)
    if (until <= now) break
    next = simulateInterval(next, until)
    if (next.phase === 'preparation' && next.clock.day > day) {
      if (next.clock.day >= 0) return startDisaster(next)
      next = { ...next, prepDay: next.clock.day, objective: preparationObjective(next) }
    }
    if (next.clock.minuteOfDay === 360 && next.lastReportAt < until) {
      if (next.flags.disasterStarted) {
        if(next.clock.day===0) continue
        next=dawnReport(next)
        next=log(next,next.shelter.reports[0].text)
        continue
      }
      const changes = (['food', 'water', 'power', 'medicine'] as const).map(key => {
        const amount = next.resources[key] - next.reportStart[key]
        return `${resourceLabel(key)} ${amount > 0 ? '+' : ''}${amount.toFixed(1)}`
      })
      changes.push(`治疗用药 ${next.district.medicineUsed}`)
      if (next.settlement.population > next.settlement.capacity) changes.push('伊芙带来的伤员缺床，士气和安全下降 · 地堡安置')
      if (!next.resources.food || !next.resources.water) changes.push('补给短缺')
      next = log({ ...next, lastReportAt: until, district:{ ...next.district, medicineUsed:0 }, reportStart: { ...next.resources } },
        `第 ${next.clock.day} 天 06:00 日报 · 净变化 ${changes.join(' / ')}`)
    }
  }
  return next
}

function simulateInterval(state: GameState, until: number): GameState {
  const minutes = until - state.clock.absoluteMinutes
  let next = withClock(state, until)
  if (state.flags.disasterStarted) next=withClock(runShelter(state,minutes),until)
  else {
    const resources=cloneResources(state.resources)
    const dt=minutes/1440
    resources.food=Math.max(0,resources.food-state.settlement.population*dt)
    resources.water=Math.max(0,resources.water+((state.flags.prepWaterRepaired?3:0)-state.settlement.population)*dt)
    resources.fuel=Math.max(0,resources.fuel-dt)
    resources.power+=dt*(state.flags.prepGeneratorRepaired?8:6)
    next={...next,resources}
  }
  next={...next,step:state.step+1}
  if (next.mode === 'logistics' && next.expedition) {
    const night = state.clock.minuteOfDay >= 1320 || state.clock.minuteOfDay < 360
    next = updateCharacter(next, 'player', { cold: clamp(next.player.cold + (night ? minutes / 80 : minutes / 180) + (!next.expedition.vehicle ? minutes / 120 : 0)), stamina: clamp(next.player.stamina + minutes * 0.15) })
    const party = next.party.map(c => ({ ...c, cold: clamp(c.cold + (night ? minutes / 80 : minutes / 180) + (!next.expedition!.vehicle ? minutes / 120 : 0)), stamina: clamp(c.stamina + minutes * 0.15) }))
    next.party = party
    next.characters = next.characters.map(c => party.find(member => member.id === c.id) ?? c)
    next = updateEnemyAI(next, minutes)
  } else {
    const moved = next.characters.map(c => c.id === 'martha_cafe' ? { ...c, position: { x: 1190 + Math.sin(until / 90) * 22, y: 535 + Math.cos(until / 120) * 12 } } : c)
    next.characters = moved
    next = tickDistrict(next)
    if (next.enemies.length) next = updateEnemyAI(next, minutes)
  }
  return next
}

function updateEnemyAI(state: GameState, minutes: number): GameState {
  let next = { ...state, enemies: state.enemies.map(e => ({ ...e, attackCooldown: Math.max(0, e.attackCooldown - minutes) })) }
  next.enemies.forEach(enemy => {
    const d = distance(enemy.position, next.player.position)
    if (d < 230 || enemy.alert > 50) {
      const dir = normalize({ x: next.player.position.x - enemy.position.x, y: next.player.position.y - enemy.position.y })
      const position = d > 34 ? add(enemy.position, scale(dir, enemy.speed * minutes / 60)) : enemy.position
      next.enemies = next.enemies.map(e => e.id === enemy.id ? { ...e, position, alert: 100 } : e)
      if (d < 34 && enemy.attackCooldown <= 0) {
        const sela=next.characters.find(c=>c.id==='sela')
        if (next.shelter.companion==='sela' && next.shelter.order!=='return' && sela?.active && sela.health>enemy.damage &&
            distance(sela.position,next.player.position)<95 && next.shelter.lastGuard!==dutyDay(next)) {
          next=updateCharacter(next,'sela',{health:sela.health-enemy.damage,injury:Math.min(3,sela.injury+1)})
          next=remember({...next,shelter:{...next.shelter,lastGuard:dutyDay(next)}},'sela','替你挡住了一次袭击，自己受伤。')
          next=log(next,'塞拉挡在你身前，承受了这次攻击。','warning')
        } else {
        next = updateCharacter(next, 'player', { health: next.player.health - enemy.damage, injury: clamp(next.player.injury + 1, 0, 3) })
        next = log(next, `${enemy.name}攻击了主角。`, 'danger')
        }
        next.enemies = next.enemies.map(e => e.id === enemy.id ? { ...e, attackCooldown: 2 } : e)
      }
    }
  })
  if (next.player.health <= 0 && next.player.alive) next = log({ ...next, player: { ...next.player, alive: false, health: 0 }, paused: true }, '主角失去行动能力。可以读档或结束本次远征。', 'danger')
  return next
}

export function retreatAfterDefeat(state: GameState): GameState {
  if (state.player.alive) return state
  if (state.mode === 'district') return retreatDistrict(state)
  const next: GameState = {
    ...state,
    mode: 'district' as GameMode,
    phase: 'return' as GamePhase,
    buildings: state.inactiveBuildings, inactiveBuildings: state.buildings,
    enemies: [],
    expedition: null,
    party: [],
    player: { ...state.player, alive: true, health: Math.max(1, Math.ceil(state.player.maxHealth * 0.25)), injury: clamp(state.player.injury + 1, 0, 3), position: { x: 835, y: 755 } },
    characters: state.characters.map(character => character.id === 'sela' || character.joined ? { ...character, active: true, position: { x: 875, y: 755 } } : character),
    paused: false,
    pausedBy: null,
    currentEvent: null,
    flags: { ...state.flags, returnPending: true },
    objective: '返回地堡查看资源和伤势',
  }
  return log(next, '远征失败，队伍撤回地堡安全点；本次远征携带物资已经丢失。', 'danger')
}

export function togglePause(state: GameState): GameState {
  if (!state.player.alive) return state
  return { ...state, paused: !state.paused, pausedBy: state.paused ? null : 'manual' }
}
export function setPausedBy(state: GameState, reason: Exclude<PauseReason, null>): GameState {
  if (state.paused && state.pausedBy === 'manual') return state
  return { ...state, paused: true, pausedBy: reason }
}
export function resumeFromPause(state: GameState, reason?: Exclude<PauseReason, null>): GameState {
  if (reason && state.pausedBy !== reason) return state
  return { ...state, paused: false, pausedBy: null }
}
export function resetGame(): GameState { return JSON.parse(JSON.stringify(initialGameState)) as GameState }
export function formatGameTime(clock: GameState['clock']): string { const h = Math.floor(clock.minuteOfDay / 60).toString().padStart(2, '0'); const m = Math.floor(clock.minuteOfDay % 60).toString().padStart(2, '0'); return `第 ${clock.day} 天 · ${h}:${m}` }
export function resourceLabel(id: ResourceId): string { return ({ food: '食物', water: '净水', fuel: '燃料', power: '电力', medicine: '药品', materials: '建材', ammunition: '弹药' })[id] }
