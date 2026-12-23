import type { ActiveEvent, EventChoice, GameState } from './game-state'
import type { ChoiceId } from './content-ids'
import type { Vec2 } from './types'

export const CREW = ['sela','eve','lin_zhixia','xu_xingyao'] as const
export type CrewId = typeof CREW[number]
export const patientNames = ['周岚','陈川'] as const
export const REPLIES = ['pending','reply','repair','ignore','missed'] as const
export const ORDERS = ['follow','guard','return'] as const
export type Patient = { injury:number; treatedAt:number | null }
export type Consumption = { food:number; water:number; power:number; fuel:number; filtered:number; generated:number; aidFood:number; aidWater:number; installation:number; transit:number }
export type DailyReport = Consumption & { day:number; medicine:number; notes:string[]; text:string }
export type ShelterState = {
  response: typeof REPLIES[number]
  companion: 'sela' | 'eve'
  order: typeof ORDERS[number]
  patients: Patient[]
  history: Record<CrewId,string[]>
  rates: Consumption
  reports: DailyReport[]
  needs: { hunger:number; thirst:number; fatigue:number; stress:number }
  lastGuard:number | null
}
const blankRates = (): Consumption => ({food:0,water:0,power:0,fuel:0,filtered:0,generated:0,aidFood:0,aidWater:0,installation:0,transit:0})
export const initialShelter: ShelterState = {
  response:'pending',companion:'sela',order:'follow',patients:[],
  history:{sela:['护契生效，随你核对地堡预警。'],eve:[],lin_zhixia:[],xu_xingyao:[]},
  rates:blankRates(),reports:[],needs:{hunger:0,thirst:0,fatigue:0,stress:0},lastGuard:null,
}
export const dutyDay = (s:GameState) => Math.floor((s.clock.absoluteMinutes-360)/1440)
export const canDepart = (s:GameState) => (s.phase === 'shelter' || s.phase === 'upgrade') && s.flags.shelterSettled && s.flags.eveContact && dutyDay(s)>=4
export const atWard = (s:GameState) => s.district.room === 'bunker' && s.district.night === 'sealed'
export const crewName = (s:GameState,id:CrewId) => s.characters.find(c=>c.id===id)!.name
const meter = (v:number) => Math.max(0,Math.min(100,v))
export function remember(s:GameState,id:CrewId,text:string):GameState {
  const h=s.shelter.history
  if (h[id].some(line=>line.endsWith(text))) return s
  return {...s,shelter:{...s.shelter,history:{...h,[id]:[...h[id],`第 ${s.clock.day} 天 · ${text}`]}}}
}
export const arrivals = (s:GameState) => s.flags.gateSealed && !s.flags.eveContact && dutyDay(s)>=3
export const hasClue = (s:GameState) => !!(s.flags.eveAccepted || s.flags.eveClue || s.district.searched.includes('water'))
export function patientPlace(s:GameState,i:number) {
  if (s.flags.evacuated && !s.flags.eveRefused) return '维护通道'
  if (s.flags.eveAccepted) return i+4 <= s.settlement.capacity ? '医疗区' : '门厅缺床'
  if (s.flags.eveAided) return '车库暖棚'
  if (s.flags.eveOutside) return '门外风棚'
  return s.flags.eveRefused ? '已离开' : '门外等候'
}
export function occupancy(s:GameState) {
  const names = ['主角','塞拉']
  if (s.flags.eveAccepted) names.push('伊芙',...patientNames)
  if(s.flags.newNeighbours) names.push('电台员','引路人')
  return names.map((name,i)=>({name,bed:i<s.settlement.capacity ? i+1 : null}))
}
export function shelterObjective(s:GameState) {
  const day=dutyDay(s)
  if (!s.flags.shelterSettled) return '前往地堡完成灾后结算'
  if (s.flags.eveContact) return day<4 ? '回地堡休息，第四天清晨开放环线检查站' : '前往环线检查站，徒步或乘房车出发'
  if (day>=3) return '伊芙携两名伤员到达，回地堡门口接应'
  if (day===2 && s.shelter.response==='pending') return '收到水站呼号 · 在地堡门口处理求救信号'
  if (day===2) return '第三天 06:00 接应伤员 · 可去医院和维修厂寻找帮手'
  return s.flags.signal ? '已锁定呼号 · 明早回地堡收听，F 入堡经营' : '去咖啡厅寻找呼号，或在地堡等到明早'
}

