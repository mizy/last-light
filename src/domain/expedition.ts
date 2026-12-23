import type { ActiveEvent, EnemyState, EventChoice, ExpeditionState, GameState, ResourceId, ResourceState } from './game-state'
import type { ChoiceId, ExpeditionNodeId } from './content-ids'
import { canDepart, crewName, remember, vanStatus } from './shelter'
import { completeAid, encounter, fieldAttack, newCombat, note, tasks, tickCombat, withNoise, type Task } from './combat'
import { gateways, regions, roll, routes, type Region } from './field-map'

export type Receipt={
  region:Region; trip:number; result:'撤离'|'撤退'|'败退'; cargo:ResourceState; loot:ResourceState
  minutes:number; signed:boolean; summary:string
}
export type FieldState=typeof newCombat & {
  cleared:string[]; broken:string[]; trips:number; receipts:Receipt[]
  breach:number; delay:boolean
  remaining:Partial<Record<Region,{foes:EnemyState[]; breach:number}>>
}
const patrolSites=['region.logistics.workshop','region.logistics.raider_camp','region.lab.archive']
const alarmGoal='枪声引来犬群 · 侧翼增援，R 可撤回'
export function validBreach(s:GameState,node:string|undefined,left:number) {
  if(!node || !Number.isFinite(left) || left<0) return false
  if(node==='region.logistics.warehouse') return left<=32
  return left<=30 && patrolSites.includes(node) && !!s.flags['pursuit.'+node]
}
export const initialField:FieldState={...newCombat,cleared:[],broken:[],trips:0,receipts:[],remaining:{},breach:0,delay:false}
const weights={food:.5,water:.5,fuel:1,medicine:.5,materials:1,power:1,ammunition:.1}
const keys=Object.keys(weights) as ResourceId[]
const empty=():ResourceState=>({food:0,water:0,fuel:0,medicine:0,materials:0,power:0,ammunition:0})
export const capacity=(vehicle:boolean)=>vehicle?32:18
export const weight=(bag:ResourceState)=>keys.reduce((sum,k)=>sum+bag[k]*weights[k],0)
export const payload=(exp:ExpeditionState)=>weight(exp.loot)+weight(exp.carried)
export function gateway(s:GameState) {
  if(!canDepart(s)||s.district.room||s.mode!=='district'||s.enemies.length) return
  const p=s.player.position
  return (Object.keys(gateways) as Region[]).find(r=>Math.hypot(p.x-gateways[r].x,p.y-gateways[r].y)<82)
}

function pack(s:GameState,van:boolean) {
  const supply={...s.resources,fuel:Math.max(0,s.resources.fuel-(van?3:0))}
  const bag=van?{materials:5,food:6,water:6,medicine:2,power:0,ammunition:12,fuel:2}:
    {materials:3,food:4,water:4,medicine:1,power:0,ammunition:6,fuel:1}
  for(const k of keys) {
    bag[k]=Math.min(bag[k],Math.floor(supply[k]))
    supply[k]-=bag[k]
  }
  return {bag,supply}
}

