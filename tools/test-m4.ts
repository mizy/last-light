import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import {
  CONTENT_VERSION, SAVE_SCHEMA_VERSION, attack, capacity, chooseEvent, commandCompanion, createWorldSnapshot, fieldAction, fieldCover,
  interact, isUnsafe, movePlayer, payload, resetGame, resumeFromPause, retreatAfterDefeat,
  stepSimulation, togglePause, weight, type ChoiceId, type GameState,
} from '../src/domain'
import { continueGame, INTERRUPT_KEY, readSlot, saveGame, SAVE_KEY } from '../src/storage'
import { evacuate, meetEve, waitDawn } from './night-route'

const db=new Map<string,string>()
Object.defineProperty(globalThis,'window',{value:{localStorage:{
  getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>db.set(k,v),removeItem:(k:string)=>db.delete(k),
}}})
const at=(s:GameState,x:number,y:number)=>({...s,player:{...s.player,position:{x,y}}})
const tick=(s:GameState,seconds:number)=>stepSimulation(s,seconds*1000)
const choose=(s:GameState,id:ChoiceId)=>{
  const open=interact(s)
  const next=chooseEvent(open,id)
  assert.notEqual(next,open,`${id} at ${open.currentEvent?.title}`)
  return next
}
const restore=(s:GameState)=>{
  const slot=isUnsafe(s)?'interrupt':'slot1'
  const write=saveGame(s,100,slot,true)
  assert(write.ok,JSON.stringify(write)+' '+s.phase+' '+s.expedition?.currentNode)
  const loaded=readSlot(slot)
  assert(loaded.ok)
  const back=resumeFromPause(loaded.state)
  assert.deepEqual(back,JSON.parse(JSON.stringify({...s,paused:false,pausedBy:null})))
  return back
}
const gate=(s:GameState,id:ChoiceId)=>choose(at(s,1525,173),id)
const sign=(s:GameState,id:ChoiceId='return1.store_resources')=>choose(at(s,835,712),id)
const recovered=evacuate(tick(resetGame(),8*1440/4))
const home=waitDawn(chooseEvent(meetEve(choose(recovered,'shelter1.check_radio')),'eve.refuse'))
const old=readFileSync('tools/fixtures/save-v4.json','utf8')
db.set(SAVE_KEY,old)
const loaded=readSlot('primary')
assert(loaded.ok && loaded.migrated && loaded.state.schemaVersion===SAVE_SCHEMA_VERSION)
assert.equal(loaded.state.enemies.length,3)
assert.deepEqual(loaded.state.field.cleared,['region.logistics.tollgate'])
assert.equal(db.get(SAVE_KEY),old)
restore(loaded.state)
if(process.env.M1_REPORT) writeFileSync(process.env.M1_REPORT+'/migrated-v4.json',JSON.stringify(loaded,null,2))
// A position on the old open road must not strand the player inside a new crate.
const shifted=JSON.parse(old)
const crate=fieldCover('logistics',shifted.state.worldSeed)[0]
shifted.state.player.position={x:crate.x+20,y:crate.y+20}
db.set(SAVE_KEY,JSON.stringify(shifted))
const relocated=readSlot('primary')
assert(relocated.ok && relocated.migrated)
assert.deepEqual(relocated.state.player.position,{x:500,y:220})
assert.deepEqual(relocated.state.expedition,loaded.state.expedition)
assert.equal(db.get(SAVE_KEY),JSON.stringify(shifted))
restore(relocated.state)
const bad=JSON.parse(old)
delete bad.state.shelter
db.set(SAVE_KEY,JSON.stringify(bad))
assert(!readSlot('primary').ok && !saveGame(home).ok)
assert.equal(db.get(SAVE_KEY),JSON.stringify(bad))
db.clear()
console.log('v4 mid-fight migration, round-trip and failed migration preservation passed')

