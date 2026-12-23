import { finishFirstChapter, evacuate, meetEve, waitDawn } from './night-route'
import { createWorldSnapshot, getNearbyInteractions, interact, chooseEvent, resetGame, stepSimulation, retreatAfterDefeat, togglePause, type GameState } from '../src/domain'
import { BACKUP_SAVE_KEY, SAVE_KEY, SAVE_SCHEMA_VERSION, hasSave, loadGame, saveGame } from '../src/storage'

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function at(state: GameState, x: number, y: number): GameState {
  return { ...state, player: { ...state.player, position: { x, y } } }
}

function chooseFirst(state: GameState): GameState {
  const choice = state.currentEvent?.choices.find(item => !item.disabled)
  assert(choice, 'expected an enabled event choice')
  return chooseEvent(state, choice.id)
}

let state = resetGame()
assert(state.phase === 'preparation' && state.prepDay === -7, 'new game must start at preparation day -7')
state = interact(state, 'district.bunker')
assert(state.currentEvent?.id === 'prep.day7', 'bunker must open day -7 preparation event')
const pausedEvent = { ...state, paused: true, pausedBy: 'manual' as const }
assert(chooseEvent(pausedEvent, 'prep7.inspect_bunker') === pausedEvent, 'paused game must ignore event choices')
for (let index = 0; index < 7; index += 1) {
  if (!state.currentEvent) state = interact(state, 'district.bunker')
  state = chooseFirst(state)
  state = chooseEvent(interact(state, 'district.bunker'), 'prep.rest')
  if (index === 6) state = evacuate(state)
  if (state.prepDay < -1) state = interact(state, 'district.bunker')
}
assert(state.phase === 'shelter', 'preparation must transition to shelter after disaster')
state = interact(state, 'district.bunker')
assert(state.currentEvent?.id === 'shelter.day1', 'shelter settlement must be reachable')
const shelterEventState = state
const organized = chooseEvent(shelterEventState, 'shelter1.organize_supplies')
assert(organized.flags.signal && organized.flags.shelterSettled, 'organize supplies must reveal signal after shelter settlement')
assert(interact(at(organized, 1225, 270), 'district.hospital').currentEvent?.id === 'crew.lin', 'hospital offers the doctor, not early Eve')
assert(meetEve(organized).currentEvent?.id==='eve.contact','day three brings Eve to the gate')
state = chooseEvent(state, 'shelter1.check_radio')
assert(state.flags.signal, 'radio settlement must reveal signal')

let early = resetGame()
early = interact(at(early, 835, 650), 'district.bunker')
early = chooseEvent(early, 'prep7.visit_cafe')
assert(early.flags.signal && early.phase === 'preparation', 'cafe visit must reveal signal during preparation')
assert(interact(at(early, 1525, 110), 'district.highway_checkpoint').currentEvent === null, 'preparation checkpoint must not open expedition')
assert(interact(at({ ...early, phase: 'shelter' }, 1525, 110), 'district.highway_checkpoint').currentEvent === null, 'shelter checkpoint must require settlement')
assert(interact(at(organized, 1525, 110), 'district.highway_checkpoint').currentEvent === null, 'checkpoint must require eve contact before expedition')

const mockStorage = new Map<string, string>()
let failSetItemKey: string | null = null
const baseWindow: { localStorage: Storage } = {
  localStorage: {
    getItem: key => mockStorage.get(key) ?? null,
    setItem: (key, value) => {
      if (key === failSetItemKey) throw new DOMException('Quota exceeded', 'QuotaExceededError')
      mockStorage.set(key, value)
    },
    removeItem: key => { mockStorage.delete(key) },
    clear: () => mockStorage.clear(),
    key: index => [...mockStorage.keys()][index] ?? null,
    get length() { return mockStorage.size },
  },
}
Object.defineProperty(globalThis, 'window', { configurable: true, value: baseWindow })
const saved = saveGame(state, 1234)
assert(saved.ok, 'versioned save must succeed with local storage')
assert(mockStorage.has(SAVE_KEY) && !mockStorage.has(BACKUP_SAVE_KEY), 'first save must write primary only')
const loaded = loadGame()
assert(loaded.ok && loaded.state.phase === 'shelter' && loaded.savedAt === 1234, 'saved state must round-trip with envelope metadata')
mockStorage.set(SAVE_KEY, '{broken')
const corrupt = loadGame()
assert(!corrupt.ok && corrupt.code === 'corrupt', 'corrupt primary without backup must be reported')

