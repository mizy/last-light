import type { ActiveEvent, EnemyState, GameState, Interaction } from './game-state'
import type { ChoiceId } from './content-ids'
import { completeAid, newCombat, note, tickCombat } from './combat'
import { door, initialFinale, plans, posts, station, yardBounds, type Plan } from './courtyard'
import { CREW, crewName, facilities, remember, patientPlace, patientNames, type CrewId } from './shelter'
import type { Vec2 } from './types'

export const planNames:Record<Plan,string>={
  'raid.defend':'守门迎战','raid.negotiate':'前院谈判','raid.hide':'断电隐蔽','raid.move_wounded':'转移伤员',
}
const meter=(v:number)=>Math.max(0,Math.min(100,v))
const close=(p:Vec2,q:Vec2,r=48)=>Math.hypot(p.x-q.x,p.y-q.y)<=r
const back={id:'chapter.back',label:'返回前院',detail:'继续走访'} as const
const watchAt=6*1440+18*60
const signalAt=7*1440+360
export const waitMinutes=(s:GameState)=>Math.max(0,(s.phase==='raid'?watchAt:signalAt)-s.clock.absoluteMinutes)
const hostile=(s:GameState)=>!!(s.flags.labBattle || s.flags.raiderHostile || s.settlement.threat>=20)
const delay=(s:GameState)=>14+Number(s.bunkerUpgrades.gate)*9+Number(!!s.flags.prepGateReinforced)*4+
  Number(!!s.flags.trackerRemoved)*3-Number(hostile(s))*4
const expense=(s:GameState)=>s.resources.food>=4?'食物 −4':s.resources.fuel>=2?'燃料 −2':'物资不足'
const clue=(s:GameState)=>s.flags.labEvidence?'样本记录与脉冲吻合。信号来自地下三层。':
  s.flags.relayOnline?'中继塔定位到了北坡天线。':s.flags.driverRoute?'司机在旧图上圈出了西侧检修井。':
  s.flags.labRumor?'口信里的隔离带编号与广播相同。':'把收音机贴在门上，才听清实验区的呼号。'

export function finaleEvent(s:GameState):ActiveEvent {
  const raid=s.phase==='raid'
  if(waitMinutes(s)>0) return {
    id:'chapter.watch',title:raid?'雪地上的第二行脚印':'门内的长夜',speaker:'塞拉',
    body:raid?'有人沿着我们的车辙和足迹找到了入口。把饭留在桌上吧，今夜我陪你值班。':raidLine(s)+'。天亮时再试一次实验区频率。',
    choices:[{id:'chapter.wait',label:raid?'值守至第六天 18:00':'收听至第七天 06:00',detail:'经过 '+Math.ceil(waitMinutes(s))+' 分钟 · 继续消耗与交班'},
      {id:'shift.cancel',label:'稍后再来',detail:'继续准备'}]}
  if(raid) return {id:'raid.small',speaker:'塞拉',title:s.flags.labBattle?'掠夺者循迹报复':'地堡袭扰',
    body:(hostile(s)?'他们认得我们的标记，已经带上了枪。':'雪地里有两束手电。他们在试外门。')+
      `外门能挡 ${delay(s)} 秒。进前院后按指引走到灯圈，用 E 操作。R 退守内门，入口将受损。`,
    choices:[
      {id:'raid.defend',label:'守门迎战',detail:'南侧上闩，守住门前或击退来敌 · 弹药 '+s.resources.ammunition},
      {id:'raid.negotiate',label:'前院谈判',detail:'东侧备货，闩下举旗 · '+expense(s),disabled:expense(s)==='物资不足'},
      {id:'raid.hide',label:'断电隐蔽',detail:'西侧拉闸，退回北门保持安静 · 停电 24 小时'},
      {id:'raid.move_wounded',label:'转移伤员',detail:'东侧接应，向西护送 · '+(s.resources.fuel>=3?'燃料 −3':'徒步多用 4 秒')+'，入口受损'},
    ]}
  return {id:'act2.hook',title:'高能实验区的异常通信',speaker:'无线电 · H-07',
    body:`${raidLine(s)}。\n“第七码头……还有人在吗？每隔四十七秒，雪底下就亮一次。”${clue(s)}\n塞拉把钥匙放进你掌心。门外有两个人，正等着你的灯。`,
    choices:[
      {id:'hook.open_settlement',label:'开放聚落',detail:'升起引路灯，接应两人 · 人口与床位 +2，敌意 +6'},
      {id:'hook.close_bunker',label:'封闭地堡',detail:'合上内门，保留接收频率 · 安全 +8，敌意 −3'},
      {id:'hook.record_signal',label:'抄下频率，稍后决定',detail:'抄录 15 分钟，回门口再做决定，不会通关'},
    ]}
}