export function departure(s:GameState):ActiveEvent {
  const van=vanStatus(s),gate=gateway(s)
  const line=(v:boolean)=>{
    const {bag}=pack(s,v)
    return `${v?'油 −3 · 15 分':'步行 60 分'} · 负重 ${weight(bag).toFixed(1)}/${capacity(v)} · 建材 ${bag.materials} 药 ${bag.medicine} 弹 ${bag.ammunition}`
  }
  const choices:EventChoice[]=[]
  if(gate==='logistics') choices.push(
    {id:'expedition.prepare.logistics',label:van.ready?'驾驶房车出发 · 东部物流':'徒步出发 · 东部物流',detail:line(van.ready)},
    {id:'expedition.prepare.radio',label:'确认徒步路线 · 物流区',detail:line(false)})
  if(gate!=='lab') choices.push({id:'expedition.prepare.relay',label:'北侧高架 · 徒步修复通信',detail:line(false)},
    {id:'expedition.prepare.relay_van',label:'北侧高架 · 房车通信队',detail:line(true),disabled:!van.ready})
  if(gate!=='relay') choices.push({id:'expedition.prepare.lab',label:'西侧路口 · 徒步取证',detail:line(false)},
    {id:'expedition.prepare.lab_van',label:'西侧路口 · 房车取证队',detail:line(true),disabled:!van.ready})
  choices.push({id:'expedition.prepare.rest',label:'在岗亭休息',detail:'经过 6 小时，恢复伤势'},
    {id:'shift.cancel',label:'返回街区',detail:'继续准备'})
  return {id:'expedition.prepare',title:'准备远征',speaker:'塞拉',choices,
    body:`主角与${crewName(s,s.shelter.companion)} · 寒冷 ${Math.round(s.player.cold)} · 房车${van.reason} · 耐久 ${s.vehicleHealth}/100 · 燃料 ${s.resources.fuel.toFixed(1)}。徒步更冷。完成沿途目标后到绿灯撤离，或脱战按 R 撤退。败退丢失全部携带物。`}
}

function objective(s:GameState):GameState {
  const node=s.buildings.find(b=>b.id===s.expedition?.currentNode)!
  return {...s,objective:(node.kind==='exit'?'跟随绿灯撤离 · ':'前往 ')+node.name}
}
function mapFor(region:Region,field:FieldState) {
  return routes[region].map(b=>({...b,looted:field.cleared.includes(b.id),repaired:b.repaired||field.cleared.includes(b.id)}))
}
export function depart(s:GameState,id:ChoiceId):GameState {
  const vehicle=id.endsWith('_van')||id==='expedition.prepare.logistics' && vanStatus(s).ready
  const mode=id.includes('.relay')?'relay':id.includes('.lab')?'lab':'logistics'
  const {bag,supply}=pack(s,vehicle)
  const field={...s.field,...newCombat,trips:s.field.trips+1}
  const buildings=mapFor(mode,field),entrance=buildings[0],position=entrance.position
  const expedition:ExpeditionState={vehicle,carried:bag,loot:empty(),objectiveDone:false,driverRescued:false,
    currentNode:entrance.id as ExpeditionNodeId,startedAt:s.clock.absoluteMinutes}
  for (const who of ['lin_zhixia','xu_xingyao'] as const)
    if (!s.shelter.history[who].length) s=remember(s,who,'出发前未能会面，本次远征没有专业支援。')
  const party=s.characters.filter(c=>c.id===s.shelter.companion && c.alive && c.joined)
    .map(c=>({...c,position:{x:position.x,y:position.y+28},active:true}))
  const rates={...s.shelter.rates,transit:s.shelter.rates.transit+(vehicle?3:0)}
  return note(objective({...s,expedition,mode,field,resources:supply,phase:'expedition',buildings,inactiveBuildings:s.buildings,
    enemies:[],player:{...s.player,position},party,characters:s.characters.map(c=>party.find(p=>p.id===c.id)??c),
    shelter:{...s.shelter,order:'follow',rates}}),regions[mode]+(vehicle?' · 房车抵达，燃料 −3':' · 徒步到达，留意低温。'))
}

