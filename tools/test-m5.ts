import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import {
  attack, chapterReport, chooseEvent, commandCompanion, createWorldSnapshot, CREW, door,
  facilities, fieldAction, interact, isUnsafe, movePlayer, patientPlace, posts, resetGame,
  resumeFromPause, station, stepSimulation, togglePause, validFinale, type GameState, type Plan,
} from '../src/domain'
import { archiveEnding, INTERRUPT_KEY, SAVE_KEY, readSlot, saveGame, pastEndings, continueGame, type ReadSlot } from '../src/storage'

const db=new Map<string,string>()
let blocked=''
let full=false
Object.defineProperty(globalThis,'window',{value:{localStorage:{
  get length(){return db.size},key:(i:number)=>[...db.keys()][i]??null,
  getItem:(k:string)=>db.get(k)??null,removeItem:(k:string)=>db.delete(k),
  setItem(k:string,v:string) {
    if(full||k===blocked) throw new DOMException('full','QuotaExceededError')
    db.set(k,v)
  }
}}})
const read=(slot:ReadSlot)=>{
  const r=readSlot(slot)
  assert(r.ok,r.message)
  return r.state
}
const raw=readFileSync('tools/fixtures/save-v5.json','utf8')
db.set(SAVE_KEY,raw)
// M4 could finish on day five and keep a third, undecided ending.
const legacy=JSON.parse(raw)
Object.assign(legacy.state.flags,{raidDone:true,act2ChoiceMade:true,completed:true,labRumor:true})
legacy.state.phase='summary'
legacy.state.currentEvent=null
db.set('last-light-archiveSignal',JSON.stringify(legacy))
const archived=read('archiveSignal')
assert.equal(archived.finale.result,'legacy')
assert.equal(archived.clock.absoluteMinutes,legacy.state.clock.absoluteMinutes)
assert.deepEqual(archived.resources,legacy.state.resources)
assert.equal(interact(archived,'book').currentEvent?.id,'slice.summary')
assert.equal(db.get('last-light-archiveSignal'),JSON.stringify(legacy))
const old=read('primary')
assert.equal(old.currentEvent?.id,'chapter.watch')
assert.equal(old.schemaVersion,6)
assert.equal(db.get(SAVE_KEY),raw)
assert.equal(chooseEvent(old,'raid.hide'),old)
const brief=chooseEvent(old,'chapter.wait')
assert.equal(brief.clock.absoluteMinutes,6*1440+1080)
assert.equal(brief.shelter.reports[0].day,6)
assert.equal(brief.currentEvent?.id,'raid.small')
assert(saveGame(brief,100).ok)
if(process.env.M1_REPORT) writeFileSync(process.env.M1_REPORT+'/migrated-v5.json',db.get(SAVE_KEY)!)
const safe=db.get(SAVE_KEY)
const tick=(s:GameState,seconds:number)=>stepSimulation(s,seconds*1000)
const at=(s:GameState,position:{x:number,y:number})=>({...s,player:{...s.player,position}})
const embark=(plan:Plan,s=brief)=>{
  const next=chooseEvent(s,plan)
  assert(next.finale.live && isUnsafe(next))
  assert.equal(chooseEvent(next,plan),next)
  assert.equal(interact(next,'station').field.task,null)
  return next
}
const work=(s:GameState)=>{
  const point=station(s)!.point
  const next=interact(at(s,point),'station')
  assert.equal(next.field.task?.id,'station')
  return next
}
const restore=(s:GameState)=>{
  const slot=isUnsafe(s)?'interrupt':'slot2'
  assert(saveGame(s,200,slot,true).ok)
  const loaded=read(slot)
  if(slot==='interrupt') {
    assert(loaded.paused && continueGame().ok)
    assert.equal(tick(loaded,15),loaded)
    assert.equal(db.get(SAVE_KEY),safe)
  }
  const resumed=resumeFromPause(loaded)
  assert.deepEqual(resumed,JSON.parse(JSON.stringify(s)))
  return resumed
}
const defend=embark('raid.defend')
const stronger=embark('raid.defend',{...brief,bunkerUpgrades:{...brief.bunkerUpgrades,gate:true}})
assert.equal(stronger.finale.gate,defend.finale.gate+9)
const revenge=embark('raid.defend',{...brief,flags:{...brief.flags,labBattle:true}})
assert(revenge.finale.hostile)
assert.equal(tick(revenge,revenge.finale.gate+.1).enemies.length,3)
const part=restore(tick(work(defend),1))
assert(!saveGame(part).ok)
assert.equal(movePlayer(part,{x:1,y:0},35).field.task,null)
assert.equal(fieldAction(part,'cancel').field.task,null)
assert.equal(interact(part,'station').field.task?.left,part.field.task?.left)
assert.equal(togglePause(part).paused,true)
const locked=tick(part,1.1)
assert.equal(locked.finale.stage,1)
const fight=restore(tick(commandCompanion(locked,'guard'),locked.finale.gate+.2))
assert(fight.enemies.length>=2 && fight.shelter.order==='guard')
const shot=attack(fight,'ranged')
assert.equal(shot.resources.ammunition,fight.resources.ammunition-1)
assert(shot.field.noise>0 && shot.finale.shots===fight.finale.shots+1)
assert.equal(attack(shot,'ranged'),shot)
const lost=restore(tick(locked,48))
assert(lost.finale.result==='breach' && lost.finale.damage>0 && lost.player.alive && !lost.paused)
assert(lost.finale.injuries.includes('主角'))
assert.equal(chooseEvent(interact(lost),'chapter.wait').currentEvent?.id,'act2.hook')
const fallback=restore(tick(fieldAction(defend,'escape'),3.2))
assert.equal(fallback.finale.result,'retreat')
assert.equal(fieldAction(fallback,'escape'),fallback)
assert.equal(chooseEvent(fallback,'raid.hide'),fallback)
const expired=tick(embark('raid.hide'),45)
assert.equal(expired.finale.result,'breach')
assert.equal(expired.finale.outageUntil,0)
assert(!expired.paused && expired.flags.raidDone)
const tooLate=tick({...old,currentEvent:null},3*1440/old.clock.timeScale)
assert.equal(interact(tooLate).currentEvent?.id,'raid.small')
const lateLoss=tick(fieldAction(embark('raid.defend',interact(tooLate)),'escape'),3.2)
assert.equal(interact(lateLoss).currentEvent?.id,'act2.hook')
assert(lateLoss.clock.absoluteMinutes>tooLate.clock.absoluteMinutes)
const invalid={...locked,finale:{...locked.finale,remaining:50}}
assert(!validFinale(invalid) && !saveGame(invalid,302,'interrupt').ok)
console.log('M5 · v5 → v6, day 6 gate, revenge, cover fire, timed interruption, retreat and incapacitation recovery OK')