function aim(s:GameState) {
  const point=station(s)
  return point ? point.label+' · 靠近光圈按 E' : '守在横闩旁，挡住来敌 · J 近战 / K 射击'
}

export function startWatch(s:GameState,plan:Plan):GameState {
  const companion=s.shelter.companion
  const characters=s.characters.map(c=>c.id===companion?{...c,active:true,position:{x:793,y:775}}:c)
  const next:GameState={...s,currentEvent:null,field:{...s.field,...newCombat},
    finale:{...initialFinale,live:true,plan,started:s.clock.absoluteMinutes,remaining:42,gate:delay(s),hostile:hostile(s)},
    player:{...s.player,position:{x:835,y:766}},characters,party:characters.filter(c=>c.id===companion),
    shelter:{...s.shelter,order:'follow'},selectedTargetId:null}
  return note({...next,objective:aim(next)},'来敌正在撬门。移动、受击或 X 可中断操作。','warning')
}

function attackers(s:GameState):EnemyState[] {
  const revenge=s.flags.labBattle
  return (s.finale.hostile?[835,722,948]:[835,901]).map((x,i)=>({
    id:'gate-'+i,kind:'流寇',role:i===2?'sniper':'流寇',name:revenge?(i===2?'掠夺者射手':'掠夺者'):'流寇',
    position:{x,y:i?1085:1030},health:70,maxHealth:70,injury:0,alert:100,speed:85,damage:14,
    attackCooldown:1.2+i*.7,stamina:100,cold:0,controller:'npc-ai',alive:true,joined:false,recruitable:false,active:true,
  }))
}

function raidLine(s:GameState) {
  const a=s.finale
  if(!a.plan) return '旧档已结算袭扰，未记录现场损失'
  return `${planNames[a.plan]} · ${a.result==='held'?'守住了内门':a.result==='retreat'?'撤回内门':'防线失守'} · 门损 ${a.damage}% · ${a.injuries.length?a.injuries.join('、')+'受伤':'无人新增伤势'}${a.shots?' · 弹药 −'+a.shots:''}${a.medicine?' · 用药 '+a.medicine:''}${a.expense?' · '+a.expense:''}`
}
function settle(s:GameState,result:'held'|'breach'|'retreat'):GameState {
  if(!s.finale.live) return s
  const a=s.finale,win=result==='held',move=a.plan==='raid.move_wounded'
  const exposed=!win || move
  const damage=Math.max(0,(win?move?24:a.plan==='raid.defend'?12:0:42)-
    Number(s.bunkerUpgrades.gate)*12-Number(s.bunkerUpgrades.workshop && s.flags.xuFound)*6)
  const injuries=[...a.injuries]
  const player={...s.player,position:{x:835,y:712},health:s.player.health || 25,alive:true}
  if(!win) {
    player.injury=Math.min(3,player.injury+1)
    if(!injuries.includes('主角')) injuries.push('主角')
  }
  const patients=s.shelter.patients.map((p,i)=>{
    if(!win && i===0 && !s.flags.eveRefused && !facilities(s).medical) {
      injuries.push(patientNames[i])
      return {...p,injury:Math.min(3,p.injury+1)}
    }
    return p
  })
  const threat=meter(s.settlement.threat+(!win?9:a.plan==='raid.negotiate'?-8:a.plan==='raid.hide'?-4:move?2:-2))
  const characters=s.characters.map(c=>c.id===s.shelter.companion?
    {...c,position:{x:800,y:725},health:c.health || 25}:c)
  let next:GameState={...s,phase:'act2',paused:false,pausedBy:null,player,characters,party:[],enemies:[],selectedTargetId:null,
    field:{...s.field,...newCombat},finale:{...a,live:false,result,damage,injuries},
    flags:{...s.flags,raidDone:true,evacuated:win&&move},
    shelter:{...s.shelter,order:'follow',patients},
    settlement:{...s.settlement,threat,security:meter(s.settlement.security+(exposed?-5:3)-Math.ceil(damage/4)),
      trust:meter(s.settlement.trust+(win?(move?5:2):-5))},
    objective:'回到地堡，收听第七天的实验区信号'}
  next=remember(next,'sela',raidLine(next))
  if(s.flags.eveAccepted) next=remember(next,'eve',move&&win?'护送担架进入维护通道。':'陪同守住了值班区，清点伤员。')
  if(s.flags.linFound) next=remember(next,'lin_zhixia',move&&win?'在维护通道接应担架。':injuries.length?'袭扰后复查伤员。':'复查两张床，今晚没有新增伤势。')
  if(s.flags.xuFound) next=remember(next,'xu_xingyao',damage?'记录门轴损伤，留出维修通道。':'复查门轴和接线柜。')
  return note(next,raidLine(next),win?'success':'danger')
}