export function nodeEvent(s:GameState):ActiveEvent|null {
  const exp=s.expedition
  if(!exp || s.field.breach || s.field.task || s.enemies.length || !s.player.health) return null
  const n=s.buildings.find(b=>b.id===exp.currentNode)
  if(!n || n.looted || Math.hypot(n.position.x-s.player.position.x,n.position.y-s.player.position.y)>=82) return null
  const carried=exp.carried
  const sela=s.party[0]
  const present=s.shelter.order==='follow' && s.shelter.companion==='sela' && sela?.id==='sela' &&
    sela.joined && sela.active && sela.alive && sela.health>0 && !s.field.companionDown &&
    Math.hypot(sela.position.x-n.position.x,sela.position.y-n.position.y)<82
  const event=(body:string,choices:EventChoice[]):ActiveEvent=>({
    id:n.kind==='logistics'?'region.logistics':exp.currentNode,title:n.name,
    body:patrolSites.includes(exp.currentNode)?body+'正面交火时噪音达 3，会引来持续 30 秒的犬群追击。':body,
    choices:[...choices,{id:'shift.cancel',label:'暂时离开',detail:'返回现场'}]})
  switch(exp.currentNode) {
    case 'region.logistics.tollgate':return event('横杆冻在雪里，左边能看见一条旧车辙。',[
      {id:'region.logistics.tollgate.clear_road',label:'用建材清理道路',detail:'建材 −2 · 2 小时',disabled:carried.materials<2},
      {id:'region.logistics.tollgate.detour',label:'绕行',detail:'寒冷 +1 · 4 小时'},
      {id:'region.logistics.tollgate.ram',label:'驾驶房车撞开',detail:'耐久 −15 · 噪音 +2',disabled:!exp.vehicle||s.vehicleHealth<=15}])
    case 'region.logistics.warehouse':return event('灰壳犬正在货架间巡逻。食物和燃料压在里面。',[
      {id:'region.logistics.warehouse.stealth',label:'潜入搜刮',detail:'沿后墙慢行 · 1 小时'},
      {id:'region.logistics.warehouse.light',label:'使用照明和火焰',detail:'燃料 −1 · 噪音 +1',disabled:carried.fuel<1},
      {id:'region.logistics.warehouse.combat',label:'战斗',detail:'守住卷门 32 秒 · 强光可逼退犬群'},
      {id:'region.logistics.warehouse.abandon',label:'放弃仓库',detail:'不带走补给'}])
    case 'region.logistics.workshop':return event('辐甲兽守住配电柜，等它冲过来时往侧面躲。',[
      {id:'region.logistics.workshop.stealth',label:'潜入拿走零件',detail:'绕路 4 小时 · 基础零件'},
      {id:'region.logistics.workshop.repair_power',label:'修复车间电源',detail:'建材 −1 · 噪音 +2 · 更多零件',disabled:carried.materials<1},
      {id:'region.logistics.workshop.combat',label:'攻击弱点',detail:'冲撞后破甲 3 秒 · 更多零件'}])
    case 'region.logistics.raider_camp':return event('两名流寇和头目瞄准了路口。交涉、潜行或借货箱靠近。',[
      {id:'region.logistics.raider_camp.food',label:'交出食物谈判',detail:'食物 −4，敌意降低',disabled:carried.food<4},
      {id:'region.logistics.raider_camp.ammunition',label:'交出弹药买路',detail:'弹药 −2，换实验区口信',disabled:carried.ammunition<2},
      {id:'region.logistics.raider_camp.intimidate',label:'让塞拉出面',detail:present?'亮出标记，会暴露地堡':'需要塞拉能行动并跟随到营地。可暂时离开等她赶来',disabled:!present},
      {id:'region.logistics.raider_camp.stealth',label:'潜入绕过',detail:'时间 +3 小时'},
      {id:'region.logistics.raider_camp.combat',label:'战斗',detail:'击倒头目，敌意上升'}])
    case 'region.logistics.parking':return event('司机被困在驾驶室，手里攥着实验区的旧路线图。',[
      {id:'region.logistics.parking.rescue_driver',label:'救援司机',detail:'药品 −1 · 护送 12 小时，获得完整路线',disabled:carried.medicine<1},
      {id:'region.logistics.parking.water',label:'给司机净水',detail:'净水 −1 · 只得到口信',disabled:carried.water<1},
      {id:'region.logistics.parking.abandon_driver',label:'放弃司机',detail:'错失口信，仍可从西侧调查'}])
    case 'region.relay.mast':return event('中继塔的天线在风里打转。巡逻犬已靠近北坡。',[
      {id:'region.relay.mast.repair',label:'绕开犬群，重接线路',detail:s.flags.xuFound?'许星遥标注了端子 · 3 秒':'手摇充电 · 6 秒，可取消'},
      {id:'region.relay.mast.combat',label:'迎击犬群',detail:'清场后接通中继，回收电池'}])
    case 'region.lab.archive':return event('掠夺者小队带着狙击手。隔离层破裂，取证会留下伤势。',[
      {id:'region.lab.archive.scan',label:'绕过岗哨，提取记录',detail:s.flags.driverRoute||s.flags.relayOnline?'已知内线 · 4 秒 · 轻伤':'强穿污染带 · 8 秒 · 重伤'},
      {id:'region.lab.archive.combat',label:'夺取密封样本',detail:'交火 · 避免污染，取得额外药品'}])
    case 'region.logistics.exit':return event('绿灯亮了。清点随身物资后可以上路。',[
      {id:'region.logistics.exit.evacuate',label:'现在撤离',detail:'将物资送至地堡等待清点'},
      {id:'region.logistics.exit.continue',label:'继续深入',detail:'搜查备用箱 · 6 秒，可取消，可能暴露行踪',disabled:!!s.flags.extraCache},
      {id:'region.logistics.exit.return_raider_camp',label:'回到流寇营地',detail:'折返营地找追踪器 · 可直接撤离',disabled:!!(s.flags.trackerRemoved||s.flags.tracking)}])
    case 'region.lab.exit':return event('沿河堤离开隔离带。',[{id:'region.lab.exit.evacuate',label:'带证据撤离',detail:'回到地堡清点'}])
    case 'region.relay.exit':return event('最后一班索道等在山口。',[{id:'region.relay.exit.evacuate',label:'乘索道撤离',detail:'回到地堡清点'}])
    default:return null
  }
}