export function facilities(s:GameState) {
  const outage=s.finale.outageUntil>s.clock.absoluteMinutes
  const gen=!outage && !!s.flags.gridOnline && s.resources.fuel>0
  const supply = gen ? (s.flags.prepGeneratorRepaired ? 8 : 6) : 0
  const bank=s.resources.power
  const connected=!outage && !!s.flags.gridOnline
  const online=connected && (gen || bank>0)
  const water=!!(s.flags.prepWaterRepaired || s.flags.pumpRepaired || s.bunkerUpgrades.water)
  const pump=water && online && (gen || bank>=1)
  const medical=s.bunkerUpgrades.medical && online && (gen || bank>=2)
  const shop=s.bunkerUpgrades.workshop && online && (gen || bank>=3)
  return {gen,online,water,pump,medical,shop,supply,production:pump ? (s.bunkerUpgrades.water ? 5 : 3) : 0}
}
export function vanStatus(s:GameState) {
  const {vehicleUnavailable,vehicleRepaired,xuFound} = s.flags
  const repaired=vehicleRepaired && !vehicleUnavailable && s.vehicleHealth>0
  const cost=xuFound || facilities(s).shop ? 2 : 4
  const ready=repaired && s.resources.fuel>=3
  const reason=vehicleUnavailable ? '已拆解' : !repaired ? '待修' : ready ? '可驾驶' : '燃料不足 3'
  return {cost,ready,reason,canRepair:!vehicleUnavailable && !repaired && s.resources.materials>=cost}
}
export function repairVan(s:GameState):GameState {
  const v=vanStatus(s)
  if (!v.canRepair) return s
  const next={...s,flags:{...s.flags,vehicleRepaired:true}, vehicleHealth:s.vehicleMaxHealth,
    resources:{...s.resources,materials:s.resources.materials-v.cost}}
  return s.flags.xuFound ? remember(next,'xu_xingyao','复用线束，省下两份建材，房车可以启动了。') : next
}

// The simulation splits a tick at fuel exhaustion and load-shedding thresholds.
export function nextSupplyChange(s:GameState) {
  if (!s.flags.disasterStarted) return Infinity
  const f=facilities(s)
  if (s.finale.outageUntil>s.clock.absoluteMinutes) return s.finale.outageUntil-s.clock.absoluteMinutes
  if (f.gen) return s.resources.fuel*1440
  if (!f.online) return Infinity
  const load=2+Number(f.pump)+Number(f.medical)+Number(f.shop)
  const threshold=f.shop ? 3 : f.medical ? 2 : f.pump ? 1 : 0
  return (s.resources.power-threshold+1e-8)*1440/load
}

export function runShelter(s:GameState, minutes:number):GameState {
  const dt=minutes/1440
  const r={...s.resources}, f=facilities(s)
  const extra=Math.max(0,s.settlement.population-s.settlement.capacity)
  const people=s.settlement.population+extra
  const reserved=s.shelter.response==='reply' && dutyDay(s)===2 ? 2 : 0
  const food=Math.min(r.food,people*dt)
  const fuel=f.gen ? Math.min(dt,r.fuel) : 0
  const generated=f.supply*fuel
  const power=f.online ? Math.min(r.power+generated,dt*(2+Number(f.pump)+Number(f.medical)+Number(f.shop))) : 0
  const filtered=f.production*dt
  const water=Math.min(r.water+filtered,(people+reserved)*dt)
  r.food=Math.max(0,r.food-food)
  r.water=Math.max(0,r.water+filtered-water)
  r.fuel=r.fuel-fuel<1e-9 ? 0 : r.fuel-fuel
  r.power=r.power+generated-power<1e-8 ? 0 : r.power+generated-power
  const totals={...s.shelter.rates}, used={food,water,power,fuel,generated,filtered}
  for(const k of Object.keys(used) as (keyof typeof used)[]) totals[k]+=used[k]
  const shortageFood=Math.max(0,dt-food/people), shortageWater=Math.max(0,dt-water/(people+reserved))
  const n=s.shelter.needs
  const needs={hunger:meter(n.hunger+shortageFood*60-dt*5),thirst:meter(n.thirst+shortageWater*75-dt*5),
    fatigue:meter(n.fatigue+dt*30),stress:meter(n.stress+extra*dt*10+(shortageFood+shortageWater)*24)}
  const cold=s.mode!=='district' ? s.player.cold : meter(s.player.cold+dt*(s.district.room==='bunker' && f.online ? -95 : s.district.room ? -18 : 38))
  const penalty=shortageFood*12+shortageWater*18
  return {...s,resources:r,shelter:{...s.shelter,rates:totals,needs},
    player:{...s.player,cold,health:s.player.alive && s.player.health ? Math.max(1,s.player.health-penalty) : s.player.health},
    settlement:{...s.settlement,morale:meter(s.settlement.morale-extra*dt-penalty/2),
      security:meter(s.settlement.security-extra*dt)}}
}