mockStorage.delete(SAVE_KEY)
const firstBackupableSave = saveGame(state, 1235)
const backupSave = saveGame(state, 1236)
assert(firstBackupableSave.ok && backupSave.ok && mockStorage.has(BACKUP_SAVE_KEY), 'second save must retain a backup envelope')
mockStorage.set(SAVE_KEY, '{broken again')
const restored = loadGame()
assert(restored.ok && restored.source === 'backup' && restored.savedAt === 1235, 'corrupt primary must restore the last valid backup')

const backupRaw = mockStorage.get(BACKUP_SAVE_KEY)
assert(backupRaw, 'backup envelope must exist for malformed save tests')
const mutateEnvelope = (mutate: (state: Record<string, unknown>) => void): string => {
  const envelope = JSON.parse(backupRaw) as { state: Record<string, unknown> }
  mutate(envelope.state)
  return JSON.stringify(envelope)
}
const restoredBackupRaw = mockStorage.get(BACKUP_SAVE_KEY)
failSetItemKey = SAVE_KEY
const failedSaveAfterRestore = saveGame(state, 1237)
failSetItemKey = null
assert(!failedSaveAfterRestore.ok && failedSaveAfterRestore.code === 'quota', 'failed save after backup recovery must report quota failure')
assert(mockStorage.get(BACKUP_SAVE_KEY) === restoredBackupRaw && mockStorage.get(SAVE_KEY) === '{broken again', 'failed save after backup recovery must preserve the valid backup and corrupt primary')
const stillRecoverable = loadGame()
assert(stillRecoverable.ok && stillRecoverable.source === 'backup' && stillRecoverable.savedAt === 1235, 'valid backup must remain loadable after failed save')
const repaired = saveGame(state, 1238)
assert(repaired.ok && repaired.usedBackup === false, 'saving over corrupt primary must succeed without rotating it into backup')
assert(mockStorage.get(BACKUP_SAVE_KEY) === restoredBackupRaw, 'successful save over corrupt primary must preserve the valid backup')
const repairedLoad = loadGame()
assert(repairedLoad.ok && repairedLoad.source === 'primary' && repairedLoad.savedAt === 1238, 'successful save over corrupt primary must repair the primary save')
const futureSchema = JSON.parse(backupRaw) as Record<string, unknown>
futureSchema.schemaVersion = SAVE_SCHEMA_VERSION + 1
mockStorage.set(SAVE_KEY, JSON.stringify(futureSchema))
const futureLoad = loadGame()
assert(futureLoad.ok && futureLoad.source === 'backup' && futureLoad.savedAt === 1235, 'future schema primary must fall back to backup')

const malformedCases: [string, (input: Record<string, unknown>) => void][] = [
  ['mode', input => { input.mode = 'unknown' }],
  ['phase', input => { input.phase = 'unknown' }],
  ['characters', input => { input.characters = [{ id: 'bad' }] }],
  ['buildings', input => { input.buildings = [{ id: 'bad' }] }],
  ['settlement', input => { input.settlement = { population: 1, capacity: 2, morale: 'bad', trust: 0, threat: 0, security: 0 } }],
  ['flags', input => { input.flags = { signal: 'yes' } }],
  ['bunkerUpgrades', input => { input.bunkerUpgrades = { medical: 'yes', workshop: false, water: false, gate: false } }],
  ['currentEvent.id', input => { input.currentEvent = { id: 'unknown.event', title: 't', body: 'b', choices: [{ id: 'eve.refuse', label: 'l', detail: 'd' }] } }],
  ['currentEvent.choices.id', input => { input.currentEvent = { id: 'eve.contact', title: 't', body: 'b', choices: [{ id: 'unknown.choice', label: 'l', detail: 'd' }] } }],
  ['expedition.currentNode', input => { input.expedition = { vehicle: false, carried: { food: 0, water: 0, fuel: 0, power: 0, medicine: 0, materials: 0, ammunition: 0 }, loot: { food: 0, water: 0, fuel: 0, power: 0, medicine: 0, materials: 0, ammunition: 0 }, objectiveDone: false, driverRescued: false, currentNode: 'region.logistics.unknown', startedAt: 0 } }],
]
for (const [name, corrupt] of malformedCases) {
  mockStorage.set(SAVE_KEY, mutateEnvelope(corrupt))
  const result = loadGame()
  assert(result.ok && result.source === 'backup' && result.savedAt === 1235, `malformed ${name} primary must fall back to backup`)
}
mockStorage.delete(BACKUP_SAVE_KEY)
mockStorage.set(SAVE_KEY, mutateEnvelope(input => { input.mode = 'unknown' }))
const malformed = loadGame()
assert(!malformed.ok && malformed.code === 'corrupt', 'malformed primary without backup must report corrupt')

