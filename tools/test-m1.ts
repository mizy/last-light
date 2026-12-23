import { evacuate, meetEve, waitDawn } from './night-route'
import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  chooseEvent, commandCompanion, createWorldSnapshot, getNearbyInteractions, getValidChoices, interact, movePlayer, resetGame, resumeFromPause,
  retreatAfterDefeat, setPausedBy, stepSimulation, type GameState,
} from '../src/domain'
import {
  BACKUP_SAVE_KEY, INTERRUPT_KEY, MANUAL_SLOTS, SAVE_KEY, SAVE_SCHEMA_VERSION,
  continueGame, loadGame, readSlot, saveGame,
} from '../src/storage'

const blank = resetGame()
const inspect = interact(blank, 'district.bunker')
const start = chooseEvent(inspect, 'prep7.inspect_bunker')
assert.equal(start.clock.minuteOfDay, 630)
assert.equal(start.clock.day, -7)
assert(start.resources.food < blank.resources.food)
assert.equal(stepSimulation(inspect, 1500), inspect)
assert.equal(chooseEvent(start, 'prep7.inspect_bunker'), start)
const again = interact(start, 'district.bunker')
assert.equal(chooseEvent(again, 'prep7.inspect_bunker'), again)
assert.equal(chooseEvent(again, 'prep.explore').clock.absoluteMinutes, start.clock.absoluteMinutes)
const paused = setPausedBy(start, 'manual')
assert.equal(stepSimulation(paused, 60000), paused)
assert.equal(movePlayer(paused, { x: 1, y: 0 }, 250), paused)
assert.equal(interact(paused), paused)
assert.equal(resumeFromPause(paused, 'visibility'), paused)
const after = (s: GameState, minutes: number) => stepSimulation(s, minutes * 1000 / s.clock.timeScale)
const midnight = after(start, 810)
assert.equal(midnight.prepDay, -6)
assert.equal(midnight.clock.minuteOfDay, 0)
assert.equal(midnight.lastReportAt, start.lastReportAt)
const before = after(midnight, 359)
assert.equal(before.lastReportAt, start.lastReportAt)
const dawn = after(before, 1)
assert.equal(dawn.lastReportAt, -6 * 1440 + 360)
assert.equal(after(dawn, 2).eventLog.filter(e => e.text.includes('06:00 日报')).length, 1)
const rested = chooseEvent(again, 'prep.rest')
assert.deepEqual(dawn.clock, rested.clock)
assert(Math.abs(dawn.resources.water - rested.resources.water) < 1e-9)
const disaster = after(start, 8 * 1440)
assert.equal(disaster.clock.absoluteMinutes, 0)
assert.equal(disaster.currentEvent?.id, 'disaster.day0')
assert.equal(disaster.eventLog.filter(e => e.text.includes('06:00 日报')).length, 6)
const noMaterials = interact({ ...dawn, resources: { ...dawn.resources, materials: 0 } }, 'district.bunker')
assert.equal(chooseEvent(noMaterials, 'prep6.repair_water'), noMaterials)
assert.equal(chooseEvent(noMaterials, 'prep.rest').clock.day, -5)
console.log('Clock: actions, cancel, midnight, dawn, repeated tick, rest, shortage, disaster boundary OK')

const walk = (s: GameState, x: number, y: number) => movePlayer(s, { x, y }, Math.hypot(x, y) / 82 * 1000)
const gate = walk(walk(start, -185, 0), 0, -310)
assert(gate.player.position.y >= 628)
assert.equal(getNearbyInteractions(gate)[0].id, 'district.garage')
assert.equal(interact(gate, 'district.pharmacy').resources.medicine, 8)
const opened = interact(gate)
const patient = walk(opened, 0, -58)
assert.equal(getNearbyInteractions(patient)[0].id, 'porter')
assert(!interact(patient, 'porter').flags.porterSaved)
const pharmacy = walk(patient, 0, -260)
assert(pharmacy.player.position.y >= 380 && pharmacy.player.position.y <= 390)
const pickup = interact(pharmacy, 'district.pharmacy')
assert.equal(pickup.resources.medicine, 10)
assert(!getNearbyInteractions(pickup).some(item => item.id === 'district.pharmacy'))
assert.equal(interact(pickup, 'district.pharmacy').resources.medicine, 10)
const back = walk(pickup, 0, 185)
const empty = { ...back, resources: { ...back.resources, medicine: 0 } }
assert(!interact(empty, 'porter').flags.porterSaved)
const rescued = interact(back, 'porter')
assert.equal(rescued.resources.medicine, 9)
assert.equal(rescued.characters.find(c => c.id === 'porter')?.injury, 0)
assert.equal(interact(rescued, 'porter').resources.medicine, 9)
const home = walk(walk(rescued, 0, 140), 185, 0)
assert(home.flags.porterHome)
assert.equal(home.clock.day, -7)
assert.equal(home.clock.minuteOfDay, 675)
assert.deepEqual(home.explored, ['district.bunker', 'district.garage', 'district.pharmacy'])
assert(createWorldSnapshot(home).porterHome)
assert.equal(blank.resources.medicine, 8)
assert(!blank.buildings.some(b => b.looted))
console.log('Street: solid gate, walk both ways, cabinet, medical requirement, rescue, one award, home light OK')