export function tend(s:GameState,index:number,automatic=false):GameState {
  const p=s.shelter.patients[index]
  if (!p || s.flags.evacuated || !s.flags.eveAccepted || !p.injury || p.treatedAt===dutyDay(s) || s.resources.medicine<1 ||
    (automatic && (!facilities(s).medical || patientPlace(s,index)!=='医疗区'))) return s
  const patients=s.shelter.patients.slice()
  patients[index]={injury:Math.max(0,p.injury-(s.flags.linFound ? 2 : 1)),treatedAt:dutyDay(s)}
  const next={...s,resources:{...s.resources,medicine:s.resources.medicine-1},
    district:{...s.district,medicineUsed:s.district.medicineUsed+1},shelter:{...s.shelter,patients}}
  return s.flags.linFound ? remember(next,'lin_zhixia',`为${patientNames[index]}换药，伤势降至 ${patients[index].injury}。`) : next
}
export function dawnReport(s:GameState):GameState {
  const day=dutyDay(s)
  const notes:string[]=[]
  let next=s
  if (day===2 && s.flags.gateSealed && !s.flags.eveContact) {
    next={...next,flags:{...next.flags,signal:true}}
    notes.push('水站求救，今日可回电')
  }
  if (arrivals(s) && !next.shelter.patients.length) {
    const response=next.shelter.response==='pending' ? 'missed' : next.shelter.response
    const delayed=response!=='reply' || s.flags.prepSignalIgnored
    const damage=Number(delayed)-Number(!!s.flags.prepMedicineReady)
    const patients=[{injury:2+damage,treatedAt:null},{injury:1+damage,treatedAt:null}]
    next=remember({...next,shelter:{...next.shelter,response,patients},flags:{...next.flags,signal:true}},'eve','带周岚和陈川抵达门外，等待你的决定。')
    next={...next,characters:next.characters.map(c=>c.id==='eve'?{...c,position:{x:765,y:729}}:c)}
    notes.push('两名伤员抵达门外')
  } else if (s.flags.evacuated && !s.flags.eveRefused) {
    notes.push('伤员已转至维护通道，保留原床位')
  } else if (s.shelter.patients.length && (s.flags.eveOutside || !s.flags.eveContact)) {
    next={...next,shelter:{...next.shelter,patients:s.shelter.patients.map(p=>({...p,injury:Math.min(3,p.injury+1)}))}}
    notes.push('露宿受冻，伤势恶化')
  }
  if (s.flags.eveAccepted && s.bunkerUpgrades.medical) {
    for (const i of [0,1]) {
      const healed=tend(next,i,true)
      if (healed!==next) { next=healed; notes.push(`夜间换药 · ${patientNames[i]}`); break }
    }
  }
  const beds=occupancy(next).filter(b=>!b.bed)
  if (beds.length) notes.push(`伤员缺床 · ${beds.map(b=>b.name).join('、')}，额外耗水粮，士气和安全下降`)
  const f=facilities(next)
  if (!f.online) notes.push('停电')
  else if (!f.gen) notes.push('燃料耗尽，正在用蓄电')
  if (!f.pump) notes.push('净水停产')
  if (!next.resources.food || !next.resources.water) notes.push('补给短缺')
  if (!next.resources.medicine && s.flags.eveAccepted) notes.push('缺药')
  const u=next.shelter.rates, medicine=next.district.medicineUsed
  if(u.aidFood || u.aidWater) notes.push(`另发救援配给 · 食物 −${u.aidFood.toFixed(1)}，水 −${u.aidWater.toFixed(1)}`)
  if(u.installation) notes.push(`设备安装另耗电 ${u.installation}`)
  if(u.transit) notes.push(`交通另耗燃料 ${u.transit}`)
  const text=`第 ${day} 天 06:00 日报 · 食物 −${u.food.toFixed(1)}　净水 −${u.water.toFixed(1)} / +${u.filtered.toFixed(1)}　电力 −${u.power.toFixed(1)} / +${u.generated.toFixed(1)}　燃料 −${u.fuel.toFixed(1)}　治疗用药 ${medicine}　${notes.join(' · ')}`
  const report={...u,day,medicine,notes,text}
  const reports=[report,...s.shelter.reports].slice(0,7)
  const updated={...next,reportStart:{...next.resources},lastReportAt:s.clock.absoluteMinutes,
    district:{...next.district,medicineUsed:0},shelter:{...next.shelter,reports,rates:blankRates()}}
  return {...updated,objective:s.phase==='shelter' ? shelterObjective(updated) : updated.objective}
}

