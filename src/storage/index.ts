import {
  validFinale, migrateFinale, migrateField, migrateCampEvent, payload, capacity, routes, tasks, weight,
  CREW, REPLIES, ORDERS, dutyDay, migrateShelter, arrivals, validShelterEvent,
  validBreach, NIGHT_STAGES, CARGO, districtMap, isSite, roomBounds, isUnsafe, startDisaster, near, desk,
  BUNKER_UPGRADE_IDS,
  BUILDING_KINDS,
  CHOICE_IDS,
  CONTENT_VERSION,
  CONTROLLER_KINDS,
  ENEMY_KINDS,
  EVENT_IDS,
  EXPEDITION_NODE_IDS,
  GAME_MODES,
  GAME_PHASES,
  LOG_KINDS,
  PAUSE_REASONS,
  RESOURCE_IDS,
  initialGameState,
  SAVE_SCHEMA_VERSION,
  getLocation,
  getBuildingCollisionBoxes, getMapBounds,
  setPausedBy, resumeFromPause,
  type GameState,
  type ResourceState,
} from '../domain'

export { SAVE_SCHEMA_VERSION }
export const MANUAL_SLOTS = ['slot1', 'slot2', 'slot3'] as const
export type SaveSlot = typeof MANUAL_SLOTS[number] | 'primary' | 'interrupt' | 'archiveOpen' | 'archiveClosed' | 'archiveSignal'
type EndingSlot = Extract<SaveSlot, `archive${string}`>
export type PastEnding = `${EndingSlot}.${number}`
export type ReadSlot = SaveSlot | 'backup' | PastEnding
export function pastEndings():PastEnding[] {
  const found:PastEnding[]=[]
  try {
    const storage=window.localStorage
    for(let i=0;i<storage.length;i++) {
      const name=storage.key(i)?.match(/^last-light-(archive(?:Open|Closed|Signal)\.\d+)$/)
      if(name) found.push(name[1] as PastEnding)
    }
  } catch { return [] }
  return found.sort().reverse()
}
export const INTERRUPT_KEY = 'last-light-interrupt'
export const SAVE_KEY = 'last-light-save'
export const BACKUP_SAVE_KEY = 'last-light-backup'

export type SaveEnvelope = {
  schemaVersion: number
  contentVersion: string
  worldSeed: string
  savedAt: number
  state: GameState
}

export type SaveResult =
  | { ok: true; savedAt: number; usedBackup: boolean; pastEnding?: PastEnding }
  | { ok: false; code: 'unavailable' | 'quota' | 'serialization' | 'unsafe' | 'protected' | 'confirm' | 'archive'; message: string }

export type LoadResult =
  | { ok: true; state: GameState; source: ReadSlot; message: string; migrated: boolean; savedAt: number }
  | { ok: false; code: 'unavailable' | 'missing' | 'corrupt' | 'future' | 'migration'; message: string }

const settlementKeys = ['population', 'capacity', 'morale', 'trust', 'threat', 'security'] as const
const clockKeys = ['absoluteMinutes', 'day', 'minuteOfDay', 'timeScale'] as const
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
function isOneOf<T extends string | null>(value: unknown, values: readonly T[]): value is T {
  return (values as readonly unknown[]).includes(value)
}
const isVec2 = (value: unknown): boolean => isRecord(value) && isFiniteNumber(value.x) && isFiniteNumber(value.y)

function isResourceState(value: unknown): value is ResourceState {
  return isRecord(value) && RESOURCE_IDS.every(id => isFiniteNumber(value[id]) && value[id] >= 0)
}

function isCharacterState(value: unknown): boolean {
  if (!isRecord(value)) return false
  return isString(value.id) && isString(value.name) && isString(value.role) && isVec2(value.position)
    && isFiniteNumber(value.health) && isFiniteNumber(value.maxHealth) && isFiniteNumber(value.stamina)
    && isFiniteNumber(value.cold) && isFiniteNumber(value.injury)
    && isBoolean(value.joined) && isBoolean(value.recruitable) && isOneOf(value.controller, CONTROLLER_KINDS)
    && isBoolean(value.alive) && isBoolean(value.active)
}

function isEnemyState(value: unknown): boolean {
  return isCharacterState(value) && isRecord(value) && isOneOf(value.kind, ENEMY_KINDS)
    && isFiniteNumber(value.alert) && isFiniteNumber(value.attackCooldown) && isFiniteNumber(value.speed) && isFiniteNumber(value.damage)
}

