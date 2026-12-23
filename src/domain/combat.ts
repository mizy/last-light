import type { ActorState, EnemyState, GameState } from './game-state'
import type { Vec2 } from './types'
import { blocksRay, fieldCover, roll, routes } from './field-map'
import { door, yardCover } from './courtyard'
import { resolvePlayerPosition } from './district-collision'

export const tasks = {station:'前院操作',heal:'包扎',revive:'扶起队友',assist:'队友急救',escape:'紧急撤离',repair:'重接线路',scan:'提取记录',salvage:'搜索备用箱',trail:'核查追踪器'}
export type Task = keyof typeof tasks
export const newCombat = {
  task:null as null | {id:Task; left:number}, noise:0, decay:0, cooldown:0, support:0, moving:0,
  down:0, companionDown:0, flash:0, hurt:0, muzzle:0, target:null as Vec2|null, pursuit:false,
}
const dist=(a:Vec2,b:Vec2)=>Math.hypot(a.x-b.x,a.y-b.y)
const reduce=(time:number,dt:number)=>Math.max(0,time-dt)
const cover=(s:GameState)=>s.mode==='district'?s.finale.live?yardCover:[]:fieldCover(s.mode,s.worldSeed,s.field.broken)
const clear=(s:GameState,a:Vec2,b:Vec2)=>!cover(s).some(c=>blocksRay(a,b,c))
export function note(s:GameState,text:string,kind:GameState['eventLog'][number]['kind']='info'):GameState {
  return {...s,eventLog:[{id:`${s.step}-${s.eventLog.length}`,text,time:s.clock.absoluteMinutes,kind},...s.eventLog].slice(0,80)}
}

export function withNoise(s:GameState,n:number):GameState {
  const noise=Math.min(3,s.field.noise+n)
  return {...s,field:{...s.field,noise,decay:10,pursuit:s.field.pursuit || noise===3}}
}

export function encounter(s:GameState,kind:EnemyState['kind']):GameState {
  const key=s.expedition!.currentNode, variation=roll(s.worldSeed,key)
  const pack=kind==='灰壳犬', beast=kind==='辐甲兽'
  const count=pack?3:beast?1:s.mode==='lab'?4:3
  const center=s.buildings.find(b=>b.id===key)!.position
  const enemies=Array.from({length:count},(_,i):EnemyState=>{
    const chief=i===2 && kind==='流寇',sniper=i===3
    const hp=pack?45:beast?180:chief?110:70
    const speed=pack?125:beast?55:chief?80:85
    const angle=(variation%25-12)*.02+(pack?i*2.09:(i-1)*.42)
    const r=pack?145+variation%42:beast?212:264+variation%72
    const position={x:center.x+Math.cos(angle)*r,y:center.y+Math.sin(angle)*r}
    const name=chief?'流寇头目':sniper?'掠夺者射手':s.mode==='lab'?'掠夺者':kind
    // A crate can occupy the preferred flank. Keep spawns off its roof.
    const p=resolvePlayerPosition({...s,player:{...s.player,position:center}},position,14)
    return {id:key+'-'+i,name,role:chief?'leader':sniper?'sniper':kind,kind,position:p,
      health:hp,maxHealth:hp,stamina:100,cold:0,injury:0,joined:false,recruitable:false,controller:'npc-ai',alive:true,active:true,
      alert:pack?0:100,attackCooldown:1+i*.25,speed,damage:pack?12:beast?28:chief?18:14,
      aim:null,windup:0,weak:0,hit:0}
  })
  return note({...s,enemies,objective:pack?'犬群正在包抄 · J 击退，2 强光':beast?'侧移避开冲撞 · 橙色为破甲窗口':'绕开火线 · 击倒头目迫退小队'},
    '前方有动静。利用蓝灰货箱挡住攻击，脱离火线后按 R 撤回。','warning')
}

const supplies=(s:GameState)=>s.expedition?.carried??s.resources
function spend(s:GameState,key:'medicine'|'ammunition'|'fuel'):GameState {
  const stock=supplies(s)
  const next={...stock,[key]:stock[key]-1}
  if(s.expedition) return {...s,expedition:{...s.expedition,carried:next}}
  const finale={...s.finale,shots:s.finale.shots+Number(key==='ammunition'),medicine:s.finale.medicine+Number(key==='medicine')}
  return {...s,finale,resources:next,district:{...s.district,medicineUsed:s.district.medicineUsed+Number(key==='medicine')}}
}