const noFuel={...home,resources:{...home.resources,fuel:0},flags:{...home.flags,vehicleRepaired:true}}
const denied=interact(at(noFuel,1525,173))
assert.equal(chooseEvent(denied,'expedition.prepare.lab_van'),denied)
const zero={...noFuel,resources:{food:0,water:0,power:0,fuel:0,medicine:0,ammunition:0,materials:0}}
const poor=interact(gate(zero,'expedition.prepare.relay'))
const pending=choose(at(poor,400,340),'region.relay.mast.repair')
assert(isUnsafe(pending)&&!saveGame(pending).ok)
const frozen=togglePause(pending)
assert.equal(tick(frozen,60),frozen)
const cancelled=movePlayer(pending,{x:1,y:0},300)
assert(!cancelled.flags.relayOnline && !cancelled.field.task)
const job=restore(tick(choose(cancelled,'region.relay.mast.repair'),2))
const signal=restore(tick(job,4.1))
assert(signal.flags.relayOnline && signal.expedition!.loot.power>=3)
assert(!interact(signal).currentEvent)
const safe=restore(choose(at(signal,845,340),'region.relay.exit.evacuate'))
assert.equal(safe.resources.power,0)
assert(!safe.field.receipts[0].signed)
const paid=restore(sign(safe))
assert(paid.field.receipts[0].signed && paid.clock.day===5)
assert.equal(chooseEvent(paid,'return1.store_resources'),paid)
assert.equal(interact(paid).phase,'raid')
const revisit=interact(gate(paid,'expedition.prepare.relay'))
assert.equal(revisit.expedition!.currentNode,'region.relay.exit')
assert.equal(weight(revisit.expedition!.loot),0)
assert(!interact(at(revisit,400,340)).currentEvent)
const interrupted=fieldAction(revisit,'escape')
assert.equal(fieldAction(interrupted,'escape'),interrupted)
const returned=restore(tick(restore(interrupted),3.1))
assert.equal(returned.field.receipts[0].result,'撤退')
assert.equal(returned.field.receipts.length,2)
console.log('Zero-stock foot, denial, cancel, pause, timed work, return, no repeat and no-upgrade path passed')

const vehicle={...home,flags:{...home.flags,vehicleRepaired:true},vehicleHealth:100}
const logi=gate(vehicle,'expedition.prepare.logistics')
const foot=gate(vehicle,'expedition.prepare.radio')
assert.equal(logi.clock.absoluteMinutes+45,foot.clock.absoluteMinutes)
assert(payload(logi.expedition!)>payload(foot.expedition!))
assert(capacity(true)-payload(logi.expedition!)>capacity(false)-payload(foot.expedition!))
const toll=choose(interact(logi),'region.logistics.tollgate.ram')
assert.equal(toll.vehicleHealth,85)
const warehouse=at(toll,500,220)
const stealth=choose(warehouse,'region.logistics.warehouse.stealth')
const work=at(stealth,500,700)
const workshop=choose(work,'region.logistics.workshop.repair_power')
const camp=at(workshop,900,380)
const intimidate='region.logistics.raider_camp.intimidate'
const possible=(s:GameState)=>s.currentEvent!.choices.some(c=>c.id===intimidate&&!c.disabled)
const withdrawn=commandCompanion(camp,'return')
assert(!possible(interact(withdrawn)))
let nearCamp=commandCompanion(withdrawn,'follow')
for(let i=0;i<110;i++) nearCamp=tick(nearCamp,.1)
const ready=restore(interact(nearCamp))
assert(possible(ready))
const mark=chooseEvent(ready,intimidate)
assert(mark.flags.raiderHostile && mark.settlement.threat>ready.settlement.threat)
assert.equal(chooseEvent(mark,intimidate),mark)
const buddy=nearCamp.party[0]
for(const invalid of [
  commandCompanion(nearCamp,'return'),commandCompanion(nearCamp,'guard'),
  {...nearCamp,party:[{...buddy,position:{x:982,y:380}}]},
  {...nearCamp,party:[{...buddy,health:0}]},
  {...nearCamp,party:[{...buddy,active:false}]},
  {...nearCamp,party:[{...buddy,alive:false}]},
  {...nearCamp,field:{...nearCamp.field,companionDown:1}},
]){
  const offered=interact(invalid)
  assert(!possible(offered))
  assert.equal(chooseEvent(offered,intimidate),offered)
  const stale={...invalid,currentEvent:ready.currentEvent}
  assert.equal(chooseEvent(stale,intimidate),stale)
  assert(!saveGame(stale,321,'interrupt').ok)
}
console.log('Review · camp presence, follow, guard, return, fallen and stale submission OK')