function finishStation(s:GameState):GameState {
  const a=s.finale
  if(!a.stage) {
    const hide=a.plan==='raid.hide'
    const next={...s,finale:{...a,stage:1,
      gate:a.gate+(a.gate>0?(hide?4:a.plan==='raid.defend'?4:0):0),
      outageUntil:hide?s.clock.absoluteMinutes+1440:0,expense:hide?'停电 24 小时':''}}
    return note({...next,objective:aim(next)},hide?'电闸落下。回北门等巡灯熄灭。':aim(next))
  }
  if(a.plan==='raid.negotiate' || a.plan==='raid.move_wounded') {
    const trade=a.plan==='raid.negotiate'
    const food=trade && s.resources.food>=4 ? 4:0
    const fuel=trade?food?0:2:s.resources.fuel>=3?3:0
    if(fuel>s.resources.fuel) return note(s,'配给已用尽。迎击或按 R 退守。','warning')
    const rates=s.shelter.rates
    s={...s,resources:{...s.resources,food:s.resources.food-food,fuel:s.resources.fuel-fuel},
      shelter:{...s.shelter,rates:{...rates,aidFood:rates.aidFood+food,transit:rates.transit+fuel}},
      finale:{...a,expense:food?'食物 −4':fuel?'燃料 −'+fuel:'徒步护送'}}
  }
  return settle(s,'held')
}

export function tickWatch(s:GameState,dt:number):GameState {
  const a=s.finale
  const gate=Math.max(0,a.gate-dt),remaining=Math.max(0,a.remaining-dt)
  let next=tickCombat({...s,player:{...s.player,stamina:meter(s.player.stamina+(s.field.moving?0:12*dt))},
    finale:{...a,gate,remaining}},dt)
  const injuries=[...a.injuries]
  for(const c of [next.player,...next.party]) {
    const prev=c.id==='player'?s.player:s.party[0]
    if(prev && c.injury>prev.injury && !injuries.includes(c.name)) injuries.push(c.name)
  }
  next={...next,finale:{...next.finale,injuries}}
  if(!next.player.alive) return settle(next,'breach')
  if(a.gate>0 && !gate)
    next=note({...next,enemies:attackers(next)},'外门已破！避开红色火线。','danger')
  const task=next.field.task
  if(task) {
    if(task.left>dt+1e-7) next={...next,field:{...next.field,task:{...task,left:task.left-dt}}}
    else {
      next={...next,field:{...next.field,task:null}}
      if(task.id==='escape') return settle(next,'retreat')
      if(task.id==='station') next=finishStation(next)
      if(task.id==='revive'||task.id==='heal'||task.id==='assist') next=completeAid(next,task.id)
    }
  }
  if(!next.finale.live) return next
  const cleared=!gate&&!next.enemies.length
  const defended=next.finale.plan==='raid.defend' && next.finale.stage===1 && close(next.player.position,posts.sela,135)
  if(remaining<=0 || (cleared&&remaining<=12 && a.plan==='raid.defend'))
    return settle(next,((cleared && next.finale.plan==='raid.defend')||defended)&&next.player.health>0?'held':'breach')
  return next
}