const db = new Map<string, string>()
let blocked = ''
Object.defineProperty(globalThis, 'window', { value: { localStorage: {
  getItem: (key: string) => db.get(key) ?? null,
  setItem(key: string, raw: string) {
    if (key === blocked) throw new DOMException('Full', 'QuotaExceededError')
    db.set(key, raw)
  },
  removeItem(key: string) { db.delete(key) },
} } })
// Valid content IDs alone do not authorize a different day, place or disabled option.
for(const legal of [inspect,again,noMaterials,disaster]) {
  const danger=legal===disaster
  const slot=danger?'interrupt':'primary'
  const key=danger?INTERRUPT_KEY:SAVE_KEY
  if(danger) assert(saveGame(again,100).ok)
  assert(saveGame(legal,101,slot).ok)
  const raw=db.get(key)!
  const backup=db.get(SAVE_KEY)!
  db.set(BACKUP_SAVE_KEY,backup)
  const valid=readSlot(slot)
  assert(valid.ok)
  const active=resumeFromPause(valid.state)
  assert.notEqual(chooseEvent(active,getValidChoices(active)[0].id),active)
  const invalid=structuredClone(legal)
  invalid.currentEvent!.choices[0].id='upgrade.medical'
  assert.equal(chooseEvent(invalid,'upgrade.medical'),invalid)
  assert.deepEqual(getValidChoices(invalid),[])
  const bad=JSON.parse(raw)
  bad.state.currentEvent=invalid.currentEvent
  db.set(key,JSON.stringify(bad))
  assert(!readSlot(slot).ok)
  const restored=continueGame()
  assert(restored.ok && restored.source===(danger?'primary':'backup'))
  assert.deepEqual(restored.state.currentEvent,(danger?again:legal).currentEvent)
  assert.equal(db.get(BACKUP_SAVE_KEY),backup)
  db.clear()
}
for(const invalid of [
  {...inspect,player:{...inspect.player,position:{x:655,y:495}}},
  {...inspect,flags:start.flags},
  {...start,currentEvent:disaster.currentEvent},
  {...dawn,currentEvent:inspect.currentEvent},
  {...noMaterials,resources:dawn.resources},
  {...disaster,currentEvent:again.currentEvent},
]){
  assert(!saveGame(invalid,123,'slot1',true).ok)
  assert.equal(chooseEvent(invalid,invalid.currentEvent!.choices[0].id),invalid)
}
console.log('Review · event location, date, disabled choices, disaster and intact backup fallback OK')