// Chrome on da71fa9 and 9ebf2c7, V before the camp, then reload with the menu open.
db.clear()
for(const version of [5,6]){
  const priorCamp=readFileSync(`tools/fixtures/save-v${version}-camp.json`,'utf8')
  const prior=JSON.parse(priorCamp)
  assert.equal(prior.schemaVersion,version)
  assert(possible(prior.state) && prior.state.shelter.order==='return')
  db.set(INTERRUPT_KEY,priorCamp)
  const only=continueGame()
  assert(only.ok && only.migrated && only.source==='interrupt' && only.state.paused)
  assert.match(only.message,/已按塞拉当前状态更新营地选项/)
  assert.equal(only.state.schemaVersion,SAVE_SCHEMA_VERSION)
  assert(!possible(only.state))
  const stale={...only.state,currentEvent:prior.state.currentEvent}
  assert.deepEqual(stale,version===5
    ? {...prior.state,schemaVersion:SAVE_SCHEMA_VERSION,contentVersion:CONTENT_VERSION,finale:resetGame().finale}
    : prior.state)
  assert.equal(db.get(INTERRUPT_KEY),priorCamp)
  const current=resumeFromPause(only.state)
  assert.equal(chooseEvent(current,intimidate),current)
  assert.equal(chooseEvent(current,'region.logistics.raider_camp.stealth').expedition?.currentNode,'region.logistics.parking')
  assert(!saveGame(stale,321,'interrupt').ok)
  assert.equal(db.get(INTERRUPT_KEY),priorCamp)
  assert(saveGame(current,322,'interrupt').ok)
  const campReload=continueGame()
  assert(campReload.ok && !campReload.migrated)
  assert.deepEqual(campReload.state,only.state)
  prior.state.currentEvent=null
  db.set(INTERRUPT_KEY,JSON.stringify(prior))
  const noMenu=continueGame()
  assert(noMenu.ok && noMenu.migrated===(version===5))
  assert.deepEqual(noMenu.state,{...only.state,currentEvent:null})
  for(const change of [
    (s:GameState)=>{s.currentEvent!.choices[0].id='upgrade.medical'},
    (s:GameState)=>{s.currentEvent!.choices[2].id='upgrade.medical'},
    (s:GameState)=>{s.currentEvent!.choices[1].disabled=true},
    (s:GameState)=>{s.player.position={x:500,y:700}},
    (s:GameState)=>{s.expedition!.loot.food=-1},
  ]){
    const bad=JSON.parse(priorCamp)
    change(bad.state)
    const raw=JSON.stringify(bad)
    db.set(INTERRUPT_KEY,raw)
    const invalid=continueGame()
    assert(!invalid.ok && invalid.code===(version===5?'migration':'corrupt'))
    assert.equal(db.get(INTERRUPT_KEY),raw)
  }
  console.log(`Review 3 · v${version} solo camp resume, strict writes, invalid menu and fresh saves OK`)
}
db.clear()
const quiet=choose(camp,'region.logistics.raider_camp.food')
assert(!quiet.flags.raiderHostile)
const driver=choose(at(quiet,1200,700),'region.logistics.parking.rescue_driver')
const exit=at(driver,1400,180)
const extra=restore(tick(choose(exit,'region.logistics.exit.continue'),6.1))
const check=interact(extra)
assert.equal(chooseEvent(check,'region.logistics.exit.continue'),check)
assert(extra.flags.extraCache)
const until=choose(extra,'region.logistics.exit.evacuate')
const signed=restore(sign(until))
assert(signed.flags.driverRoute && signed.flags.driverRescued)
assert.equal(signed.resources.materials,until.resources.materials+until.field.receipts[0].cargo.materials)
assert.equal(interact(gate(signed,'expedition.prepare.radio')).expedition!.currentNode,'region.logistics.exit')
for(const option of ['upgrade.medical','upgrade.water','upgrade.gate','upgrade.workshop'] as const) {
  const made=restore(choose(signed,option))
  assert(made.bunkerUpgrades[option.split('.')[1] as keyof GameState['bunkerUpgrades']])
  assert.equal(chooseEvent(made,option),made)
  assert.equal(made.phase,'raid')
}
const lab=interact(choose(at(home,203,589),'expedition.prepare.lab'))
const evidence=restore(tick(choose(at(lab,820,600),'region.lab.archive.scan'),8.2))
assert(evidence.flags.labEvidence && evidence.player.injury>lab.player.injury)
const labHome=restore(choose(at(evidence,820,170),'region.lab.exit.evacuate'))
assert(sign(labHome,'return1.crew').player.health>labHome.player.health)
const sample=interact(gate(signed,'expedition.prepare.lab_van'))
assert.equal(choose(at(sample,820,600),'region.lab.archive.scan').field.task!.left,4)
assert.equal(choose(at(home,835,148),'expedition.prepare.relay').mode,'relay')
console.log('All entrances, transport, toll, diplomacy, driver, clue, lab exposure, escrow, treatment and four upgrades passed')