function isBuildingState(value: unknown): boolean {
  return isRecord(value) && isString(value.id) && isString(value.name) && isVec2(value.position) && isOneOf(value.kind, BUILDING_KINDS)
    && isBoolean(value.open) && isBoolean(value.looted) && isBoolean(value.repaired)
    && (value.highlighted === undefined || isBoolean(value.highlighted))
}

function isEventChoice(value: unknown): boolean {
  return isRecord(value) && isOneOf(value.id, CHOICE_IDS) && isString(value.label) && isString(value.detail)
    && (value.disabled === undefined || isBoolean(value.disabled))
}

function isActiveEvent(value: unknown): boolean {
  return isRecord(value) && isOneOf(value.id, EVENT_IDS) && isString(value.title) && isString(value.body)
    && (value.speaker === undefined || isString(value.speaker))
    && Array.isArray(value.choices) && value.choices.every(isEventChoice) && value.choices.some(c => !c.disabled)
}

function isLogEntry(value: unknown): boolean {
  return isRecord(value) && isString(value.id) && isString(value.text) && isFiniteNumber(value.time) && isOneOf(value.kind, LOG_KINDS)
}

function isBunkerUpgrades(value: unknown): boolean {
  return isRecord(value) && BUNKER_UPGRADE_IDS.every(id => isBoolean(value[id]))
}

function isSettlementStats(value: unknown): boolean {
  return isRecord(value) && settlementKeys.every(key => isFiniteNumber(value[key]))
}

function isFlags(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every(isBoolean)
}

function isExpeditionState(value: unknown): boolean {
  if (value === null) return true
  return isRecord(value) && isBoolean(value.vehicle) && isResourceState(value.carried) && isResourceState(value.loot)
    && isBoolean(value.objectiveDone) && isBoolean(value.driverRescued)
    && isOneOf(value.currentNode, EXPEDITION_NODE_IDS) && isFiniteNumber(value.startedAt)
}

function hasStateShape(value: unknown): value is GameState {
  if (!isRecord(value)) return false
  if (!isOneOf(value.mode, GAME_MODES) || !isBoolean(value.paused) || !isResourceState(value.resources)) return false
  if (!isRecord(value.clock) || !isCharacterState(value.player)) return false
  const clock = value.clock
  if (!clockKeys.every(key => isFiniteNumber(clock[key]))) return false
  if (!Array.isArray(value.characters) || !value.characters.every(isCharacterState)) return false
  if (!Array.isArray(value.buildings) || !value.buildings.every(isBuildingState)) return false
  if (!Array.isArray(value.eventLog) || !value.eventLog.every(isLogEntry)) return false
  if (!(value.phase === undefined || isOneOf(value.phase, GAME_PHASES))) return false
  if (!(value.pausedBy === undefined || isOneOf(value.pausedBy, PAUSE_REASONS))) return false
  if (!(value.bunkerUpgrades === undefined || isBunkerUpgrades(value.bunkerUpgrades))) return false
  if (!(value.settlement === undefined || isSettlementStats(value.settlement))) return false
  if (!(value.flags === undefined || isFlags(value.flags))) return false
  if (!(value.party === undefined || (Array.isArray(value.party) && value.party.every(isCharacterState)))) return false
  if (!(value.enemies === undefined || (Array.isArray(value.enemies) && value.enemies.every(isEnemyState)))) return false
  if (!(value.currentEvent === undefined || value.currentEvent === null || isActiveEvent(value.currentEvent))) return false
  if (!(value.expedition === undefined || isExpeditionState(value.expedition))) return false
  if (!(value.objective === undefined || isString(value.objective))) return false
  if (!(value.worldSeed === undefined || isString(value.worldSeed))) return false
  if (!(value.schemaVersion === undefined || (isFiniteNumber(value.schemaVersion) && value.schemaVersion <= SAVE_SCHEMA_VERSION))) return false
  if (!(value.contentVersion === undefined || isString(value.contentVersion))) return false
  if (!(value.prepDay === undefined || isFiniteNumber(value.prepDay))) return false
  if (!(value.money === undefined || isFiniteNumber(value.money))) return false
  if (!(value.vehicleHealth === undefined || isFiniteNumber(value.vehicleHealth))) return false
  if (!(value.vehicleMaxHealth === undefined || isFiniteNumber(value.vehicleMaxHealth))) return false
  if (!(value.selectedTargetId === undefined || value.selectedTargetId === null || isString(value.selectedTargetId))) return false
  if (!(value.lastReportAt === undefined || isFiniteNumber(value.lastReportAt))) return false
  if (!(value.step === undefined || isFiniteNumber(value.step))) return false
  return true
}

const slotKey = (slot: ReadSlot) => slot === 'primary' ? SAVE_KEY : slot === 'backup' ? BACKUP_SAVE_KEY :
  slot === 'interrupt' ? INTERRUPT_KEY : `last-light-${slot}`