const endingName=(s:GameState)=>s.flags.settlementEntryOpen?'开放聚落':s.flags.settlementEntryClosed?'封闭地堡':'旧档 · 观望'
const resident=(s:GameState,id:CrewId)=>s.characters.some(c=>c.id===id&&c.joined)
function voice(s:GameState,id:CrewId) {
  const f=s.flags,open=f.settlementEntryOpen
  if(id==='sela') return (s.finale.damage?'铰链有点歪，我再守一班。':'门轴没有松。听，雪落下来了。')+
    (open?'当初我穿过维护通道找你。今天，换我们给别人留一盏灯。':'当初我穿过维护通道找你。现在钥匙在你手上，我还在这里。')
  if(id==='eve') return f.eveRefused?'水站最后一段回电。“我们已经过河了。别再等这班船。”':
    f.eveAccepted?(f.evacuated?'我跟着担架走过了那条维护通道。':'那天你开门时，我还以为灯会灭。')+
    (open?'接下来的路我熟。给新来的人留两只杯子。':'门可以关，水站的频率请留着。'):
    f.evacuated?'谢谢你送他们去避风的地方。等雪停了，我们在水站见。':
    f.eveAided?'车库里那袋药用完了。我把水站旁路画在门背后。':'门外的风棚保不住热量。陈川还在等一张床。'
  if(id==='lin_zhixia') return !f.linFound?(f.linDeclined?'你谢绝了轮班，林知夏已返回急诊。':'医院没有回电。值班表上，医生一栏仍是空白。'):
    (f.eveAccepted?'周岚和陈川的伤势是 '+s.shelter.patients.map(p=>p.injury).join('、')+' 级。':'今天没接到水站的伤员。')+
    (f.evacuated?'下一班我会去维护通道巡诊。':facilities(s).medical?'留一盏床头灯，我把夜班接过来。':'今晚靠手电查房，药箱放在老地方。')
  return !f.xuFound?(f.xuDeclined?'你谢绝了维修支援，许星遥把工具带去了东桥。':'维修厂的工位空着。那本检修簿没能送到她手里。'):
    (f.vehicleRepaired?'车能再跑一趟，':'那辆车还在等零件，')+(s.finale.outageUntil>s.clock.absoluteMinutes?'先别合闸。他们还在看我们的灯。':
      s.bunkerUpgrades.workshop?'新车间的第一批铰链给门上用。':'下次出门记得带两根保险丝。')
}

export function chapterReport(s:GameState) {
  const f=s.flags,loss=s.district.loss,u=s.bunkerUpgrades
  const rescued=f.eveRefused?'伊芙带两名伤员离开':(f.eveAccepted?'接纳伊芙':f.eveAided?'有限援助':'外围安置')+' · '+
    s.shelter.patients.map((p,i)=>`${patientNames[i]} ${patientPlace(s,i)} · 伤势 ${p.injury}`).join('，')
  const works=[u.medical?'医疗室':'',u.workshop?'制造间':'',u.water?'净水站':'',u.gate?'防爆门':''].filter(Boolean)
  return [
    endingName(s)+'　·　住户 '+s.settlement.population+' / '+s.settlement.capacity+'　安全 '+Math.round(s.settlement.security)+'　敌意 '+Math.round(s.settlement.threat),
    rescued+(f.evacuated&&f.eveRefused?' · 哨兵已转移至维护通道':'')+(f.porterHome?' · 车库值守员获救':''),
    loss?`灾夜损失　净水 ${loss.water} · 食物 ${loss.food} · 电力 ${loss.power} · 伤势 +${loss.injury}`:'灾夜明细未留存',
    `远征 ${s.field.trips} 次 · ${f.driverRescued?'司机获救':f.driverMissed?'错过司机':'未护送司机'} · ${f.relayOnline?'中继已接通':'中继离线'} · ${f.labEvidence?'样本已取证':'无样本'}`,
    ...s.field.receipts.filter(r=>r.result==='败退').map(r=>r.summary),
    '设施　'+(works.join('、')||'保留基础配置')+' · '+(facilities(s).online?'有电':'停电')+' · '+(s.flags.vehicleRepaired?'房车已修':'徒步'),
    raidLine(s),
    '第二幕　'+clue(s)+' 四十七秒后，又一串灯在雪底亮起。',
  ]
}