const offer=tick(work(embark('raid.negotiate')),2.1)
const half=fieldAction(tick(work(offer),2),'cancel')
assert.equal(half.shelter.rates.aidFood,offer.shelter.rates.aidFood)
const deal=restore(tick(work(half),4.2))
assert.equal(deal.finale.result,'held')
const lowFood={...brief,resources:{...brief.resources,food:0}}
const barter=embark('raid.negotiate',interact({...lowFood,currentEvent:null}))
const fuelDeal=tick(work(tick(work(barter),2.1)),4.1)
assert.equal(fuelDeal.shelter.rates.transit,barter.shelter.rates.transit+2)
assert.equal(deal.shelter.rates.aidFood,offer.shelter.rates.aidFood+4)
assert.equal(tick(deal,3).shelter.rates.aidFood,deal.shelter.rates.aidFood)
assert(deal.settlement.threat<=brief.settlement.threat)
const empty={...brief,resources:{...brief.resources,food:0,fuel:0,medicine:0,ammunition:0,power:0,water:0,materials:0}}
const noTrade={...empty,currentEvent:interact({...empty,currentEvent:null}).currentEvent}
assert.equal(chooseEvent(noTrade,'raid.negotiate'),noTrade)
const carry=tick(work(embark('raid.move_wounded',noTrade)),2.1)
assert.equal(createWorldSnapshot(carry).yard?.escort,true)
const manual=work(carry)
assert.equal(manual.field.task?.left,7)
const moved=restore(tick(manual,7.1))
assert(moved.flags.evacuated && moved.finale.damage>0)
assert.equal(patientPlace(moved,0),'维护通道')
const morning=chooseEvent(interact(moved),'chapter.wait')
assert(morning.shelter.reports[0].notes.some(n=>n.includes('维护通道')))
assert.deepEqual(morning.shelter.patients,moved.shelter.patients)
assert.equal(createWorldSnapshot({...moved,district:{...moved.district,room:'passage'}}).patients.length,2)
assert.equal(createWorldSnapshot({...moved,district:{...moved.district,room:'bunker'}}).patients.length,0)
const dark=restore(tick(work(embark('raid.hide')),2.1))
assert(!facilities(dark).online && createWorldSnapshot(dark).yard?.dark)
const hidden=restore(tick(work(dark),6.2))
assert(hidden.finale.result==='held' && !hidden.finale.damage && !facilities(hidden).online)
const recovered=tick(hidden,1440/hidden.clock.timeScale)
assert.equal(recovered.finale.outageUntil<=recovered.clock.absoluteMinutes,true)
assert.equal(facilities({...recovered,flags:{...recovered.flags,gridOnline:true},resources:{...recovered.resources,power:4}}).online,true)
console.log('M5 · negotiation pays once, no supplies, manual transfer and beds, 24-hour blackout OK')

