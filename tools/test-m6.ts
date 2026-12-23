import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONTENT_VERSION, createWorldSnapshot, resetGame, stepSimulation, weather } from '../src/domain'
import { defaultGameSettings, loadSettings, saveSettings, SETTINGS_KEY } from '../src/settings'
import { INTERRUPT_KEY, SAVE_KEY, readSlot, saveGame } from '../src/storage'

const store=new Map<string,string>()
let denied=false
Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{
  getItem(k:string){return store.get(k)??null},
  setItem(k:string,v:string){if(denied)throw new DOMException('quota','QuotaExceededError');store.set(k,v)}
}}})
assert.equal(CONTENT_VERSION,'1.0.0')
assert.equal(CONTENT_VERSION,JSON.parse(readFileSync('package.json','utf8')).version)
for(const version of [1,2,3,4,5,6]){
  const raw=readFileSync('tools/fixtures/save-v'+version+'.json','utf8')
  store.set(SAVE_KEY,raw)
  const result=readSlot('primary')
  assert(result.ok && result.migrated,result.message)
  assert.equal(result.state.contentVersion,CONTENT_VERSION)
  assert.equal(store.get(SAVE_KEY),raw)
  if(version===6) {
    const source=JSON.parse(raw)
    assert.deepEqual(result.state,{...source.state,contentVersion:CONTENT_VERSION})
    assert(result.state.finale.live && result.state.paused)
    assert.deepEqual(stepSimulation(result.state,1000),result.state)
    assert.equal(saveGame(result.state).ok,false)
    assert.deepEqual(createWorldSnapshot(source.state),createWorldSnapshot(result.state))
  }
  assert(saveGame(result.state,1000,'interrupt').ok)
  const roundtrip=readSlot('interrupt')
  assert(roundtrip.ok&&!roundtrip.migrated)
  assert.equal(roundtrip.state.worldSeed,result.state.worldSeed)
  if(process.env.M1_REPORT)writeFileSync(join(process.env.M1_REPORT,'migrated-v'+version+'.json'),store.get(INTERRUPT_KEY)!)
}
const old=JSON.parse(store.get(SAVE_KEY)!)
for(const [envelope,code] of [
  [{...old,contentVersion:CONTENT_VERSION},'migration'],
  [{...old,worldSeed:'bad'},'migration'],
  [{...old,state:{...old.state,finale:null}},'migration'],
  [{...old,contentVersion:'1.0.1'},'future']
] as const){
  const raw=JSON.stringify(envelope)
  store.set(SAVE_KEY,raw)
  const r=readSlot('primary')
  assert(!r.ok&&r.code===code)
  assert(!saveGame(resetGame(),2000,'primary',true).ok)
  assert.equal(store.get(SAVE_KEY),raw)
}

store.set(SETTINGS_KEY,'{"reducedMotion":true,"highContrast":true,"showWorldLabels":false}')
assert.deepEqual(loadSettings(),{...defaultGameSettings,reducedMotion:true,highContrast:true,showWorldLabels:false})
for(const raw of ['null','{bad','{"quality":"ultra","volume":"-1"}']){
  store.set(SETTINGS_KEY,raw)
  assert.deepEqual(loadSettings(),defaultGameSettings)
}
for(const volume of [-1,0,45,100,160]){
  assert(saveSettings({...defaultGameSettings,volume,quality:'low'}))
  assert.equal(loadSettings().volume,Math.max(0,Math.min(volume,100)))
  assert.equal(loadSettings().quality,'low')
}
denied=true
assert(!saveSettings(defaultGameSettings))
assert.equal(loadSettings().quality,'low')
const s=resetGame()
for(const [day,prefix] of [[-7,'薄雾'],[-4,'冻雨'],[-1,'风雪预警'],[0,'暴雪']] as const){
  const w={...s,flags:{...s.flags,disasterStarted:day===0},clock:{...s.clock,day}}
  const snapshot=createWorldSnapshot(w)
  assert.equal(snapshot.weather,weather(w))
  assert(snapshot.weather.startsWith(prefix))
  assert.equal(snapshot.working,false)
  assert(createWorldSnapshot({...w,district:{...w.district,searchUntil:1}}).working)
}
console.log('M6 · v1–6 to 1.0.0, live raid, old source intact, quota protection, options and weather OK')

const bank={...s,clock:{...s.clock,absoluteMinutes:2040,day:1},flags:{...s.flags,gridOnline:true},resources:{...s.resources,power:4,fuel:0}}
const snapshot=createWorldSnapshot(bank)
assert(snapshot.backupPower && !snapshot.generatorRunning)
const running=createWorldSnapshot({...bank,resources:{...bank.resources,fuel:1}})
assert(running.backupPower && running.generatorRunning)
const empty=createWorldSnapshot({...bank,resources:{...bank.resources,power:0}})
assert(!empty.backupPower && !empty.generatorRunning)
if(false) {
  // @ts-expect-error The renderer cannot write to the enemy roster.
  snapshot.foes.pop()
  // @ts-expect-error Positions inside the projection are read-only.
  snapshot.foes[0].position.x=18
  // @ts-expect-error Combat timers belong to the simulation.
  snapshot.combat.flash=3
  // @ts-expect-error The expedition ledger is not projected.
  snapshot.combat.receipts
  // @ts-expect-error The presentation does not receive enemy attack stats.
  snapshot.foes[0].damage
}
console.log('Review · independent battery, generator and read-only presentation contract OK')