function migrateLegacy(raw: GameState): GameState {
  const base = structuredClone(initialGameState)
  const district = raw.mode === 'district'
  const v2 = raw.schemaVersion === 2
  const merge = (map: GameState['buildings'], saved: GameState['buildings']) => map.map(template => {
    const old = saved.find(b => b.id.replace(/^settlement\./, 'district.') === template.id)
    return old ? { ...template, open: old.open, repaired: old.repaired, looted: old.looted } : template
  })
  const buildings = merge(district ? base.buildings : base.inactiveBuildings, raw.buildings)
  const inactiveBuildings = merge(district ? base.inactiveBuildings : base.buildings, v2 ? raw.inactiveBuildings : [])
  const absoluteMinutes = raw.clock.absoluteMinutes
  const day = Math.floor(absoluteMinutes / 1440)
  const minuteOfDay = absoluteMinutes - day * 1440
  const state: GameState = {
    ...base, ...raw, district:base.district, schemaVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION,
    clock: { ...raw.clock, day, minuteOfDay },
    phase: raw.phase ?? (district ? 'shelter' : 'expedition'),
    prepDay: raw.phase === 'preparation' ? day : 0,
    lastReportAt: v2 ? raw.lastReportAt : (minuteOfDay < 360 ? day - 1 : day) * 1440 + 360,
    flags: { ...base.flags, ...raw.flags }, reportStart: v2 ? raw.reportStart : { ...raw.resources },
    buildings, inactiveBuildings,
    explored: v2 ? raw.explored : buildings.filter(b => b.looted || b.kind === 'bunker').map(b => b.id),
    characters: [...raw.characters, ...base.characters.filter(c => !raw.characters.some(old => old.id === c.id))],
  }
  if (state.phase !== 'preparation' && state.phase !== 'disaster') {
    state.district.night = 'sealed'
    state.district.loss = { food:0, water:0, power:0, injury:0 }
    state.flags.gateSealed = state.flags.disasterStarted = true
  }
  if (state.flags['prepared-7']) state.flags.districtDirectory = true
  // Old saves can be inside the new walls or just inside the old bunker collision margin.
  const { x, y } = state.player.position
  if (district && (x < getMapBounds(state.mode).x || getBuildingCollisionBoxes(state).some(b =>
    x > b.x - 18 && x < b.x + b.width + 18 && y > b.y - 18 && y < b.y + b.height + 18
  ))) state.player = { ...state.player, position: { ...base.player.position } }
  return state.phase === 'disaster' ? startDisaster(state) : state
}

function validDistrict(s: GameState) {
  const d = s.district
  const unique = (xs: unknown[]) => Array.isArray(xs) && new Set(xs).size === xs.length
  const count = (v:number) => Number.isSafeInteger(v) && v >= 0
  if (!d || !isOneOf(d.night, NIGHT_STAGES) || !unique(d.searched) || !d.searched.every(isSite) ||
      !unique(d.taken) || !d.taken.every(id => d.searched.includes(id)) ||
      !unique(d.roads) || !d.roads.every(id => districtMap.roads.some(r => r.id === id)) ||
      !count(d.medicineUsed) || !d.bag || !CARGO.every(id => count(d.bag[id]))) return false
  const {x,y} = s.player.position
  if (d.room !== null && (s.mode !== 'district' || !(isSite(d.room) || d.room === 'bridge' || d.room === 'passage') ||
    x < roomBounds.x || x > roomBounds.right || y < roomBounds.y || y > roomBounds.bottom)) return false
  if (d.searchUntil !== null && (!isSite(d.room) || !near(s.player.position,desk) || d.searched.includes(d.room) ||
    !isFiniteNumber(d.searchUntil) || d.searchUntil <= s.clock.absoluteMinutes || d.searchUntil > s.clock.absoluteMinutes+20)) return false
  if (d.calledAt !== null && (!isFiniteNumber(d.calledAt) || d.calledAt < 0 || d.calledAt > s.clock.absoluteMinutes)) return false
  if (d.night === 'before') return s.phase === 'preparation' && !s.flags.disasterStarted && !s.flags.gateSealed &&
    d.loss === null && d.calledAt === null
  if (!s.flags.disasterStarted || !d.loss || ![d.loss.food,d.loss.water,d.loss.power,d.loss.injury].every(count)) return false
  if (d.night === 'sealed') return !!s.flags.gateSealed && s.phase !== 'preparation' && s.phase !== 'disaster'
  const sela = s.characters.find(c => c.id === 'sela')
  if (!sela || (d.night === 'outside' && sela.active) ||
      (d.night !== 'outside' && d.night !== 'returning' && !sela.active)) return false
  if (s.flags.gateSealed || s.phase !== 'disaster' || s.clock.day < 0 || d.searchUntil !== null || (d.calledAt === null) !== (d.night === 'outside')) return false
  if (s.currentEvent && (s.currentEvent.id !== 'disaster.day0' || d.night !== 'outside')) return false
  return d.room === (d.night === 'passage' ? 'passage' : d.night === 'seal' ? 'bunker' : null)
}