export function completeAid(s:GameState,id:'heal'|'revive'|'assist'):GameState {
  const revive=id==='revive'
  if(supplies(s).medicine<1 || (revive && !s.field.companionDown) || (id==='assist'&&!s.field.down)) return s
  const healed=revive?s.party[0]:s.player
  const actor={...healed,health:id==='heal'?Math.min(healed.maxHealth,healed.health+35):25}
  return note({...spend(s,'medicine'),field:{...s.field,...(revive?{companionDown:0}:{down:0})},
    ...(revive?{party:[actor],characters:s.characters.map(c=>c.id===actor.id?actor:c)}:{player:actor})},actor.name+'恢复行动 · 药品 −1','success')
}

export function fieldAction(s:GameState,id:'heal'|'revive'|'escape'|'light'|'cancel'):GameState {
  if((!s.expedition && !s.finale.live) || s.paused || s.currentEvent || !s.player.alive || !s.player.health) return s
  if(id==='cancel') return s.field.task?note({...s,field:{...s.field,task:null}},'已中止，未扣物资。'):s
  if(s.field.task) return s
  const carried=supplies(s)
  if(id==='light') {
    if(!s.enemies.some(e=>e.kind==='灰壳犬') || s.field.flash) return s
    if(carried.fuel<1) return note(s,'没有随身燃料。','warning')
    return note(withNoise({...spend(s,'fuel'),field:{...s.field,flash:4}},1),'强光逼退犬群 4 秒。')
  }
  if(id==='revive' && (!s.field.companionDown || dist(s.player.position,s.party[0].position)>56)) return note(s,'靠近倒地队友才能扶起。')
  if(id==='heal' && s.player.health>=s.player.maxHealth) return note(s,'生命已满。')
  if(id!=='escape' && carried.medicine<1) return note(s,'随身药品不足。','warning')
  return note({...s,field:{...s.field,task:{id,left:id==='heal'?4:3}}},tasks[id]+'中 · 移动、受击或取消会中断。')
}

// Find the first visible waypoint on a shortest path. A shed and a nearby crate
// can form one wall, so each segment needs clearance from both objects.
function waypoint(s:GameState,from:Vec2,to:Vec2) {
  const walls=cover(s)
  const visible=(a:Vec2,b:Vec2)=>!walls.some(c=>blocksRay(a,b,c,13.99))
  if(visible(from,to)) return to
  const corners=walls.flatMap(({x,y,width,height})=>
    [x-18,x+width+18].flatMap(x=>[y-18,y+height+18].map(y=>({x,y}))))
    .filter(p=>dist(p,from)>1 && visible(p,p))
  const pending=corners.map(point=>({
    point,first:point,cost:visible(from,point)?dist(from,point):Infinity,estimate:dist(point,to),
  }))
  while(pending.length) {
    let best=0
    for(let i=1;i<pending.length;i++)
      if(pending[i].cost+pending[i].estimate<pending[best].cost+pending[best].estimate) best=i
    const [here]=pending.splice(best,1)
    if(!Number.isFinite(here.cost)) break
    if(visible(here.point,to)) return here.first
    for(const other of pending) {
      const cost=here.cost+dist(here.point,other.point)
      if(cost<other.cost && visible(here.point,other.point)) {
        other.cost=cost
        other.first=here.first
      }
    }
  }
  return to
}

function travel(s:GameState,from:Vec2,to:Vec2,units:number,detour=true):Vec2 {
  const goal=detour?waypoint(s,from,to):to
  const scale=Math.min(1,units/(dist(from,goal)||1))
  return resolvePlayerPosition({...s,player:{...s.player,position:from}},{x:from.x+(goal.x-from.x)*scale,y:from.y+(goal.y-from.y)*scale},14)
}