function collect(s:GameState,items:Partial<ResourceState>) {
  const exp=s.expedition!,loot={...exp.loot}
  let room=capacity(exp.vehicle)-payload(exp),full=false
  for(const k of keys) {
    const qty=items[k]??0
    const n=Math.max(0,Math.min(qty,Math.floor((room+.00001)/weights[k])))
    loot[k]+=n
    room-=n*weights[k]
    if(n<qty) full=true
  }
  const next={...s,expedition:{...exp,loot}}
  return full?note(next,'背包已满，多余物资留在雪里。','warning'):next
}
function progress(s:GameState,detail:string) {
  const exp=s.expedition!
  const here=s.buildings.find(b=>b.id===exp.currentNode)!
  const remaining={...s.field.remaining}
  if(here.kind!=='entrance') delete remaining[s.mode as Region]
  const field={...s.field,remaining,cleared:here.kind==='entrance'?s.field.cleared:[...s.field.cleared,here.id]}
  const buildings=mapFor(s.mode as Region,field)
  const current=buildings.find(b=>b.kind!=='entrance'&&!b.looted)!
  const explored=s.explored.includes(here.id)?s.explored:[...s.explored,here.id]
  return note(objective({...s,field,buildings,selectedTargetId:null,explored,
    expedition:{...exp,currentNode:current.id as ExpeditionNodeId}}),detail+' · 前往'+current.name,'success')
}
export function enterNode(s:GameState):GameState {
  if(s.mode==='district'||!s.expedition||s.field.task) return s
  if(!s.expedition.currentNode.endsWith('.entrance')) return {...s,currentEvent:nodeEvent(s)}
  return progress(s,'沿路标前进，已清点的地点不会补货')
}