const cancel:EventChoice={id:'shift.cancel',label:'暂时离开',detail:'不改变安排'}
export function shiftEvent(s:GameState):ActiveEvent {
  const day=dutyDay(s), v=vanStatus(s)
  if (day===2 && !s.flags.eveContact && s.shelter.response==='pending') return {
    id:'shelter.signal',speaker:'伊芙',title:'水站呼号 · 第二天',body:'“我带着两名伤员。听到的话，请把灯留到明早。”',
    choices:[
      {id:'signal.reply',label:'立即回应',detail:'信任 +3，按每天 2 份水的速率备水至明早，减轻伤势'},
      {id:'signal.repair',label:'先检修房车',detail:`${v.reason} · ${v.ready || s.flags.vehicleRepaired ? '检查车况' : '建材 −'+v.cost}，耗时 90 分钟`,disabled:!!s.flags.vehicleUnavailable || (!s.flags.vehicleRepaired && !v.canRepair)},
      {id:'signal.ignore',label:'保持无线电静默',detail:'保留物资，伤员会受冻'},cancel,
    ]}
  return {id:'shelter.shift',title:'交接班',body:shelterObjective(s),speaker:'塞拉',choices:[
    {id:'shift.wait',label:'休息到下次日报',detail:`第 ${day+1} 天 06:00 · 库存持续消耗`},
    {id:'shift.rest',label:'短休六小时',detail:'恢复体力，缓解疲劳和寒冷'},cancel,
  ]}
}
export function crewEvent(_s:GameState,lin:boolean):ActiveEvent {
  return {id:lin ? 'crew.lin':'crew.xu',speaker:lin ? '林知夏':'许星遥',title:lin ? '急诊室的白灯':'最后一把扳手',
    body:lin ? '“我不能离开急诊室太久。要是有人能来接班，我就去你那儿巡床。”' : '“我能修好那台发电机。房车还在的话，我也能替你省点材料。”',
    choices:[
      {id:'crew.invite',label:lin ? '邀请林知夏轮诊':'邀请许星遥值班',detail:lin ? '帮她交班 60 分钟，每份药可减两级伤势':'帮她运工具 60 分钟，修车建材降至 2，协助供电'},
      {id:'crew.decline',label:'让她留在原岗位',detail:'本章不再邀请，仍可自行处理'},cancel,
    ]}
}
export function careEvent(s:GameState):ActiveEvent {
  const extra=s.settlement.population>s.settlement.capacity
  const choices:EventChoice[]=patientNames.map((name,i)=>{
    const p=s.shelter.patients[i]
    const reason=s.flags.evacuated ? '已转移' : !p?.injury ? '已稳定' : p.treatedAt===dutyDay(s) ? '今天已换药' : s.resources.medicine<1 ? '缺药' : ''
    return {id:i===0?'care.a':'care.b',label:`为${name}换药`,disabled:!!reason,
      detail:`${patientPlace(s,i)} · 伤势 ${p?.injury} · ${reason || '药品 −1，伤势 −'+(s.flags.linFound?2:1)+'，30 分钟'}`}
  })
  if(extra) choices.unshift({id:'care.bed',label:'安置超容伤员',detail:'为陈川加临时床，安全 −3，15 分钟'})
  return {id:'shelter.care',title:'床边记录',body:s.flags.linFound?'林知夏正在轮诊。':'塞拉准备好绷带，一天内每人只换一次药。',choices:[...choices,cancel]}
}
export function deskEvent(s:GameState):ActiveEvent {
  const f=facilities(s),v=vanStatus(s)
  const choices:EventChoice[]=[
    {id:'desk.power',label:'检修发电机',detail:s.flags.gridOnline?'已接通':s.flags.xuFound?'许星遥协助 · 60 分钟':'建材 −2 · 60 分钟',disabled:!!s.flags.gridOnline || (!s.flags.xuFound && s.resources.materials<2)},
    {id:'desk.water',label:'修复净水站',detail:f.water?'回路已修复':`建材 −${hasClue(s)?1:3} · 供电时每天产水 3`,disabled:f.water || s.resources.materials<(hasClue(s)?1:3)},
    {id:'desk.medical',label:'提前启用医疗室',detail:s.bunkerUpgrades.medical?'已建成':'建材 −10，电力 −2 · 每天自动换药一人，需有床、有电、有药',disabled:s.bunkerUpgrades.medical || s.resources.materials<10 || s.resources.power<2},
    {id:'desk.repair',label:'修理房车',detail:`${v.reason} · 建材 −${v.cost} · 90 分钟`,disabled:!v.canRepair},
  ]
  if(s.flags.eveAccepted) choices.push(s.shelter.companion==='sela'
    ? {id:'desk.eve',label:'与伊芙同行',detail:'塞拉留守地堡，伊芙带路'}
    : {id:'desk.sela',label:'与塞拉同行',detail:'伊芙留守照护，塞拉保护你'})
  return {id:'shelter.desk',title:'地堡值班台',body:`建材 ${s.resources.materials}　电力 ${s.resources.power.toFixed(1)}　${hasClue(s)?'已知水站旁路':'未取得水站线索'}`,choices:[...choices,cancel]}
}