function strike(s:GameState,actor:ActorState,target:EnemyState,ranged:boolean,damage:number):GameState {
  const armoured=target.kind==='辐甲兽'
  const front=target.aim??target.facing
  const rear=front && (actor.position.x-target.position.x)*(front.x-target.position.x)+
    (actor.position.y-target.position.y)*(front.y-target.position.y)<0
  const weak=armoured && (target.weak || rear || (target.aim && ranged))
  const hit=armoured && !weak?Math.round(damage*.4):damage
  const health=Math.max(0,target.health-hit)
  const position=ranged||armoured?target.position:travel(s,target.position,actor.position,-28,false)
  const flee=target.kind==='灰壳犬' && health<9
  const rout=!health && target.kind==='流寇' && (target.role==='leader' || roll(s.worldSeed,target.id)%2===0)
  let next:GameState={...s,enemies:rout?[]:s.enemies.flatMap(e=>e!==target?[e]:!health||flee?[]:
    [{...e,health,position,hit:.25,alert:100,weak:weak&&!e.weak?3:e.weak}]),
    field:{...s.field,target:target.position,muzzle:ranged ? .2 : 0}}
  if(ranged) next=withNoise(spend(next,'ammunition'),2)
  return note(next,`${actor.name}命中${target.name} −${hit}${rout?' · 敌队溃散':flee?' · 逃走':!health?' · 倒下':weak?' · 破甲':''}`,'success')
}
function nearest(s:GameState,a:ActorState,reach:number) {
  return s.enemies.filter(e=>dist(e.position,a.position)<=reach && clear(s,a.position,e.position))
    .sort((x,y)=>Number(y.id===s.selectedTargetId)-Number(x.id===s.selectedTargetId)||dist(x.position,a.position)-dist(y.position,a.position))[0]
}
export function fieldAttack(s:GameState,ranged:boolean):GameState {
  if((!s.expedition&&!s.finale.live)||s.paused||s.currentEvent||!s.player.health||s.field.task||s.field.cooldown) return s
  if(ranged && s.field.moving) return note(s,'停步后再开枪。')
  if(ranged && supplies(s).ammunition<1) return note(s,'随身弹药已用完。','warning')
  if(!ranged && s.player.stamina<20) return note(s,'体力不足 20。','warning')
  const target=nearest(s,s.player,ranged?256:48)
  if(!target) return note(s,'目标在掩体后或超出攻击距离。')
  return strike({...s,step:s.step+1,field:{...s.field,cooldown:.8},player:{...s.player,stamina:s.player.stamina-(ranged?0:20)}},s.player,target,ranged,ranged?24:18)
}

function support(s:GameState,dt:number):GameState {
  const buddy=s.party[0]
  if(!buddy?.health || (!s.expedition && !s.finale.live)) return s
  const sela=buddy.id==='sela',order=s.shelter.order
  const pinned=order==='guard',back=order==='return'
  const rescue=s.field.down>0 && supplies(s).medicine>=1 && !back
  const target=nearest(s,buddy,256)
  const intercept=sela && target && dist(target.position,s.player.position)<92
  const destination=back?(s.mode==='district'?door:routes[s.mode][0].position):rescue?s.player.position:
    intercept?target.position:{x:s.player.position.x-30,y:s.player.position.y+20}
  const moving=(!pinned||rescue) && dist(buddy.position,destination)>(intercept?24:12)
  const member={...buddy,position:moving?travel(s,buddy.position,destination,(sela?95:90)*dt):buddy.position}
  const next={...s,party:[member]}
  if(rescue && dist(member.position,s.player.position)<48 && !s.field.task)
    return note({...next,field:{...s.field,task:{id:'assist',left:3}}},buddy.name+'正在施救。')
  if(back||!target||s.field.support||s.field.task?.id==='assist') return next
  const ranged=dist(member.position,target.position)>48
  if(ranged && (moving || !supplies(s).ammunition || (sela && s.player.health>30))) return next
  return strike({...next,field:{...s.field,support:sela ? .9 : 1.1}},member,target,ranged,sela?(ranged?18:22):(ranged?20:12))
}

function hurt(s:GameState,buddy:boolean,amount:number,source:string):GameState {
  const actor=buddy?s.party[0]:s.player
  const health=Math.max(0,actor.health-amount)
  const hit={...actor,health,injury:Math.min(3,actor.injury+Number(!health || (actor.health>35 && health<=35)))}
  const field={...s.field,hurt:buddy?s.field.hurt:.35}
  if(!buddy || field.task?.id==='assist'||field.task?.id==='revive') field.task=null
  if(!health) {
    if(buddy) field.companionDown=actor.health?20:0
    else field.down=actor.health?20:0
  }
  return note({...s,field,...(buddy?{party:[hit]}:{player:hit})},`${source}击中${actor.name} −${amount}${!health?' · 倒地':''}`,'danger')
}