export function extract(s:GameState,result:Receipt['result']):GameState {
  if(!s.expedition || s.mode==='district') return s
  const {mode,expedition:exp}=s,loss=result==='败退',mate=s.party[0]
  const cargo=empty(),remaining={...s.field.remaining}
  for(const k of keys) cargo[k]=exp.carried[k]+exp.loot[k]
  if(s.enemies.length || s.field.breach) remaining[mode]={foes:s.enemies,breach:s.field.breach}
  const minutes=loss?180:result==='撤退'?90:exp.vehicle?15:60
  const summary=`${regions[mode]} · ${result} · ${exp.vehicle?'房车':'徒步'} · ${minutes} 分钟 · ${loss?'丢失':'带回'} ${weight(cargo).toFixed(1)} 负重${exp.driverRescued?' · 司机获救':''}${exp.objectiveDone?' · 已完成目标':''}`
  const receipt:Receipt={region:mode,trip:s.field.trips,result,cargo,loot:exp.loot,minutes,summary,signed:false}
  const field={...s.field,...newCombat,breach:0,delay:false,remaining,receipts:[receipt,...s.field.receipts].slice(0,12)}
  const player={...s.player,position:{x:835,y:755},alive:true,health:loss?25:s.player.health,injury:Math.min(3,s.player.injury+Number(loss))}
  const characters=s.characters.map(c=>c.id===mate?.id?{...mate,position:{x:875,y:755},health:Math.max(25,mate.health),injury:Math.min(3,mate.injury+Number(!mate.health))}:c)
  const next:GameState={...s,field,mode:'district',phase:'return',player,characters,buildings:s.inactiveBuildings,
    inactiveBuildings:mapFor('logistics',field),expedition:null,enemies:[],party:[],selectedTargetId:null,
    paused:false,pausedBy:null,currentEvent:null,shelter:{...s.shelter,order:'follow'},
    flags:{...s.flags,tracking:false,driverRescued:s.flags.driverRescued||exp.driverRescued,returnPending:true},
    objective:'回地堡签收远征账单 · 清点、治疗与床位'}
  return note(remember(next,s.shelter.companion,summary),summary,loss?'danger':'info')
}

export function signReceipt(s:GameState):GameState {
  const [last,...rest]=s.field.receipts
  if(!last||last.signed||!s.flags.returnPending) return s
  const resources={...s.resources}
  if(last.result!=='败退') for(const k of keys) resources[k]+=last.cargo[k]
  return {...s,resources,field:{...s.field,receipts:[{...last,signed:true},...rest]}}
}