function validShelter(s:GameState) {
  const h=s.shelter, day=dutyDay(s), f=s.flags
  const nonnegative=(v:unknown)=>isFiniteNumber(v) && v>=0
  const flows=(r:unknown)=>isRecord(r) && Object.keys(initialGameState.shelter.rates).every(k=>nonnegative(r[k]))
  if(!h || !isOneOf(h.response,REPLIES) || !isOneOf(h.order,ORDERS) || !isOneOf(h.companion,['sela','eve']) ||
    !flows(h.rates) || !h.needs || ![h.needs.hunger,h.needs.thirst,h.needs.fatigue,h.needs.stress].every(v=>nonnegative(v)&&v<=100) ||
    !h.history || !CREW.every(id=>Array.isArray(h.history[id]) && h.history[id].every(isString)) ||
    !(h.lastGuard===null || (Number.isInteger(h.lastGuard) && h.lastGuard<=day))) return false
  if(!Array.isArray(h.reports) || h.reports.length>7 || !h.reports.every((r,i)=>flows(r) && isString(r.text) &&
    nonnegative(r.medicine) && Number.isInteger(r.day) && r.day<=day && (!i || r.day<h.reports[i-1].day) &&
    Array.isArray(r.notes) && r.notes.every(isString))) return false
  if(!Array.isArray(h.patients) || h.patients.length!==((f.eveContact || arrivals(s))?2:0) ||
    !h.patients.every(p=>p && Number.isInteger(p.injury) && p.injury>=0 && p.injury<=3 &&
      (p.treatedAt===null || (Number.isInteger(p.treatedAt) && p.treatedAt<=day)))) return false
  if([f.eveAccepted,f.eveRefused,f.eveAided,f.eveOutside].filter(Boolean).length!==Number(!!f.eveContact) ||
    (f.eveContact && !f.shelterSettled) || (h.companion==='eve' && !f.eveAccepted) ||
    (f.camped && (!f.eveAccepted || s.settlement.capacity<5)) ||
    (f.eveAccepted && s.settlement.population<5) || (f.linFound && f.linDeclined) || (f.xuFound && f.xuDeclined) ||
    s.party.length>1 || s.party.some(c=>c.id!==h.companion)) return false
  for (const [id,joined] of [['eve',f.eveAccepted],['lin_zhixia',f.linFound],['xu_xingyao',f.xuFound]] as const) {
    if (s.characters.find(c=>c.id===id)?.joined!==!!joined) return false
  }
  return validShelterEvent(s)
}