const dogs=restore(choose(warehouse,'region.logistics.warehouse.combat'))
const tracked={...dogs,field:{...dogs.field,target:{x:44,y:21}},enemies:dogs.enemies.map(e=>({...e,aim:{x:32,y:16}}))}
const projection=createWorldSnapshot(tracked)
assert.equal(projection.foes.length,3)
assert.deepEqual(Object.keys(projection.combat).sort(),['cooldown','flash','muzzle','target'])
assert(!('attackCooldown' in projection.foes[0]))
assert.notEqual(projection.foes,tracked.enemies)
assert.notEqual(projection.foes[0],tracked.enemies[0])
assert.notEqual(projection.foes[0].position,tracked.enemies[0].position)
assert.notEqual(projection.foes[0].aim,tracked.enemies[0].aim)
assert.notEqual(projection.combat.target,tracked.field.target)
assert.notEqual(projection.upgrades,tracked.bunkerUpgrades)
assert(!saveGame(dogs).ok)
const original=JSON.stringify(dogs)
const first=attack(dogs,'ranged')
assert.equal(first.expedition!.carried.ammunition,dogs.expedition!.carried.ammunition-1)
assert.equal(first.resources.ammunition,dogs.resources.ammunition)
assert.equal(attack(first,'ranged'),first)
assert(first.field.noise>=2)
const moving=movePlayer(dogs,{x:1,y:0},50)
assert.equal(attack(moving,'ranged').expedition,moving.expedition)
const light=fieldAction(dogs,'light')
assert.equal(light.expedition!.carried.fuel,dogs.expedition!.carried.fuel-1)
assert.equal(fieldAction(light,'light'),light)
const injured={...logi,player:{...logi.player,health:40}}
const heal=fieldAction(injured,'heal')
assert.equal(tick(heal,4.1).player.health,75)
assert.equal(tick(fieldAction(heal,'cancel'),5).player.health,40)
const guard=commandCompanion(dogs,'guard')
const cover=fieldCover('logistics',dogs.worldSeed)[0]
const cross=at(guard,cover.x-22,cover.y+20)
const blocked={...cross,enemies:[{...cross.enemies[0],position:{x:cover.x+cover.width+20,y:cover.y+20}}]}
assert.equal(attack(blocked,'ranged').expedition,blocked.expedition)
assert(movePlayer(blocked,{x:1,y:0},900).player.position.x<cover.x)
const close=at(guard,guard.enemies[0].position.x-36,guard.enemies[0].position.y)
const hit=attack(close,'melee')
assert.equal(hit.player.stamina,close.player.stamina-20)
assert.equal(hit.enemies[0].position.x,close.enemies[0].position.x+28)
const empty={...close,expedition:{...close.expedition!,carried:{...close.expedition!.carried,ammunition:0}}}
assert.equal(attack(empty,'ranged').expedition,empty.expedition)
const incoming={...close,enemies:[{...close.enemies[0],aim:close.player.position,aimBuddy:false,windup:.18}]}
const stopped=tick(fieldAction(incoming,'escape'),.3)
assert(!stopped.field.task && stopped.player.health<close.player.health)
const rescue={...logi,party:[{...logi.party[0],health:0}],field:{...logi.field,companionDown:15}}
const helped=tick(fieldAction(rescue,'revive'),3.2)
assert.equal(helped.party[0].health,25)
assert.equal(helped.expedition!.carried.medicine,rescue.expedition!.carried.medicine-1)
const beast=choose(work,'region.logistics.workshop.combat')
const charging=tick(beast,1.15)
assert(charging.enemies[0].aim)
const after=tick(movePlayer(charging,{x:0,y:1},900),1.65)
assert(after.enemies[0].weak && after.player.health===charging.player.health)
const raiders=choose(camp,'region.logistics.raider_camp.combat')
assert(raiders.enemies.some(e=>e.role==='leader'))
const labFight=choose(at(lab,820,600),'region.lab.archive.combat')
assert.equal(labFight.enemies.length,4)
assert(labFight.enemies.some(e=>e.role==='sniper'))
assert(tick(labFight,2).enemies.some(e=>e.aim))
const defeated=tick(commandCompanion(dogs,'return'),45)
assert(!defeated.player.alive)
const fallen=restore(retreatAfterDefeat(defeated))
assert.equal(fallen.field.receipts[0].result,'败退')
assert.equal(retreatAfterDefeat(fallen),fallen)
assert.equal(sign(fallen).resources.materials,fallen.resources.materials)
assert.equal(JSON.stringify(dogs),original)
assert.deepEqual(fieldCover('lab','a'),fieldCover('lab','a'))
assert.notDeepEqual(fieldCover('lab','a'),fieldCover('lab','b'))
for(const invalid of [
  {...dogs,mode:'lab'}, {...dogs,field:{...dogs.field,noise:9}},
  {...dogs,expedition:{...dogs.expedition!,loot:home.resources}},
  {...paid,flags:{...paid.flags,returnPending:true}},
  {...pending,field:{...pending.field,task:{id:'scan',left:2}}},
]) assert(!saveGame(invalid as GameState,300,'interrupt').ok)
console.log('LOS and cover, melee knockback, stationary gun, noise, medicine interrupt/revive, orders, brute dodge, ranged gang, sniper, defeat and invalid saves passed')