function resolveSite(s:GameState,id:ChoiceId|'won'|'repair'|'scan'):GameState {
  const exp={...s.expedition!,carried:{...s.expedition!.carried}},flags={...s.flags}
  const c=exp.carried,bonus=roll(s.worldSeed,exp.currentNode)%3
  let next={...s,expedition:exp,flags} as GameState
  let detail='道路已经打通'
  switch(exp.currentNode) {
    case 'region.logistics.tollgate':
      if(id.endsWith('.clear_road')) c.materials-=2
      if(id.endsWith('.ram')) next=withNoise({...next,vehicleHealth:s.vehicleHealth-15},2)
      if(id.endsWith('.detour')) next.player={...s.player,cold:Math.min(100,s.player.cold+1)}
      break
    case 'region.logistics.warehouse':
      if(id.endsWith('.abandon')) break
      if(id.endsWith('.light')) { c.fuel--;next=withNoise(next,1) }
      next=collect(next,{food:6,fuel:id.endsWith('.light')?2:3,ammunition:bonus})
      flags.warehouseLooted=true
      detail='仓库补给已装包'
      break
    case 'region.logistics.workshop':
      if(id.endsWith('.repair_power')) { c.materials--;next=withNoise(next,2) }
      exp.objectiveDone=true
      flags.workshopCleared=true
      next=collect(next,{materials:(id.endsWith('.stealth')?2:4)+bonus})
      detail='带走车间零件'
      break
    case 'region.logistics.raider_camp': {
      if(id.endsWith('.food')) c.food-=4
      if(id.endsWith('.ammunition')) { c.ammunition-=2;flags.labRumor=true }
      flags.raiderCampResolved=true
      flags.raiderHostile=id==='won'||id.endsWith('.intimidate')
      const threat=s.settlement.threat+(flags.raiderHostile?8:id.endsWith('.stealth')?0:-3)
      next.settlement={...s.settlement,threat:Math.max(0,Math.min(100,threat))}
      detail=flags.raiderHostile?'有人记下了你们的标记':'绕开营地火线'
      break
    }
    case 'region.logistics.parking':
      if(id.endsWith('.rescue_driver')) {
        c.medicine--; exp.driverRescued=true;flags.driverRoute=true
        detail='司机获救，给了你实验区内线路图'
      } else if(id.endsWith('.water')) {
        c.water--;flags.labRumor=true;detail='司机留下口信，西边还有灯'
      } else {flags.driverMissed=true;detail='司机留在雪地里'}
      next=collect(next,{materials:1})
      break
    case 'region.relay.mast':
      flags.relayOnline=true;exp.objectiveDone=true
      next=collect(next,{power:3+bonus+(id==='won'?2:0)})
      if(flags.xuFound) next=remember(next,'xu_xingyao','按她标出的端子接通了中继塔。')
      detail='中继恢复，截获实验区频段'
      break
    case 'region.lab.archive': {
      flags.labEvidence=true;exp.objectiveDone=true
      const harm=flags.driverRoute||flags.relayOnline?1:2
      if(id==='scan') next.player={...s.player,health:Math.max(1,s.player.health-harm*15),injury:Math.min(3,s.player.injury+harm)}
      else {flags.labBattle=true;flags.raiderHostile=true;next.settlement={...s.settlement,threat:Math.min(100,s.settlement.threat+10)}}
      next=collect(next,{medicine:bonus+(id==='won'?4:2)})
      detail=id==='won'?'取回密封样本':'带回污染记录，伤势 +'+harm
      break
    }
  }
  return progress(next,detail)
}

export function resolveField(s:GameState,id:ChoiceId):{state:GameState;minutes:number} {
  if(id==='region.logistics.exit.return_raider_camp') {
    return {state:{...s,objective:'折返营地检查追踪器，或从绿灯撤离',flags:{...s.flags,tracking:true}},minutes:0}
  }
  if(id.endsWith('.evacuate')) {
    const state=extract(s,'撤离')
    return {state,minutes:state.field.receipts[0].minutes}
  }
  if(id.endsWith('.combat')) {
    const region=s.mode as Region
    const remaining={...s.field.remaining},saved=remaining[region]
    delete remaining[region]
    const kind=region==='lab'||id.includes('camp')?'流寇':id.includes('workshop')?'辐甲兽':'灰壳犬'
    const start=encounter({...s,field:{...s.field,remaining}},kind)
    const breach=saved?.breach??(id.includes('warehouse')?32:0)
    const state={...start,enemies:saved?.foes??start.enemies,field:{...start.field,breach}}
    return {state:breach?{...state,objective:id.includes('warehouse')?'守住仓库卷门 · 留在灯柱附近':alarmGoal}:state,minutes:0}
  }
  const work:Partial<Record<ChoiceId,[Task,number]>>={
    'region.relay.mast.repair':['repair',s.flags.xuFound?3:6],
    'region.lab.archive.scan':['scan',s.flags.driverRoute||s.flags.relayOnline?4:8],
    'region.logistics.exit.continue':['salvage',6],

  }
  const job=work[id]
  if(job) {
    const [task,left]=job
    return {state:note({...s,field:{...s.field,task:{id:task,left}}},tasks[task]+'中 · 移动或取消可中断'),minutes:0}
  }
  const costs:Partial<Record<ChoiceId,number>>={
    'region.logistics.parking.rescue_driver':720,
    'region.logistics.tollgate.clear_road':120,'region.logistics.tollgate.detour':240,
    'region.logistics.warehouse.stealth':60,'region.logistics.workshop.stealth':240,
    'region.logistics.raider_camp.stealth':180,
  }
  const next=resolveSite(s,id)
  const minutes=costs[id]??15
  return s.field.delay?{state:note({...next,field:{...next.field,delay:false}},'警戒封锁 · 绕路多用两小时。','warning'),minutes:minutes+120}:{state:next,minutes}
}