const signal=restore(chooseEvent(interact(hidden),'chapter.wait'))
assert.equal(signal.clock.absoluteMinutes,7*1440+360)
assert.equal(signal.shelter.reports[0].day,7)
assert.equal(signal.currentEvent?.id,'act2.hook')
const later=chooseEvent(signal,'hook.record_signal')
assert(!later.flags.completed && !later.currentEvent)
assert.equal(interact(later).currentEvent?.id,'act2.hook')
const open=restore(chooseEvent(signal,'hook.open_settlement'))
const closed=restore(chooseEvent(signal,'hook.close_bunker'))
assert.equal(open.settlement.population,closed.settlement.population+2)
assert.equal(chooseEvent(open,'hook.close_bunker'),open)
assert.equal(tick(closed,60),closed)
assert(createWorldSnapshot(open).yard?.newNeighbours && createWorldSnapshot(closed).yard?.closed)
assert(chapterReport(open).join('').includes('第二幕'))
let yard=open
for(const id of CREW) {
  const visitor=restore(interact(at(yard,posts[id]),id))
  assert.equal(visitor.currentEvent?.id,'chapter.visit')
  yard=chooseEvent(visitor,'chapter.back')
  assert.deepEqual(interact(yard,id).shelter.history,yard.shelter.history)
}
assert.equal(yard.finale.reviews.length,4)
const book=restore(interact(at(yard,door),'book'))
assert.equal(book.currentEvent?.id,'slice.summary')
assert.equal(book.currentEvent?.body,chapterReport(open).join('\n'))
assert.deepEqual(chooseEvent(book,'summary.restart'),resetGame())
assert(!saveGame(closed,300,'archiveOpen').ok)
assert(saveGame(open,301,'archiveOpen').ok && saveGame(closed,302,'archiveClosed').ok)
const second={...open,worldSeed:'new-seed'}
full=true
assert(!saveGame(second,303,'archiveOpen').ok)
full=false
assert.equal(read('archiveOpen').worldSeed,open.worldSeed)
assert(saveGame(second,304,'archiveOpen').ok)
assert.equal(pastEndings().length,1)
assert.equal(read(pastEndings()[0]).worldSeed,open.worldSeed)
assert.equal(read('archiveOpen').worldSeed,second.worldSeed)
assert(read('archiveClosed').flags.settlementEntryClosed)
const fresh={...resetGame(),worldSeed:'clean'}
assert(saveGame(fight,305,'interrupt').ok)
assert(saveGame(fresh,305,'primary',true).ok)
assert.deepEqual(read('primary'),fresh)
assert(!fresh.flags.completed && !fresh.flags.raidDone && !fresh.finale.plan)
const latest=continueGame()
assert(latest.ok && latest.source==='primary')
const broken=JSON.parse(raw)
delete broken.state.field
db.set(SAVE_KEY,JSON.stringify(broken))
assert(!readSlot('primary').ok && !saveGame(fresh,310).ok)
assert.equal(db.get(SAVE_KEY),JSON.stringify(broken))
console.log('M5 · day 7, postponement, visits, two endings, older runs, wrong slot, quota and protected migration OK')