export function arriveDecision(s:GameState,id:ChoiceId):GameState {
  const accept=id==='eve.accept', limited=id==='eve.limited_aid', outside=id==='eve.outside_shelter'
  const refused=id==='eve.refuse'
  const food=accept?6:limited?3:0, water=accept?3:0
  const short=s.resources.food<food || s.resources.water<water
  const flags={...s.flags,eveContact:true,eveAccepted:accept,eveAided:limited,eveOutside:outside,eveRefused:refused}
  const delta=limited?5:outside?-2:refused?-5:0
  const settlement={...s.settlement,population:s.settlement.population+(accept?3:0),
    trust:meter(s.settlement.trust+delta),morale:meter(s.settlement.morale+(accept?(s.flags.prepFoodReady?6:4):refused?-3:0)-(short?6:0))}
  const resources={...s.resources,food:Math.max(0,s.resources.food-food),water:Math.max(0,s.resources.water-water),medicine:s.resources.medicine-Number(limited)}
  const patients=s.shelter.patients.map(p=>limited?{injury:Math.max(0,p.injury-1),treatedAt:dutyDay(s)}:p)
  const rates={...s.shelter.rates,aidFood:s.shelter.rates.aidFood+Math.min(food,s.resources.food),
    aidWater:s.shelter.rates.aidWater+Math.min(water,s.resources.water)}
  const next={...s,settlement,flags,resources,district:{...s.district,medicineUsed:s.district.medicineUsed+Number(limited)},
    shelter:{...s.shelter,patients,rates},characters:s.characters.map(c=>c.id==='eve'?{...c,active:!refused,joined:accept,position:limited?{x:550,y:771}:{x:765,y:729}}:c)}
  return remember(next,'eve',accept?'你为我们开了门。我会留下照护，并标出净水旁路。':
    limited?'接过食物和药品，带伤员住进车库暖棚，可再谈水站。':outside?'在门外搭起风棚，伤员仍有受冻风险。':'被拒后带伤员离开，未留下水站图。')
}