// v4 trial builds predate the four split cost columns. A partial row stays protected.
const trial=JSON.parse(old)
for(const row of [trial.state.shelter.rates,...trial.state.shelter.reports])
  for(const k of ['aidFood','aidWater','transit','installation']) delete row[k]
db.set(SAVE_KEY,JSON.stringify(trial))
const draft=readSlot('primary')
assert(draft.ok && draft.state.flags.legacyLedger && draft.message.includes('明细'))
assert.deepEqual(draft.state.resources,trial.state.resources)
trial.state.shelter.rates.transit=0
db.set(SAVE_KEY,JSON.stringify(trial))
assert(!readSlot('primary').ok&&!saveGame(home).ok)
db.clear()

const missing=chooseEvent(meetEve(choose(recovered,'shelter1.check_radio')),'eve.accept')
const newReturn=tick(fieldAction(gate(waitDawn(missing),'expedition.prepare.radio'),'escape'),3.2)
const beds=restore(sign(newReturn,'return1.bed'))
assert.equal(beds.settlement.population,beds.settlement.capacity)
assert.equal(chooseEvent(beds,'return1.bed'),beds)
const doctor=restore(choose(at(beds,1225,340),'crew.invite'))
assert(doctor.flags.linFound)
const noTech=restore(choose(at(doctor,1420,720),'crew.decline'))
assert(noTech.flags.xuDeclined&&!noTech.flags.xuFound)
const driverCost=driver.clock.absoluteMinutes-quiet.clock.absoluteMinutes
assert.equal(driverCost,720)
const revisitCamp=choose(exit,'region.logistics.exit.return_raider_camp')
assert(!interact(revisitCamp,'trail').field.task)
const trail=restore(interact(at(revisitCamp,900,380),'trail'))
assert(trail.field.task?.id==='trail')
const checked=tick(trail,5.1)
assert(checked.flags.trackerRemoved&&!checked.flags.tracking)
assert.deepEqual(checked.expedition!.loot,exit.expedition!.loot)