function validField(s:GameState) {
  const f=s.field,e=s.expedition
  const nonnegative=(n:unknown)=>isFiniteNumber(n)&&n>=0
  const region=(v:string):v is keyof typeof routes=>Object.hasOwnProperty.call(routes,v)
  const enemy=(v:GameState['enemies'][number])=>isEnemyState(v) && v.health>0 && v.health<=v.maxHealth &&
    (v.facing===undefined||isVec2(v.facing)) &&
    (!v.aim || (isVec2(v.aim) && isBoolean(v.aimBuddy) && nonnegative(v.windup))) &&
    [v.windup,v.weak,v.hit].every(n=>n===undefined||nonnegative(n))
  if(!f || !Array.isArray(f.cleared) || new Set(f.cleared).size!==f.cleared.length ||
    !f.cleared.every(id=>isOneOf(id,EXPEDITION_NODE_IDS)&&!id.endsWith('.entrance')&&!id.endsWith('.exit')) ||
    !Array.isArray(f.broken)||!f.broken.every(isString)||!isRecord(f.remaining)||
    !Object.entries(f.remaining).every(([mode,r])=>region(mode)&&Array.isArray(r.foes)&&r.foes.every(enemy)&&
      nonnegative(r.breach) && (!r.breach || validBreach(s,
        routes[mode].find(b=>b.kind!=='entrance' && !f.cleared.includes(b.id))?.id,r.breach))&&(r.foes.length||r.breach)) ||
    !isBoolean(f.delay)|| !nonnegative(f.breach)||(f.breach && !validBreach(s,e?.currentNode,f.breach)) ||
    !isBoolean(f.pursuit)||![f.noise,f.decay,f.cooldown,f.support,f.moving,f.down,f.companionDown,f.flash,f.hurt,f.muzzle,f.trips].every(nonnegative)||
    f.noise>3 || !Number.isInteger(f.trips) || !(f.target===null||isVec2(f.target))) return false
  if(!Array.isArray(f.receipts)||f.receipts.length>12||!f.receipts.every((r,i)=>region(r.region)&&
    r.trip===f.trips-Number(!!e)-i && r.trip>0 && isString(r.summary) && isBoolean(r.signed) &&
    r.signed===!!(i||!s.flags.returnPending) && isOneOf(r.result,['撤离','败退','撤退']) &&
    isResourceState(r.cargo)&&isResourceState(r.loot)&&weight(r.cargo)<=32.0001 && nonnegative(r.minutes) &&
    RESOURCE_IDS.every(k=>r.loot[k]<=r.cargo[k]))) return false
  if((s.phase==='return')!==s.flags.returnPending || (f.trips>Number(!!e) && !f.receipts.length)) return false
  if(s.flags.tracking && (e?.currentNode!=='region.logistics.exit'||s.flags.trackerRemoved)) return false
  if(s.finale.live) {
    const buddy=s.party[0],task=f.task
    return !e && !!buddy && buddy.joined && s.characters.some(c=>c.id===buddy.id && c.health===buddy.health &&
      c.injury===buddy.injury && c.position.x===buddy.position.x && c.position.y===buddy.position.y) &&
      s.enemies.every(enemy) && s.player.alive && !!(s.player.health||f.down) &&
      (!task || (isFiniteNumber(task.left) && task.left>0 && task.left<=7 &&
      (task.id!=='assist'||!!f.down) && (task.id!=='revive'||!!f.companionDown)))
  }
  if(!e) return f.task===null && !f.down && !f.companionDown
  if(s.party.some(a=>a.health<0 || a.health>a.maxHealth || !s.characters.some(c=>c.id===a.id && c.health===a.health &&
    c.injury===a.injury && c.position.x===a.position.x && c.position.y===a.position.y))) return false
  if(!f.trips||s.mode==='district'||s.district.room||!s.enemies.every(enemy) || payload(e)>capacity(e.vehicle)+.0001 ||
    e.startedAt>s.clock.absoluteMinutes || (s.currentEvent && (s.enemies.length || f.task)) ||
    s.player.health<0 || s.player.health>s.player.maxHealth || (f.companionDown && !s.party.length)) return false
  const list=routes[s.mode]
  if(!list.some(b=>b.id===e.currentNode) || s.buildings.some(b=>b.looted!==f.cleared.includes(b.id))) return false
  if(!e.currentNode.endsWith('.entrance') && list.find(b=>b.kind!=='entrance'&&!f.cleared.includes(b.id))?.id!==e.currentNode) return false
  if(f.task!==null) {
    if(!f.task||!Object.hasOwnProperty.call(tasks,f.task.id)||!isFiniteNumber(f.task.left)||f.task.left<=0||f.task.left>8) return false
    const job=f.task.id
    if(job==='assist'&&!f.down || job==='revive'&&!f.companionDown) return false
    const site={repair:'region.relay.mast',scan:'region.lab.archive',salvage:'region.logistics.exit',trail:'region.logistics.exit'} as const
    if(job in site && (s.enemies.length||site[job as keyof typeof site]!==e.currentNode||
      !near(s.player.position,job==='trail'?{x:900,y:380}:list.find(b=>b.id===e.currentNode)!.position,82)||
      job==='salvage'&&s.flags.extraCache||job==='trail'&&!s.flags.tracking)) return false
  }
  return true
}