function summary(s:GameState):ActiveEvent {
  return {id:'slice.summary',title:'第一章 · 雪停之前',speaker:endingName(s),body:chapterReport(s).join('\n'),
    choices:[{id:'summary.continue',label:'留在门前',detail:'继续回访，回北门可再看记录'},
      {id:'summary.restart',label:'重新开始',detail:'确认后返回灾前第七天，保留通关档'},
      {id:'summary.exit',label:'返回标题',detail:'保留本周目'}]}
}

export function decideEnding(s:GameState,id:ChoiceId):GameState {
  if(id==='hook.record_signal') return note({...s,currentEvent:null,flags:{...s.flags,labRumor:true}},'已抄下信号。回门前决定是否开放。')
  const open=id==='hook.open_settlement',n=open?2:0
  const next:GameState={...s,phase:'summary',currentEvent:null,party:[],selectedTargetId:null,
    player:{...s.player,position:{x:835,y:777}},
    flags:{...s.flags,act2ChoiceMade:true,completed:true,settlementEntryOpen:open,settlementEntryClosed:!open,newNeighbours:open},
    settlement:{...s.settlement,capacity:s.settlement.capacity+n,population:s.settlement.population+n,
      security:meter(s.settlement.security+(open?0:8)),threat:meter(s.settlement.threat+(open?6:-3))},
    objective:(open?'开放聚落':'封闭地堡')+' · 向南回访塞拉，北门查看记录'}
  return note(next,open?'两名旅人沿灯走来。塞拉把钥匙挂在门外。':'最后一扇门合上了。塞拉把钥匙放回你手里。','success')
}

const manualCarry=(s:GameState)=>s.finale.plan==='raid.move_wounded'&&s.finale.stage===1&&s.resources.fuel<3?4:0
export function yardActions(s:GameState):Interaction[] {
  const p=s.player.position
  const actions:Interaction[]=[]
  if(s.finale.live) {
    const work=station(s)
    if(work && s.player.health && !s.field.task && close(p,work.point))
      actions.push({type:'building',id:'station',label:work.label,detail:'原地 '+(work.seconds+manualCarry(s))+' 秒 · 移动取消'})
    return actions
  }
  if(close(p,door)) actions.push({type:'building',id:'book',label:'查看第一章记录',detail:endingName(s)})
  for(const id of CREW) if(close(p,posts[id]))
    actions.push({type:'character',id,label:(resident(s,id)?'回访 ':'查阅留言 · ')+crewName(s,id),detail:s.finale.reviews.includes(id)?'再听一次':'门前的回声'})
  return actions
}
export function yardInteract(s:GameState,id:string):GameState {
  if(id==='station') {
    const work=station(s)!
    return {...s,field:{...s.field,task:{id:'station',left:work.seconds+manualCarry(s)}}}
  }
  if(id==='book') return {...s,currentEvent:summary(s)}
  const who=id as CrewId
  const text=voice(s,who)
  const visited=s.finale.reviews.includes(who)
  const next=visited?s:remember({...s,finale:{...s.finale,reviews:[...s.finale.reviews,who]}},who,text)
  return {...next,objective:endingName(s)+' · 北门查看记录，东西两侧及南端可回访',
    currentEvent:{id:'chapter.visit',title:crewName(s,who),speaker:resident(s,who)?'前院值守':'留声与值班簿',
      body:text,choices:[back]}}
}