export function settleShift(s:GameState,id:ChoiceId,event:ActiveEvent):{state:GameState;minutes:number;message:string} {
  const result=(state:GameState,minutes:number,message:string)=>({state,minutes,message})
  if(id==='shift.wait' || id==='shift.rest') {
    const minutes=id==='shift.rest'?360:(dutyDay(s)+1)*1440+360-s.clock.absoluteMinutes
    return result(s,minutes,'休息结束')
  }
  if(id==='signal.reply' || id==='signal.repair' || id==='signal.ignore'){
    const response=id==='signal.reply'?'reply':id==='signal.repair'?'repair':'ignore'
    let next:GameState={...s,shelter:{...s.shelter,response}}
    if(response==='reply') next={...next,settlement:{...s.settlement,trust:meter(s.settlement.trust+3)}}
    if(response==='repair') next=repairVan(next)
    const message=response==='reply'?'伊芙听见回应，按灯光向地堡靠近。':response==='repair'?'先处理房车，求救声断了。':'无线电静默。伊芙只能摸黑赶路。'
    return result(remember(next,'eve',message),response==='repair'?90:15,message)
  }
  if(id==='crew.invite' || id==='crew.decline'){
    const lin=event.id==='crew.lin',join=id==='crew.invite',person=lin?'lin_zhixia':'xu_xingyao'
    const message=join ? lin?'你替她完成交班，林知夏来堡内轮诊。':'你帮忙运回工具，许星遥开始检修设备。' : lin?'林知夏留在急诊室值守。':'许星遥留守维修厂。'
    const next={...s,flags:{...s.flags,[lin?'linFound':'xuFound']:join,[lin?'linDeclined':'xuDeclined']:!join},
      characters:s.characters.map(c=>c.id===person?{...c,joined:join,recruitable:false}:c)}
    return result(remember(next,person,message),join?60:5,message)
  }
  if(id==='care.a' || id==='care.b'){
    const i=id==='care.a'?0:1, healed=tend(s,i)
    return result(healed,30,`${patientNames[i]}已换药，伤势 ${healed.shelter.patients[i].injury}。`)
  }
  if(id==='care.bed')return result(addBed(s),15,'门厅加了临时床。陈川不用再坐着睡了。')
  if(id==='desk.repair')return result(repairVan(s),90,'线路修好，出发前检查燃料。')
  if(id==='desk.medical')return result({...s,
    shelter:{...s.shelter,rates:{...s.shelter.rates,installation:s.shelter.rates.installation+2}},bunkerUpgrades:{...s.bunkerUpgrades,medical:true},resources:{...s.resources,
    power:s.resources.power-2,materials:s.resources.materials-10}},120,'医疗室启用，供电时每天为一人换药。')
  if(id==='desk.water')return result({...s,flags:{...s.flags,pumpRepaired:true},resources:{...s.resources,
    materials:s.resources.materials-(hasClue(s)?1:3)}},60,'净水泵已修复，保持供电才能产水。')
  if(id==='desk.power') {
    const next={...s,flags:{...s.flags,gridOnline:true},resources:{...s.resources,materials:s.resources.materials-(s.flags.xuFound?0:2)}}
    return result(s.flags.xuFound?remember(next,'xu_xingyao','修复了发电机，省下两份建材。'):next,60,'电路接通。燃料与蓄电可在账本核对。')
  }
  if(id==='desk.sela' || id==='desk.eve') {
    const companion=id==='desk.sela'?'sela':'eve'
    return result(remember({...s,party:[],shelter:{...s.shelter,companion,order:'follow'}},companion,'在值班台接替外勤。'),5,`${crewName(s,companion)}已接替外勤。`)
  }
  return result(s,0,'')
}

export function addBed(s:GameState):GameState {
  if (s.settlement.population<=s.settlement.capacity || s.flags.camped) return s
  return {...s,flags:{...s.flags,camped:true},settlement:{...s.settlement,capacity:s.settlement.capacity+1,security:meter(s.settlement.security-3)}}
}

export function recover(s:GameState,minutes:number):GameState {
  const n=s.shelter.needs, hours=minutes/60
  return {...s,player:{...s.player,stamina:meter(s.player.stamina+hours*12),cold:meter(s.player.cold-hours*4)},
    shelter:{...s.shelter,needs:{...n,fatigue:meter(n.fatigue-hours*6),stress:meter(n.stress-hours)}}}
}