function validWorld(s: GameState) {
  if (!Object.keys(initialGameState).every(key => Object.prototype.hasOwnProperty.call(s, key))) return false
  if (!validFinale(s) || !validField(s) || !validShelter(s) || !validDistrict(s) || !isResourceState(s.reportStart) || !Array.isArray(s.explored) || !s.explored.every(isString) ||
      !Array.isArray(s.inactiveBuildings) || !s.inactiveBuildings.every(isBuildingState)) return false
  if (!Object.keys(initialGameState.flags).every(key => typeof s.flags[key] === 'boolean')) return false
  const { absoluteMinutes, day, minuteOfDay, timeScale } = s.clock
  if (day !== Math.floor(absoluteMinutes / 1440) || minuteOfDay !== absoluteMinutes - day * 1440 ||
      timeScale <= 0 || timeScale > 60 || s.lastReportAt > absoluteMinutes || !s.worldSeed) return false
  if (s.phase === 'preparation' && (s.prepDay !== day || day < -7 || day > -1)) return false
  const away = s.mode !== 'district'
  if (away !== !!s.expedition || away !== (s.phase === 'expedition')) return false
  const district = away ? s.inactiveBuildings : s.buildings
  const logistics = away ? s.buildings : s.inactiveBuildings
  if (![district, logistics].every((list, i) => {
    const map = i ? routes[s.mode==='district'?'logistics':s.mode] : initialGameState.buildings
    return list.length === map.length && map.every(b => list.some(item => item.id === b.id && item.kind === b.kind))
  })) return false
  if (!initialGameState.characters.every(actor => s.characters.some(c => c.id === actor.id))) return false
  if (s.flags.porterHome && !s.flags.porterSaved) return false
  if (s.flags.porterSaved && !district.some(b => b.kind === 'pharmacy' && b.looted)) return false
  if (s.currentEvent?.id.startsWith('region.')) {
    const node = s.expedition?.currentNode
    if (!node || s.currentEvent.id !== (node === 'region.logistics.tollgate' ? 'region.logistics' : node)) return false
  }
  return true
}

// Early v4 saves predate the four one-off cost counters. Accept only the uniform
// old shape across the whole ledger, never a partial or mixed set of counters.
function migrateLedger(s:GameState):GameState {
  const h=s.shelter
  const counters={aidFood:0,aidWater:0,installation:0,transit:0}
  if(![h.rates,...h.reports].every(row=>Object.keys(counters).every(k=>!(k in row)))) return s
  return {...s,flags:{...s.flags,legacyLedger:true},shelter:{...h,rates:Object.assign({},counters,h.rates),
    reports:h.reports.map(r=>Object.assign({},counters,r))}}
}

type Failure = Extract<LoadResult, { ok: false }>
function failure(code: Failure['code'], message: string): Failure { return { ok: false, code, message } }