export function migrateFinale(s:GameState):GameState {
  let next:GameState={...s,finale:{...initialFinale,result:s.flags.raidDone?'legacy':null}}
  if (s.phase==='summary') {
    next={...next,player:{...s.player,position:{...door}},party:[],district:{...s.district,room:null,searchUntil:null},
      objective:'旧档 · 北门查看第一章记录',currentEvent:null}
    if(s.currentEvent?.id==='slice.summary') next.currentEvent=summary(next)
  } else if(s.currentEvent?.id==='raid.small' || s.currentEvent?.id==='act2.hook')
    next={...next,currentEvent:finaleEvent(next)}
  return next
}

export function validFinale(s:GameState) {
  const a=s.finale,f=s.flags,p=s.player.position,t=s.field.task
  if(!a || typeof a.live!=='boolean'||typeof a.hostile!=='boolean'||typeof a.expense!=='string'||
    ![a.started,a.gate,a.remaining,a.damage,a.outageUntil].every(n=>Number.isFinite(n)&&n>=0)||
    ![a.shots,a.medicine].every(n=>Number.isSafeInteger(n)&&n>=0)||
    a.remaining>42||a.damage>100||a.gate>34||![0,1].includes(a.stage)||
    !Array.isArray(a.injuries)||!a.injuries.every(n=>typeof n==='string')||
    !Array.isArray(a.reviews)||new Set(a.reviews).size!==a.reviews.length||!a.reviews.every(id=>CREW.includes(id))) return false
  const end=s.phase==='summary',resolved=end||s.phase==='act2'
  const choices=Number(!!f.settlementEntryOpen)+Number(!!f.settlementEntryClosed)
  if(f.raidDone!==resolved || f.completed!==end || f.act2ChoiceMade!==end ||
    !!a.result!==resolved || ![null,'held','retreat','breach','legacy'].includes(a.result) ||
    a.reviews.length&&!end || choices>Number(end) || (end && a.result!=='legacy' && choices!==1) ||
    (a.result!=='legacy' && !!f.newNeighbours!==!!f.settlementEntryOpen)) return false
  if((end||a.live) && (s.district.room || s.mode!=='district'||p.x<yardBounds.x||p.y<yardBounds.y||p.x>yardBounds.right||p.y>yardBounds.bottom)) return false
  if(end && (s.enemies.length||s.party.length || (a.result!=='legacy' && s.clock.absoluteMinutes<signalAt))) return false
  if(a.live || (resolved && a.result!=='legacy')) {
    if(a.result==='held' && a.plan!=='raid.defend' && !a.stage) return false
    if(!a.plan||!plans.includes(a.plan)||a.started<watchAt||a.started>s.clock.absoluteMinutes ||
      !!a.outageUntil!==(a.plan==='raid.hide'&&!!a.stage) ||
      !!f.evacuated!==(a.plan==='raid.move_wounded' && a.result==='held' && a.stage===1)) return false
  } else if(a.plan!==null||a.stage||a.outageUntil||a.started||a.remaining||a.gate||a.damage||a.shots||a.medicine||
    a.hostile||a.injuries.length||a.expense||f.evacuated) return false
  if(!a.live) return t?.id!=='station'
  if(s.phase!=='raid'||!a.remaining||a.gate>a.remaining||s.currentEvent||s.party.length!==1||
    s.party[0].id!==s.shelter.companion||s.player.health<0||s.player.health>s.player.maxHealth||
    s.enemies.length>(a.hostile?3:2) || new Set(s.enemies.map(e=>e.id)).size!==s.enemies.length ||
    !!a.gate&&s.enemies.length || s.enemies.some(e=>e.kind!=='流寇'||!e.id.startsWith('gate-'))) return false
  if(t?.id==='station') {
    const work=station(s)
    return !!work && close(p,work.point) && t.left<=(work.seconds+4)
  }
  return !t||['escape','assist','heal','revive'].includes(t.id)
}