const v1 = readFileSync('tools/fixtures/save-v1.json', 'utf8')
db.set(SAVE_KEY, v1)
const old = loadGame()
assert(old.ok && old.migrated && old.state.schemaVersion === SAVE_SCHEMA_VERSION)
assert(old.state.buildings.some(b => b.kind === 'garage'))
assert.equal(interact(old.state).currentEvent?.id, 'prep.day7')
assert.equal(db.get(SAVE_KEY), v1)
if (process.env.M1_REPORT) writeFileSync(join(process.env.M1_REPORT, 'migrated-v1.json'), JSON.stringify(old, null, 2))
for (const [raw, code] of [
  [{ ...JSON.parse(v1), schemaVersion: 90 }, 'future'],
  [{ ...JSON.parse(v1), contentVersion: '9.0.0' }, 'future'],
  [{ ...JSON.parse(v1), state: { ...JSON.parse(v1).state, resources: null } }, 'migration'],
] as const) {
  const serialized = JSON.stringify(raw)
  db.set(SAVE_KEY, serialized)
  const bad = loadGame()
  assert(!bad.ok && bad.code === code)
  const refused = saveGame(home)
  assert(!refused.ok && refused.code === 'protected')
  assert.equal(db.get(SAVE_KEY), serialized)
}
db.set(SAVE_KEY, v1)
assert(saveGame(home, 2000).ok)
assert.equal(db.get(BACKUP_SAVE_KEY), v1)
for (const slot of MANUAL_SLOTS) {
  assert(saveGame(home, 2001, slot).ok)
  const refused = saveGame(blank, 2002, slot)
  assert(!refused.ok && refused.code === 'confirm')
  const slotData = readSlot(slot)
  assert(slotData.ok)
  assert.deepEqual(slotData.state, home)
  assert(saveGame(blank, 2002, slot, true).ok)
}
const protectedPair = new Map(db)
for (blocked of [SAVE_KEY, BACKUP_SAVE_KEY]) {
  const failure = saveGame(start)
  assert(!failure.ok && failure.code === 'quota')
  assert.deepEqual(db, protectedPair)
}
blocked = ''
assert(saveGame(inspect, 2010, 'interrupt').ok)
const interrupted = continueGame()
assert(interrupted.ok && interrupted.source === 'interrupt' && interrupted.state.paused)
assert.deepEqual(resumeFromPause(interrupted.state), inspect)
assert.equal(db.get(SAVE_KEY), protectedPair.get(SAVE_KEY))
db.set(INTERRUPT_KEY, '{invalid')
const fallback = continueGame()
assert(fallback.ok && fallback.source === 'primary' && fallback.message.includes('地堡'))
db.set(SAVE_KEY, '{invalid')
const backup = continueGame()
assert(backup.ok && backup.source === 'backup' && backup.migrated)
db.set(BACKUP_SAVE_KEY, '{invalid')
assert(!continueGame().ok)
assert(!saveGame(home).ok)
db.set(SAVE_KEY, protectedPair.get(SAVE_KEY)!)
const brokenBackup = loadGame()
assert(brokenBackup.ok && brokenBackup.message.includes('备份损坏'))
console.log('Storage: v1 fixture, migration protection, versions, 3 slots, quota rollback, invalid interrupt/backup OK')

const at = (s: GameState, x: number, y: number) => ({ ...s, player: { ...s.player, position: { x, y } } })
const shelter = evacuate(after(home, 8 * 1440))
const radio = chooseEvent(interact(shelter, 'district.bunker'), 'shelter1.check_radio')
const refused = waitDawn(chooseEvent(meetEve(radio), 'eve.refuse'))
const departure = chooseEvent(interact(at(refused, 1525, 170)), 'expedition.prepare.radio')
assert(departure.expedition && !departure.expedition.vehicle)
assert(saveGame(departure, 2100).ok)
const safe = db.get(SAVE_KEY)
const toll = interact(interact(departure, 'region.logistics.entrance'), 'region.logistics.tollgate')
const previous = JSON.stringify(toll)
const cleared = chooseEvent(toll, 'region.logistics.tollgate.detour')
assert.equal(JSON.stringify(toll), previous)
const combat = chooseEvent(interact(at(cleared, 500, 220)), 'region.logistics.warehouse.combat')
assert.equal(combat.enemies.length, 3)
assert(!saveGame(combat).ok)
assert(!saveGame(combat, 2200, 'slot1', true).ok)
assert(saveGame(combat, 2201, 'interrupt').ok)
assert.equal(db.get(SAVE_KEY), safe)
const restored = continueGame()
assert(restored.ok && restored.source === 'interrupt')
assert.deepEqual(resumeFromPause(restored.state), combat)
// With the warehouse flank open Sela can clear this seed while guarding the player.
// Explicitly withdraw her for the defeat path instead of relying on a blocked flank.
const protectedTeam = after(combat, 180)
assert(protectedTeam.player.alive && protectedTeam.flags.warehouseLooted)
const defeated = after(commandCompanion(combat, 'return'), 180)
assert(!defeated.player.alive)
const withdrawn = retreatAfterDefeat(defeated)
assert(withdrawn.flags.porterHome)
assert(withdrawn.buildings.some(b => b.kind === 'pharmacy' && b.looted))
assert.equal(retreatAfterDefeat(withdrawn), withdrawn)
const returned = chooseEvent(interact(at(withdrawn, 835, 712)), 'return1.store_resources')
assert.equal(returned.phase, 'upgrade')
assert.equal(chooseEvent(returned, 'return1.store_resources'), returned)
assert(saveGame(returned, 2300).ok)
const latest = continueGame()
assert(latest.ok && latest.source === 'primary')
console.log('Transition: safe departure, combat interruption, previous state unchanged, defeat, street persistence, single settlement OK')