function parse(raw: string | null, source: ReadSlot, intent:'read'|'write'='read'): LoadResult {
  if (raw === null) return failure('missing', '空槽位')
  const corrupt = failure('corrupt', source === 'backup' ? '备份损坏' : source === 'interrupt' ? '中断快照损坏' : '存档损坏')
  let invalid = corrupt
  try {
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data) || !isFiniteNumber(data.schemaVersion) || !Number.isInteger(data.schemaVersion) || data.schemaVersion < 0) return corrupt
    const version = data.schemaVersion
    const state = data.state
    const legacy = version < SAVE_SCHEMA_VERSION
    const refresh = version === 6 && (data.contentVersion === '0.6.0' ||
      (isRecord(state) && state.contentVersion === '0.6.0'))
    invalid = legacy || refresh ? failure('migration', '旧档迁移失败，已保留原档') : corrupt
    if (version > SAVE_SCHEMA_VERSION || (isRecord(state) && isFiniteNumber(state.schemaVersion) && state.schemaVersion > SAVE_SCHEMA_VERSION))
      return failure('future', '存档版本更高，已保留原档')
    const versions = [data.contentVersion, isRecord(state) ? state.contentVersion : undefined]
    if (versions.some(v => isString(v) && v !== CONTENT_VERSION && v !== '0.1.0' && v !== '0.2.0' && v !== '0.3.0' && v !== '0.4.0' && v !== '0.5.0' && v !== '0.6.0'))
      return failure('future', '未知内容版本，已保留原档')
    if (!isFiniteNumber(data.savedAt) || !hasStateShape(state) ||
        versions.some(v => v !== undefined && !isString(v)) ||
        (state.schemaVersion !== undefined && state.schemaVersion !== version)) return invalid
    if (version === 1 && (!state.buildings.length || !state.characters.length || !state.phase || !state.flags)) return invalid
    if (version === 2) {
      if (state.schemaVersion !== 2 || data.worldSeed !== state.worldSeed || versions.some(v => v !== '0.2.0') ||
          !Object.keys(initialGameState).every(k => k === 'finale' || k === 'field' || k === 'district' || k === 'shelter' || Object.hasOwnProperty.call(state,k)) ||
          !Array.isArray(state.inactiveBuildings) || !state.inactiveBuildings.every(isBuildingState)) return invalid
      const active = state.mode === 'district'
      const city = active ? state.buildings : state.inactiveBuildings
      const region = active ? state.inactiveBuildings : state.buildings
      if (city.length !== 9 || !initialGameState.buildings.filter(b => !['tower','property','water','substation'].includes(b.kind))
        .every(b => city.some(old => old.id === b.id && old.kind === b.kind)) ||
        !initialGameState.inactiveBuildings.every(b => region.some(old => old.id === b.id && old.kind === b.kind))) return invalid
    }
    if (!legacy && (state.schemaVersion !== version || data.worldSeed !== state.worldSeed ||
        versions.some(v => v !== (refresh ? '0.6.0' : CONTENT_VERSION)))) return invalid
    if (version===3 && (state.schemaVersion!==3 || versions.some(v=>v!=='0.3.0') || data.worldSeed!==state.worldSeed ||
        !Object.keys(initialGameState).every(k=>k==='finale'||k==='field'||k==='shelter' || Object.hasOwnProperty.call(state,k)) ||
        !validDistrict(state))) return invalid
    if (version===4 && (state.schemaVersion!==4 || data.worldSeed!==state.worldSeed ||
        versions.some(v=>v!=='0.4.0') || !Object.keys(initialGameState).every(k=>k==='finale'||k==='field'||Object.hasOwnProperty.call(state,k)))) return invalid
    if(version===5 && (state.schemaVersion!==5 || data.worldSeed!==state.worldSeed ||
        versions.some(v=>v!=='0.5.0') || !Object.keys(initialGameState).every(k=>k==='finale'||Object.hasOwnProperty.call(state,k)))) return invalid
    if(version<5 && !['district','logistics'].includes(state.mode)) return invalid
    const upgraded={...state,schemaVersion:SAVE_SCHEMA_VERSION,contentVersion:CONTENT_VERSION}
    const loaded=refresh ? upgraded : !legacy ? state : migrateFinale(version===5 ? upgraded : migrateField(version===4 ? migrateLedger(upgraded) :
      migrateShelter(version===3 ? upgraded : migrateLegacy(state))))
    const world=version===6 && intent==='read' ? migrateCampEvent(loaded) : loaded
    if (!validWorld(world)) return invalid
    if (source.startsWith('archive') && (!world.flags.completed ||
        source.startsWith('archiveOpen')!==!!world.flags.settlementEntryOpen ||
        source.startsWith('archiveClosed')!==!!world.flags.settlementEntryClosed)) return invalid
    const message = [source === 'interrupt' ? '已恢复中断快照' : source === 'backup' ? '已从备份恢复' : '已读取存档',
      world!==loaded ? '已按塞拉当前状态更新营地选项' : '',
      refresh ? `内容已更新 0.6.0 → ${CONTENT_VERSION}` : legacy ? `旧档已迁移 v${version} → v${SAVE_SCHEMA_VERSION}` : '', world.flags.legacyLedger?'旧账缺少一次性支出明细':'',getLocation(world)].filter(Boolean).join(' · ')
    return { ok: true, source, state: world, savedAt: data.savedAt, migrated: legacy || refresh || world!==loaded, message }
  } catch {
    return invalid
  }
}

export function readSlot(slot: ReadSlot): LoadResult {
  try { return parse(window.localStorage.getItem(slotKey(slot)), slot) }
  catch { return failure('unavailable', '当前环境无法读取本地存档') }
}

export function loadGame(): LoadResult {
  const primary = readSlot('primary')
  const backup = readSlot('backup')
  if (primary.ok) return !backup.ok && backup.code !== 'missing'
    ? { ...primary, message: `${primary.message} · 上一备份不可用（${backup.message}）` } : primary
  if (backup.ok) return { ...backup, message: `${primary.message} · ${backup.message}` }
  if (primary.code === 'missing') return backup
  return backup.code === 'missing' ? primary : { ...primary, message: `${primary.message} · ${backup.message}` }
}

export function continueGame(): LoadResult {
  const snapshot = readSlot('interrupt')
  const safe = loadGame()
  if (snapshot.ok && (!safe.ok || snapshot.savedAt > safe.savedAt ||
      (snapshot.savedAt === safe.savedAt && snapshot.state.worldSeed===safe.state.worldSeed && isUnsafe(snapshot.state)))) return snapshot
  if (!snapshot.ok && snapshot.code !== 'missing') {
    if (!safe.ok) return { ...snapshot, message: `${snapshot.message} · ${safe.message}` }
    return { ...safe, message: `${snapshot.message} · 回退至${safe.message}` }
  }
  return safe
}

export function hasSave() { return continueGame().ok }

function endingSlot(state:GameState):EndingSlot {
  return state.flags.settlementEntryOpen ? 'archiveOpen' : state.flags.settlementEntryClosed ? 'archiveClosed' : 'archiveSignal'
}