const originalLocalStorage = baseWindow.localStorage
Object.defineProperty(baseWindow, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError') } })
assert(hasSave() === false, 'blocked storage must report no save instead of throwing')
const blockedLoad = loadGame()
assert(!blockedLoad.ok && blockedLoad.code === 'unavailable', 'blocked storage load must report unavailable')
const blockedSave = saveGame(state, 1300)
assert(!blockedSave.ok && blockedSave.code === 'unavailable', 'blocked storage save must report unavailable')
Object.defineProperty(baseWindow, 'localStorage', { configurable: true, value: originalLocalStorage })

mockStorage.clear()
let flow = resetGame()
const bunker = { x: 835, y: 650 }
flow = at(flow, bunker.x, 712)
for (let index = 0; index < 7; index += 1) {
  if (!flow.currentEvent) flow = interact(flow, 'district.bunker')
  const choice = flow.currentEvent?.choices.find(item => !item.disabled)
  assert(choice, `preparation day ${flow.prepDay} must have an enabled choice`)
  if (flow.prepDay === -2) flow = chooseEvent(flow, 'prep2.defer_vehicle')
  else flow = chooseEvent(flow, choice.id)
  flow = chooseEvent(interact(flow, 'district.bunker'), 'prep.rest')
  if (index === 6) flow = evacuate(flow)
}
flow = interact(at(flow, bunker.x, bunker.y + 50), 'district.bunker')
flow = chooseEvent(flow, 'shelter1.check_radio')
flow = chooseEvent(interact(waitDawn(flow),'district.bunker'),'signal.repair')
flow = interact(waitDawn(flow),'district.bunker')
flow = chooseEvent(flow, 'eve.limited_aid')
flow = waitDawn(flow)
flow = interact(at(flow, 1525, 110), 'district.highway_checkpoint')
flow = chooseEvent(flow, 'expedition.prepare.logistics')
assert(flow.mode === 'logistics' && flow.expedition?.vehicle && flow.expedition.currentNode === 'region.logistics.entrance', 'vehicle expedition must enter logistics at the entrance')
const logisticsSnapshot = createWorldSnapshot(flow)
const partyIds = flow.party.map(member => member.id).sort().join(',')
assert(logisticsSnapshot.actors.map(actor => actor.id).sort().join(',') === partyIds, 'logistics snapshot must project only expedition party members')
assert(!logisticsSnapshot.actors.some(actor => actor.id === 'martha_cafe'), 'logistics snapshot must exclude non-party district characters')
assert(!getNearbyInteractions(at(flow, 1190, 525)).some(item => item.id === 'martha_cafe'), 'logistics mode must not expose district character interactions')
const logisticsSaved = saveGame(flow, 1240)
assert(logisticsSaved.ok, 'logistics save must succeed')
const logisticsLoaded = loadGame()
assert(logisticsLoaded.ok && logisticsLoaded.state.mode === 'logistics' && logisticsLoaded.state.phase === 'expedition', 'logistics save must round-trip mode and phase')
assert(logisticsLoaded.state.expedition?.currentNode === flow.expedition?.currentNode, 'logistics save must round-trip expedition node')
assert(logisticsLoaded.state.buildings.map(building => building.id).join(',') === flow.buildings.map(building => building.id).join(','), 'logistics save must round-trip logistics buildings')
flow = interact(at(flow, 90, 420), 'region.logistics.entrance')
flow = chooseEvent(interact(at(flow, 170, 420), 'region.logistics.tollgate'), 'region.logistics.tollgate.clear_road')
flow = chooseEvent(interact(at(flow, 500, 220), 'region.logistics.warehouse'), 'region.logistics.warehouse.stealth')
flow = chooseEvent(interact(at(flow, 500, 700), 'region.logistics.workshop'), 'region.logistics.workshop.stealth')
flow = at(flow, 900, 380)
// The fixture only moves the player. Allow Sela to follow through the actual cover.
for (let i=0;i<110;i++) flow=stepSimulation(flow,100)
flow = chooseEvent(interact(flow, 'region.logistics.raider_camp'), 'region.logistics.raider_camp.intimidate')
assert(flow.flags.raiderHostile,'Sela must arrive before showing the mark')
flow = chooseEvent(interact(at(flow, 1200, 700), 'region.logistics.parking'), 'region.logistics.parking.rescue_driver')
flow = chooseEvent(interact(at(flow, 1400, 180), 'region.logistics.exit'), 'region.logistics.exit.evacuate')
assert(flow.phase === 'return' && flow.mode === 'district' && flow.flags.driverRescued, 'successful expedition must return with driver evidence')
assert(createWorldSnapshot(flow).actors.some(actor => actor.id === 'eve'), 'district snapshot must restore active district characters')
const defeated: GameState = { ...flow, mode: 'logistics', phase: 'expedition', paused: true, player: { ...flow.player, alive: false, health: 0 }, expedition: { vehicle: true, carried: flow.resources, loot: flow.resources, objectiveDone: false, driverRescued: false, currentNode: 'region.logistics.entrance', startedAt: flow.clock.absoluteMinutes } }
const retreated = retreatAfterDefeat(defeated)
assert(retreated.player.alive && retreated.player.health > 0 && !retreated.paused, 'defeat retreat must restore a living unpaused player')
assert(retreated.mode === 'district' && retreated.phase === 'return' && retreated.expedition === null && retreated.flags.returnPending, 'defeat retreat must end expedition at return settlement')
assert(retreated.player.position.x === 835 && retreated.player.position.y === 755, 'defeat retreat must move player to bunker safe point')
assert(togglePause(defeated) === defeated, 'dead player pause toggle must not resume simulation')
flow = chooseEvent(interact(at(flow, bunker.x, bunker.y + 50), 'district.bunker'), 'return1.store_resources')
const upgradeBase: GameState = { ...flow, phase: 'upgrade', currentEvent: null, player: { ...flow.player, position: { x: bunker.x, y: bunker.y + 50 } } }
const poorUpgrade = interact({ ...upgradeBase, resources: { ...flow.resources, materials: 7, power: 10 } }, 'district.bunker')
assert(poorUpgrade.currentEvent === null && poorUpgrade.phase === 'raid', 'unaffordable upgrade must advance to raid without a dead-end event')
assert(interact(poorUpgrade, 'district.bunker').currentEvent?.id === 'chapter.watch', 'unaffordable upgrade must still expose raid event')
const partialUpgrade = interact({ ...upgradeBase, resources: { ...flow.resources, materials: 8, power: 10 } }, 'district.bunker')
assert(partialUpgrade.currentEvent?.id === 'bunker.upgrade' && partialUpgrade.currentEvent.choices.every(choice => !choice.disabled), 'upgrade event must only list affordable choices')
assert(partialUpgrade.currentEvent.choices.length === 1 && partialUpgrade.currentEvent.choices[0].id === 'upgrade.water', 'materials 8 should only offer water upgrade')
flow = chooseEvent(interact(at(flow, bunker.x, bunker.y + 50), 'district.bunker'), 'upgrade.water')
flow = finishFirstChapter(flow)
assert(flow.currentEvent?.id === 'slice.summary' && flow.phase === 'summary' && flow.settlement.capacity === 6, 'raid and act-two hook must reach the slice summary')
const summaryState = flow
const exitState = chooseEvent(summaryState, 'summary.exit')
assert(exitState.currentEvent === null && !exitState.paused, 'summary exit must close the event without faking pause or navigation')
flow = chooseEvent(summaryState, 'summary.continue')
assert(flow.phase === 'summary' && flow.objective.includes('第二幕'), 'summary continue must retain the world at the act-two boundary')

console.log('Domain smoke passed: preparation, shelter, expedition, defeat recovery, return, affordability guard, raid, act-two summary, pause guard, logistics snapshot/save round-trip, malformed content IDs and future-save fallback.')