const cluster=Array.from({length:16},(_,n)=>{
  const seed='seed-'+n
  const mast=at(interact(gate({...home,worldSeed:seed},'expedition.prepare.relay')),400,340)
  const clear=()=>tick(choose(mast,'region.relay.mast.repair'),6.2)
  const combat=()=>choose(mast,'region.relay.mast.combat')
  assert.deepEqual(clear().expedition!.loot,clear().expedition!.loot)
  assert.deepEqual(combat().enemies,combat().enemies)
  return [clear().expedition!.loot.power,combat().enemies[0].position.x]
})
assert(cluster[0].every((_,i)=>new Set(cluster.map(v=>v[i])).size>1))
const again=choose(at(interact(gate(sign(fallen),'expedition.prepare.radio')),500,220),'region.logistics.warehouse.combat')
assert.deepEqual(again.enemies,defeated.enemies)
assert.equal(again.field.breach,defeated.field.breach)
function dropLeader(s:GameState) {
  const chief=s.enemies.find(e=>e.role==='leader')!
  const flank=at(s,chief.position.x-27,chief.position.y)
  return attack({...flank,selectedTargetId:chief.id,
    enemies:s.enemies.map(e=>e===chief?{...e,health:10}:e)},'melee')
}
const silent=choose(at(choose(work,'region.logistics.workshop.stealth'),900,380),'region.logistics.raider_camp.combat')
const leader=dropLeader(silent)
assert.equal(leader.enemies.length,0)
assert(leader.flags.raiderHostile && leader.flags.raiderCampResolved)
assert(raiders.field.pursuit) // ram followed by restarting the workshop
for(const [battle,labSite] of [[raiders,false],[labFight,true]] as const) {
  const alert=restore(dropLeader({...battle,field:{...battle.field,pursuit:true,noise:3}}))
  assert.equal(alert.enemies.length,1)
  assert.equal(alert.enemies[0].kind,'灰壳犬')
  assert.equal(alert.field.breach,30)
  assert(!alert.flags.raiderCampResolved && !alert.flags.labEvidence)
  assert(!saveGame({...alert,field:{...alert.field,breach:31}},7,'interrupt').ok)
  const between=restore(tick({...alert,enemies:[]},5))
  assert(isUnsafe(between) && !interact(between).currentEvent)
  const withdrawn=restore(tick(fieldAction(between,'escape'),3.1))
  const returned=interact(gate(sign(withdrawn),labSite?'expedition.prepare.lab':'expedition.prepare.radio'))
  const reentry=labSite?choose(at(returned,820,600),'region.lab.archive.combat'):
    choose(at(returned,900,380),'region.logistics.raider_camp.combat')
  assert.equal(reentry.field.breach,withdrawn.field.remaining[labSite?'lab':'logistics']!.breach)
  const second=restore(tick(reentry,2.2))
  assert.equal(second.enemies.length,1)
  const third=restore(tick({...second,enemies:[]},12))
  assert.equal(third.enemies.length,1)
  const secured=restore(tick({...third,enemies:[],field:{...third.field,pursuit:true}},8))
  assert.equal(secured.field.breach,0)
  assert(!secured.enemies.length && !secured.field.pursuit)
  assert(labSite?secured.flags.labBattle && secured.flags.labEvidence:secured.flags.raiderCampResolved)
  assert.deepEqual(tick(secured,32).expedition!.loot,secured.expedition!.loot)
}
console.log('M5 · quiet rout, noisy pursuit, pause, retreat, return during a wave and one reward passed')
const monster=beast.enemies[0]
const positioned={...beast,enemies:[{...monster,position:{x:560,y:700},facing:{x:520,y:700}}]}
const front=attack(positioned,'ranged'),rear=attack(at(positioned,590,700),'ranged')
assert(front.enemies[0].health>rear.enemies[0].health)
assert.equal(rear.enemies[0].weak,3)
const emptyRoom={...dogs,enemies:[]}
const waiting=restore(tick(emptyRoom,4))
assert(isUnsafe(waiting)&&!waiting.flags.warehouseLooted&&!interact(waiting).currentEvent)
assert.equal(tick(waiting,8.2).enemies.length,1)
const retreat=restore(tick(fieldAction(waiting,'escape'),3.1))
assert(retreat.field.remaining.logistics!.breach>0)
const restart=choose(at(interact(gate(sign(retreat),'expedition.prepare.radio')),500,220),'region.logistics.warehouse.combat')
assert.equal(restart.field.breach,retreat.field.remaining.logistics!.breach)
assert.equal(restart.enemies.length,0)
console.log('Trial ledger, mixed-shape protection, beds, late recruitment/refusal, physical camp return, 16 seeds, boss weak spot, leader rout and retreat timer passed')