function freePastSlot(storage:Storage, slot:EndingSlot, savedAt:number):PastEnding {
  let stamp=Number.isSafeInteger(savedAt) && savedAt>=0 && savedAt<1e15 ? savedAt : 0
  while(storage.getItem(slotKey(`${slot}.${stamp}`))!==null) stamp++
  return `${slot}.${stamp}`
}

// A resumed autosave may be the only surviving copy of the ending.
export function archiveEnding(state:GameState, now=Date.now()):SaveResult {
  return saveGame(resumeFromPause(state),now,endingSlot(state))
}

export function saveGame(state: GameState, now = Date.now(), slot: SaveSlot = 'primary', overwrite = false): SaveResult {
  if (slot !== 'interrupt' && isUnsafe(state))
    return { ok: false, code: 'unsafe', message: '危险中只能保存中断快照' }
  try {
    const storage = window.localStorage
    const key = slotKey(slot)
    const raw = storage.getItem(key)
    const previous = parse(raw, slot)
    const auto = slot === 'primary'
    const backupRaw = auto ? storage.getItem(BACKUP_SAVE_KEY) : null
    const backup = parse(backupRaw, 'backup')
    const archive=slot==='archiveOpen'||slot==='archiveClosed'||slot==='archiveSignal'
    if (!archive && [previous, backup].some(result => !result.ok && (result.code === 'migration' || result.code === 'future')))
      return { ok: false, code: 'protected', message: '旧档迁移失败或版本过高，禁止覆盖。请使用其他手动槽。' }
    if (auto && !previous.ok && previous.code === 'corrupt' && !backup.ok && !overwrite)
      return { ok: false, code: 'protected', message: '自动档损坏且无有效备份，请另存到手动槽。' }
    if (MANUAL_SLOTS.some(id => id === slot) && raw !== null && !overwrite)
      return { ok: false, code: 'confirm', message: '请确认覆盖这个槽位' }
    const envelope: SaveEnvelope = { schemaVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION,
      worldSeed: state.worldSeed, savedAt: now, state: slot === 'interrupt' ? setPausedBy(state, 'visibility') : state }
    const serialized = JSON.stringify(envelope)
    const check = parse(serialized, slot, 'write')
    if (!check.ok) return { ok: false, code: 'serialization', message: `保存失败 · ${check.message}` }
    let created:string|undefined
    let pastEnding:PastEnding|undefined
    if(archive) {
      if(previous.ok && previous.state.worldSeed===state.worldSeed)
        return {ok:true,savedAt:previous.savedAt,usedBackup:false}
      for(const name of pastEndings()) {
        if(!name.startsWith(slot+'.')) continue
        const old=readSlot(name)
        if(old.ok && old.state.worldSeed===state.worldSeed) return {ok:true,savedAt:old.savedAt,usedBackup:false,pastEnding:name}
      }
      // An unreadable named slot is never overwritten, even for a future version.
      if(raw!==null && !previous.ok) {
        const name=freePastSlot(storage,slot,now)
        storage.setItem(slotKey(name),serialized)
        return {ok:true,savedAt:now,usedBackup:false,pastEnding:name}
      }
      if(previous.ok && raw) {
        created=slotKey(freePastSlot(storage,slot,previous.savedAt))
        storage.setItem(created,raw)
      }
    } else if(auto || slot==='interrupt') {
      // Protect completed runs even when starting on the title screen without loading them.
      const sources=auto ? [previous,backup] : [previous]
      if(auto && overwrite) sources.push(readSlot('interrupt'))
      for(const old of sources) {
        if(!old.ok || !old.state.flags.completed || (state.flags.completed &&
          old.state.worldSeed===state.worldSeed && endingSlot(old.state)===endingSlot(state))) continue
        const kept=archiveEnding(old.state,now)
        if(!kept.ok) return {ok:false,code:'archive',message:'通关档未保留，已停止覆盖。'+kept.message}
        if(kept.pastEnding) pastEnding=kept.pastEnding
      }
    }
    const rotate = auto && previous.ok && raw !== null
    if (rotate) storage.setItem(BACKUP_SAVE_KEY, raw)
    try { storage.setItem(key, serialized) }
    catch (error) {
      if(created) storage.removeItem(created)
      if (rotate) {
        if (backupRaw === null) storage.removeItem(BACKUP_SAVE_KEY)
        else storage.setItem(BACKUP_SAVE_KEY, backupRaw)
      }
      throw error
    }
    return { ok: true, savedAt: now, usedBackup: rotate, ...(pastEnding && {pastEnding}) }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError')
      return { ok: false, code: 'quota', message: '存档空间不足，保留了现有存档。' }
    return { ok: false, code: 'unavailable', message: '无法写入本地存储，保留了现有存档。' }
  }
}