function victory(s:GameState):GameState {
  const node=s.expedition!.currentNode
  const marker='pursuit.'+node
  if(s.field.pursuit && !s.flags[marker]) {
    s={...s,field:{...s.field,pursuit:false,delay:true},settlement:{...s.settlement,threat:Math.min(100,s.settlement.threat+4)}}
    // A loud site gets one pack in three waves, even after a mid-pursuit retreat.
    if(patrolSites.includes(node)) {
      const chase=encounter({...s,flags:{...s.flags,[marker]:true}},'灰壳犬')
      return note({...chase,objective:alarmGoal,field:{...chase.field,breach:30},
        enemies:chase.enemies.slice(0,1)},'警戒已满，犬群循声赶来。下一波在 10 秒后。','danger')
    }
    if(!s.flags.pursued && roll(s.worldSeed,node)%2) {
      const chase=encounter({...s,flags:{...s.flags,pursued:true}},'灰壳犬')
      return note({...chase,enemies:chase.enemies.slice(0,1)},'枪声引来追兵！','danger')
    }
  }
  return resolveSite(s.field.pursuit?{...s,field:{...s.field,pursuit:false}}:s,'won')
}

export function attackOnRoute(s:GameState,ranged:boolean) {
  const next=fieldAttack(s,ranged)
  return !s.field.breach&&s.enemies.length&&!next.enemies.length?victory(next):next
}
export function runField(s:GameState,dt:number):GameState {
  let next=tickCombat(s,dt)
  if(!next.player.alive) return next
  if(s.field.breach>0) {
    const old=s.field.breach
    const nearby=s.expedition!.currentNode!=='region.logistics.warehouse' || Math.hypot(s.player.position.x-500,s.player.position.y-220)<136
    const breach=nearby?Math.max(0,old-dt):old
    next.field={...next.field,breach}
    for(const time of [20,8]) {
      if(old>time && breach<=time) {
        const dog=encounter(next,'灰壳犬').enemies[time===20?1:2]
        next=note({...next,enemies:[...next.enemies,{...dog,id:'flank-'+time}]},'侧巷有犬吠！','warning')
      }
    }
  }
  if((s.enemies.length||s.field.breach)&&!next.field.breach&&!next.enemies.length) next=victory(next)
  const t=next.field.task
  if(!t) return next
  if(t.left>dt+1e-7) return {...next,field:{...next.field,task:{...t,left:t.left-dt}}}
  next={...next,field:{...next.field,task:null}}
  switch(t.id) {
    case 'escape':return extract(next,'撤退')
    case 'repair':case 'scan':return resolveSite(next,t.id)
    case 'salvage':{
      const risk=roll(s.worldSeed,'spare')%2===0
      const state=collect({...next,flags:{...next.flags,extraCache:true},
        settlement:{...next.settlement,threat:Math.min(100,next.settlement.threat+(risk?6:1))}},
        {medicine:2,materials:2,fuel:risk?2:1})
      return note(state,risk?'备用箱已清空，灯光暴露行踪，敌意 +6。':'备用箱已清空。')
    }
    case 'trail':return note({...next,objective:'跟随绿灯撤离',flags:{...next.flags,tracking:false,trackerRemoved:true},settlement:{...next.settlement,threat:Math.max(0,next.settlement.threat-4)}},'拆下追踪器，威胁 −4。')
    case 'station':return next
    default:return completeAid(next,t.id)
  }
}
