import {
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
  type GameState,
  type ResourceState,
} from '../domain'

export const SAVE_SCHEMA_VERSION = 1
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
  | { ok: true; savedAt: number; usedBackup: boolean }
  | { ok: false; code: 'unavailable' | 'quota' | 'serialization'; message: string }

export type LoadResult =
  | { ok: true; state: GameState; source: 'primary' | 'backup'; migrated: boolean; savedAt: number }
  | { ok: false; code: 'unavailable' | 'missing' | 'corrupt'; message: string }

const settlementKeys = ['population', 'capacity', 'morale', 'trust', 'threat', 'security'] as const
const clockKeys = ['absoluteMinutes', 'day', 'minuteOfDay', 'timeScale'] as const
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isString = (value: unknown): value is string => typeof value === 'string'
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
function isOneOf<T extends string | null>(value: unknown, values: readonly T[]): value is T {
  return (values as readonly unknown[]).includes(value)
}
const isVec2 = (value: unknown): boolean => isRecord(value) && isFiniteNumber(value.x) && isFiniteNumber(value.y)

function isResourceState(value: unknown): value is ResourceState {
  return isRecord(value) && RESOURCE_IDS.every(id => isFiniteNumber(value[id]))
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
    && Array.isArray(value.choices) && value.choices.every(isEventChoice)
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

function migrateState(value: unknown): { state: GameState; migrated: boolean } | null {
  if (!hasStateShape(value)) return null
  const raw = value as Partial<GameState>
  const state: GameState = {
    ...initialGameState,
    ...raw,
    schemaVersion: SAVE_SCHEMA_VERSION,
    contentVersion: CONTENT_VERSION,
    worldSeed: raw.worldSeed ?? initialGameState.worldSeed,
    phase: raw.phase ?? (raw.mode === 'logistics' ? 'expedition' : 'shelter'),
    prepDay: raw.prepDay ?? 0,
    money: raw.money ?? initialGameState.money,
    bunkerUpgrades: raw.bunkerUpgrades ?? { ...initialGameState.bunkerUpgrades },
    pausedBy: raw.pausedBy ?? null,
    clock: { ...initialGameState.clock, ...raw.clock },
    player: { ...initialGameState.player, ...raw.player },
    resources: { ...initialGameState.resources, ...raw.resources },
    settlement: { ...initialGameState.settlement, ...(raw.settlement ?? {}) },
    flags: { ...initialGameState.flags, ...(raw.flags ?? {}) },
    eventLog: raw.eventLog ?? initialGameState.eventLog,
    characters: raw.characters ?? initialGameState.characters,
    buildings: raw.buildings ?? initialGameState.buildings,
    party: raw.party ?? [],
    enemies: raw.enemies ?? [],
    currentEvent: raw.currentEvent ?? null,
    expedition: raw.expedition ?? null,
  }
  return { state, migrated: raw.schemaVersion !== SAVE_SCHEMA_VERSION || raw.contentVersion !== CONTENT_VERSION }
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage ?? null
  } catch {
    return null
  }
}

function parseEnvelope(raw: string | null): { envelope: SaveEnvelope; migrated: boolean } | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    const schemaVersion = parsed.schemaVersion
    const savedAt = parsed.savedAt
    if (!isFiniteNumber(schemaVersion) || !Number.isInteger(schemaVersion) || schemaVersion < 0 || schemaVersion > SAVE_SCHEMA_VERSION || !isFiniteNumber(savedAt)) return null
    if (parsed.contentVersion !== undefined && !isString(parsed.contentVersion)) return null
    const migratedState = migrateState(parsed.state)
    if (!migratedState) return null
    return { envelope: { schemaVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION, worldSeed: migratedState.state.worldSeed, savedAt, state: migratedState.state }, migrated: migratedState.migrated || schemaVersion !== SAVE_SCHEMA_VERSION || parsed.contentVersion !== CONTENT_VERSION }
  } catch {
    return null
  }
}

export function hasSave(): boolean {
  try {
    const storage = getStorage()
    if (!storage) return false
    return Boolean(parseEnvelope(storage.getItem(SAVE_KEY)) || parseEnvelope(storage.getItem(BACKUP_SAVE_KEY)))
  } catch {
    return false
  }
}

export function saveGame(state: GameState, now = Date.now()): SaveResult {
  try {
    const storage = getStorage()
    if (!storage) return { ok: false, code: 'unavailable', message: '当前环境不支持本地存档。' }
    const envelope: SaveEnvelope = { schemaVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION, worldSeed: state.worldSeed, savedAt: now, state: { ...state, schemaVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION } }
    const serialized = JSON.stringify(envelope)
    const previousRaw = storage.getItem(SAVE_KEY)
    const previous = parseEnvelope(previousRaw)
    if (previousRaw && previous) storage.setItem(BACKUP_SAVE_KEY, previousRaw)
    storage.setItem(SAVE_KEY, serialized)
    return { ok: true, savedAt: now, usedBackup: Boolean(previous) }
  } catch (error) {
    const name = error instanceof DOMException ? error.name : ''
    if (name === 'QuotaExceededError') return { ok: false, code: 'quota', message: '存档空间不足，保留了现有存档。' }
    if (name === 'SecurityError') return { ok: false, code: 'unavailable', message: '当前环境禁止访问本地存储，无法保存存档。' }
    return { ok: false, code: 'serialization', message: '存档失败，保留了现有存档。' }
  }
}

export function loadGame(): LoadResult {
  try {
    const storage = getStorage()
    if (!storage) return { ok: false, code: 'unavailable', message: '当前环境不支持读取存档。' }
    const primary = parseEnvelope(storage.getItem(SAVE_KEY))
    if (primary) return { ok: true, state: primary.envelope.state, source: 'primary', migrated: primary.migrated, savedAt: primary.envelope.savedAt }
    const backup = parseEnvelope(storage.getItem(BACKUP_SAVE_KEY))
    if (backup) return { ok: true, state: backup.envelope.state, source: 'backup', migrated: backup.migrated, savedAt: backup.envelope.savedAt }
    return { ok: false, code: storage.getItem(SAVE_KEY) || storage.getItem(BACKUP_SAVE_KEY) ? 'corrupt' : 'missing', message: storage.getItem(SAVE_KEY) || storage.getItem(BACKUP_SAVE_KEY) ? '存档文件损坏，已无法恢复。' : '没有找到存档。' }
  } catch {
    return { ok: false, code: 'unavailable', message: '当前环境无法读取本地存档。' }
  }
}

export function clearSaves(): void {
  try {
    const storage = getStorage()
    storage?.removeItem(SAVE_KEY)
    storage?.removeItem(BACKUP_SAVE_KEY)
  } catch {
    return
  }
}