// A flank spawn above the warehouse shed used to oscillate at its upper left corner.
const cornerSeed='543525068-1443238827-1237776273-2346463852'
const cornered={...at(guard,498,223),worldSeed:cornerSeed,party:[],
  enemies:[{...guard.enemies[0],alert:100,position:{x:353,y:97}}]}
assert.equal(attack(cornered,'ranged').expedition,cornered.expedition)
assert(tick(cornered,4).player.health<cornered.player.health,'flanker must round the warehouse shed')
console.log('Warehouse corner flanker reached the player without shooting through cover')

// Fire across the same crate before and after a wounded brute destroys it.
const aimAtCrate={x:cover.x-35,y:cover.y+20}
const opposite={x:cover.x+cover.width+35,y:cover.y+20}
const incomingRound={...raiders.enemies[0],position:opposite,aim:aimAtCrate,aimBuddy:false,windup:.1}
const shielded={...at(raiders,aimAtCrate.x,aimAtCrate.y),party:[],enemies:[incomingRound]}
assert.equal(tick(shielded,.2).player.health,shielded.player.health)
const crash={...beast.enemies[0],position:opposite,health:40,aim:aimAtCrate,aimBuddy:false,windup:.1}
const smashed=restore(tick({...at(beast,aimAtCrate.x,aimAtCrate.y),enemies:[crash],party:[]},.2))
assert(smashed.field.broken.includes(cover.id))
const exposed=tick({...shielded,field:{...shielded.field,broken:smashed.field.broken}},.2)
assert.equal(exposed.player.health,shielded.player.health-16)
const sniper={...labFight.enemies.find(e=>e.role==='sniper')!,position:{x:1030,y:600},
  aim:labFight.player.position,aimBuddy:false,windup:.1}
const shot={...labFight,party:[],enemies:[sniper]}
assert.equal(tick(shot,.2).player.health,shot.player.health-22)
assert.equal(tick(at(shot,820,560),.2).player.health,shot.player.health)
console.log('Intact cover stopped gang fire, charge damage persisted, exposed shots and sniper sidestep passed')

// The last pursuing dog used to oscillate behind the workshop at this seed.
// A second crate below the shed also intersects the desired flanking route.
const workshopSeed='2111975702-883320401-258021006-141305867'
const behindCrate={...at(beast,497,697),worldSeed:workshopSeed,enemies:[],
  flags:{...beast.flags,'pursuit.region.logistics.workshop':true},
  party:[{...beast.party[0],id:'eve',position:{x:469,y:708}}],
  field:{...beast.field,breach:8.01,noise:3,decay:10,pursuit:false}}
const lastDog=tick(behindCrate,.08)
assert.equal(lastDog.enemies.length,1)
for(const frame of [33,50,100]) {
  let chase=lastDog
  const inReach=()=>chase.enemies.some(e=>Math.hypot(e.position.x-497,e.position.y-697)<48)
  for(let t=0;t<7000&&!inReach();t+=frame) chase=stepSimulation(chase,frame)
  assert(inReach(),'pursuit path at '+frame+' ms')
}
console.log('Workshop pursuit navigated both shed and crate at 33/50/100 ms')