function enemyTurn(s:GameState,e:EnemyState,i:number,dt:number):GameState {
  const dog=e.kind==='灰壳犬', ram=e.kind==='辐甲兽', gun=e.kind==='流寇'
  const b=s.party[0],p=s.player
  const db=b?.health?dist(e.position,b.position):Infinity,dp=dist(e.position,p.position)
  const buddy=!!b?.health && (!p.health || db<dp || (b.id==='sela' && s.shelter.order==='follow' && db<dp+18))
  const goal=buddy?b.position:p.position,d=buddy?db:dp
  if(!e.aim) e.facing={...goal}
  e.attackCooldown=reduce(e.attackCooldown,dt)
  e.hit=reduce(e.hit??0,dt)
  e.weak=reduce(e.weak??0,dt)
  if(dog && s.field.flash) {
    e.position=travel(s,e.position,goal,-dt*65,false); e.aim=null
    return s
  }
  if(dog && !e.alert && !s.field.noise && d>116 && !e.hit) {
    e.position=travel(s,e.position,goal,dt*26)
    return s
  }
  e.alert=100
  if(e.aim) {
    e.windup=reduce(e.windup??0,dt)
    if(e.windup) return s
    const aim=e.aim
    e.aim=null
    const ranged=gun && dist(e.position,aim)>48
    e.attackCooldown=dog ? .9 : ram?1.8:e.role==='leader'?1.4:1.2
    const obstacle=cover(s).find(c=>blocksRay(e.position,aim,c,ram?14:0))
    const target=e.aimBuddy?b:p
    if(ram) {
      const smash=e.health<45
      if(obstacle && smash) s={...s,field:{...s.field,broken:[...s.field.broken,obstacle.id]}}
      if(!obstacle) e.position=travel(s,e.position,aim,240,false)
      e.weak=3
      if(smash) e.alive=false
    }
    if(!obstacle && target && (!ram||dist(e.position,target.position)<55) && dist(aim,target.position)<(ram?52:ranged?32:38) && clear(s,e.position,target.position))
      return hurt(s,!!e.aimBuddy,ranged?e.role==='leader'||e.role==='sniper'?22:16:e.damage,e.name)
    return s
  }
  if(ram && e.weak && e.health>=45) return s
  const reach=dog?43:ram?240:e.role==='sniper'?390:256
  if((d<=reach || (ram && e.health<45)) && (ram || clear(s,e.position,goal)) && !e.attackCooldown) {
    e.aim={...goal}; e.aimBuddy=buddy; e.windup=dog ? .55 : ram?1.6:1.15
    return s
  }
  let to=goal
  if(dog && d>64) {
    const flank={x:goal.x+(i-1)*43,y:goal.y+(i%2?36:-20)}
    if(!cover(s).some(c=>blocksRay(flank,flank,c,14))) to=flank
  }
  if(gun && e.attackCooldown && d<295) {
    const box=cover(s).sort((a,b)=>dist(a,e.position)-dist(b,e.position))[0]
    if(box) to={x:box.x+(goal.x<box.x?box.width+20:-20),y:box.y+box.height/2}
  }
  if(d>36 || gun) e.position=travel(s,e.position,to,e.speed*dt)
  return s
}

// Timers use playing seconds. Only mutate this tick's private enemy copies.
export function tickCombat(s:GameState,dt:number):GameState {
  const field={...s.field}
  for(const k of ['cooldown','support','moving','down','companionDown','flash','hurt','muzzle','decay'] as const) field[k]=reduce(field[k],dt)
  if(field.noise && !field.decay) {
    const more=Math.max(0,dt-s.field.decay)
    field.noise=Math.max(0,field.noise-1-Math.floor(more/10))
    field.decay=field.noise?10-more%10:0
  }
  if(field.task?.id==='revive' && !field.companionDown) field.task=null
  let next=support({...s,field},dt)
  if(next.enemies.length) {
    next={...next,enemies:next.enemies.map(e=>({...e}))}
    for(const [i,e] of next.enemies.entries()) next=enemyTurn(next,e,i,dt)
    next={...next,enemies:next.enemies.filter(e=>e.alive)}
  }
  const mate=next.party[0]
  if(mate) next.characters=next.characters.map(c=>c.id===mate.id?mate:c)
  if(!next.player.health && (!next.field.down || !mate?.health))
    return note({...next,paused:true,player:{...next.player,alive:false},field:{...next.field,task:null}},'失去行动能力，需确认败退。','danger')
  return next
}