// Fail the named write after the old archive has already been staged.
db.clear()
assert(archiveEnding(open,410).ok)
assert(saveGame(second,420).ok)
const originalEntries=[...db]
blocked='last-light-archiveOpen'
for(let retry=0;retry<2;retry++){
  assert(!archiveEnding(second,421).ok)
  const newGame=saveGame(fresh,422,'primary',true)
  assert(!newGame.ok && newGame.code==='archive')
  assert.deepEqual([...db],originalEntries)
}
blocked=''
const completed=continueGame()
assert(completed.ok && completed.source==='primary' && completed.state.flags.completed)
assert(archiveEnding(completed.state,423).ok)
const once=[...db]
assert(archiveEnding(completed.state,424).ok)
assert(archiveEnding(open,425).ok)
assert.deepEqual([...db],once)
assert.equal(pastEndings().length,1)
assert(saveGame(fresh,426,'primary',true).ok)
assert.equal(read('archiveOpen').worldSeed,second.worldSeed)
assert.equal(read(pastEndings()[0]).worldSeed,open.worldSeed)
db.clear()
assert(saveGame(closed,430,'interrupt').ok)
blocked='last-light-archiveClosed'
assert(!saveGame(fresh,431,'primary',true).ok)
assert.equal(read('interrupt').worldSeed,closed.worldSeed)
blocked=''
assert(saveGame(fresh,432,'primary',true).ok)
assert.equal(read('archiveClosed').worldSeed,closed.worldSeed)
assert(!read('archiveClosed').paused)
console.log('Review · named quota, pending interrupt, retry, idempotent archives, rollback and restart OK')

// A corrupt latest slot must not hide a healthy older copy or block a separate archive.
db.clear()
const named='last-light-archiveOpen'
assert(archiveEnding(open,500).ok)
assert(archiveEnding(second,501).ok)
db.set(named,'{broken')
assert(saveGame(open,502).ok)
const intact=[...db]
full=true
const found=archiveEnding(open,503)
assert(found.ok && found.pastEnding==='archiveOpen.500' && found.savedAt===500)
assert.deepEqual([...db],intact)
full=false
const resumed=saveGame(fresh,504,'primary',true)
assert(resumed.ok && resumed.pastEnding===found.pastEnding)
assert.equal(pastEndings().length,1)
assert.equal(db.get(named),'{broken')
assert.equal(read(found.pastEnding).worldSeed,open.worldSeed)

// Independent slot collision, failed write, retry on restart and idempotent re-read.
assert(saveGame(second,505).ok)
db.set(named+'.506','{reserved')
const beforeFailure=[...db]
blocked=named+'.507'
const pending=saveGame(fresh,506,'primary',true)
assert(!pending.ok && pending.code==='archive')
assert.deepEqual([...db],beforeFailure)
blocked=''
const retry=saveGame(fresh,506,'primary',true)
assert(retry.ok && retry.pastEnding==='archiveOpen.507')
assert.equal(db.get(named),'{broken')
assert.equal(db.get(named+'.506'),'{reserved')
assert.deepEqual(read(retry.pastEnding),second)
const afterRetry=[...db]
const savedAgain=archiveEnding(second,508)
assert(savedAgain.ok && savedAgain.pastEnding===retry.pastEnding && savedAgain.savedAt===506)
assert(!saveGame(closed,509,'archiveOpen').ok)
assert(!archiveEnding(fresh,510).ok)
assert.deepEqual([...db],afterRetry)
for(const protectedRaw of [JSON.stringify({schemaVersion:99}),JSON.stringify(broken)]){
  db.clear()
  db.set('last-light-archiveClosed',protectedRaw)
  assert(archiveEnding(open,520).ok)
  const extra=archiveEnding(closed,520)
  assert(extra.ok && extra.pastEnding==='archiveClosed.520')
  assert.equal(db.get('last-light-archiveClosed'),protectedRaw)
  assert.deepEqual(read(extra.pastEnding),closed)
  assert.deepEqual(read('archiveOpen'),open)
}
console.log('Review 2 · damaged latest, previous seed, alternate collision, quota, retry, future and failed migration protection OK')

// The UI needs both the fallback location and the outcome of the independent archive write.
db.clear()
assert(saveGame(open,530).ok)
db.set(INTERRUPT_KEY,'{truncated')
db.set(named,'{broken')
const originals=[...db]
const endingFallback=continueGame()
assert(endingFallback.ok && endingFallback.source==='primary' && endingFallback.state.flags.completed)
assert.match(endingFallback.message,/中断快照损坏.*回退至.*第一章尾声/)
full=true
const failedCopy=archiveEnding(endingFallback.state,531)
assert(!failedCopy.ok && failedCopy.code==='quota')
assert.deepEqual([...db],originals)
full=false
const copied=archiveEnding(endingFallback.state,532)
assert(copied.ok && copied.pastEnding==='archiveOpen.532')
assert.deepEqual(read(copied.pastEnding),open)
assert.deepEqual(archiveEnding(endingFallback.state,533),copied)
for(const [key,value] of originals) assert.equal(db.get(key),value)
console.log('Review 3 · interrupted ending fallback, quota and idempotent history copy OK')