// Workers patrol the clear central aisle. Position is derived from game time, including after reload.
export function dutyPosition(s:GameState,id:string):Vec2 {
  const t=s.clock.absoluteMinutes
  const wave=(phase:number)=>(Math.sin(t*.16+phase)+1)/2
  if (id==='lin_zhixia') return {x:141,y:109+wave(0)*86}
  if (id==='xu_xingyao') return {x:276+wave(3)*55,y:104}
  if (id==='eve') return {x:247,y:159+wave(2)*74}
  return {x:152+wave(1)*27,y:262}
}
export function personVisible(s:GameState,id:string):boolean {
  if(s.mode!=='district') return s.party.some(c=>c.id===id)
  const joined=s.characters.find(c=>c.id===id)?.joined
  if(s.district.room) {
    if(atWard(s)) return !!joined && !(id===s.shelter.companion && s.shelter.order==='guard')
    return id===s.shelter.companion && s.shelter.order==='follow'
  }
  if(id==='eve' && !joined) return arrivals(s) || !!(s.flags.eveAided || s.flags.eveOutside)
  if(joined && s.district.night==='sealed') return s.shelter.companion===id && s.shelter.order!=='return'
  if (id==='lin_zhixia' || id==='xu_xingyao') return s.district.night==='sealed'
  return true
}
export function patientPoint(s:GameState,i:number):Vec2 {
  if (s.flags.evacuated) return {x:i?335:65,y:105}
  if (s.flags.eveAccepted) return i===0 ? {x:79,y:184} : patientPlace(s,i)==='医疗区' ? {x:309,y:256} : {x:116,y:300}
  const camp=s.flags.eveAided
  return {x:camp?510+i*80:788+i*94,y:camp?729:771}
}

export function commandCompanion(s:GameState,order:ShelterState['order']):GameState {
  if (s.paused || s.currentEvent || !s.player.alive || s.district.night!=='sealed' || s.district.room ||
    s.shelter.order===order || !ORDERS.includes(order)) return s
  if (s.phase==='summary') return s
  if (s.expedition || s.finale.live) return {...s,shelter:{...s.shelter,order}}
  const who=s.shelter.companion
  const characters=s.characters.map(c=>c.id===who?{...c,position:order==='return'?{x:835,y:712}:{...s.player.position}}:c)
  return {...s,characters,party:order==='return'?[]:characters.filter(c=>c.id===who),shelter:{...s.shelter,order}}
}

// v3 allowed first-day rescue. Preserve resolved costs and avoid reopening its choice.
export function migrateShelter(s:GameState):GameState {
  const h=structuredClone(initialShelter)
  const f=s.flags
  if(f.gateSealed) h.history.sela.push('曾经折返，在维护通道救你入堡。')
  if(f.linFound) h.history.lin_zhixia.push('旧档 · 急诊室相遇，继续轮诊。')
  if(f.xuFound) h.history.xu_xingyao.push('旧档 · 维修厂相遇，继续检修。')
  if(f.eveContact || arrivals(s)) {
    h.response='missed'
    h.patients=[{injury:2,treatedAt:null},{injury:1,treatedAt:null}]
    h.history.eve.push(f.eveAccepted?'旧档 · 已经接纳，留在堡内。':f.eveRefused?'旧档 · 拒绝后离开。':
      f.eveAided?'旧档 · 得到有限援助。':f.eveOutside?'旧档 · 仍在风棚。':'旧档 · 等待接应。')
  }
  const next={...s,shelter:h,party:s.party.filter(p=>p.id==='sela'),characters:s.characters.map(c=>
    c.id==='eve'?{...c,joined:!!f.eveAccepted,active:!f.eveRefused,
      position:f.eveAided?{x:550,y:771}:f.eveOutside||arrivals(s)?{x:765,y:729}:c.position}:
    c.id==='xu_xingyao'?{...c,joined:!!f.xuFound}:c.id==='lin_zhixia'?{...c,joined:!!f.linFound}:c)}
  if (['eve.contact','expedition.prepare','return.settlement','shelter.day1'].includes(s.currentEvent?.id??'')) next.currentEvent=null
  if (next.phase==='shelter') next.objective=shelterObjective(next)
  return next
}
