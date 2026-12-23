import type { GameState } from './game-state'
import type { CrewId } from './shelter'
import type { Vec2 } from './types'

export const plans = ['raid.defend','raid.negotiate','raid.hide','raid.move_wounded'] as const
export type Plan = typeof plans[number]
export type Finale = {
  plan: Plan | null
  live: boolean
  started: number
  remaining: number
  gate: number
  stage: number
  result: 'held' | 'breach' | 'retreat' | 'legacy' | null
  damage: number
  outageUntil: number
  shots: number
  medicine: number
  injuries: string[]
  expense: string
  hostile: boolean
  reviews: CrewId[]
}
export const initialFinale:Finale = {
  plan:null, live:false, started:0, remaining:0, gate:0, stage:0, result:null,
  damage:0, shots:0, medicine:0, outageUntil:0, injuries:[], expense:'', hostile:false, reviews:[],
}
export const yardBounds={x:552,y:700,right:1118,bottom:1130}
export const yardCover=[
  {id:'west',x:665,y:900,width:109,height:45},
  {id:'east',x:896,y:900,width:109,height:45},
]
export const door={x:835,y:725}
export const posts:Record<CrewId,Vec2>={
  sela:{x:835,y:842},eve:{x:665,y:831},lin_zhixia:{x:1005,y:831},xu_xingyao:{x:835,y:995},
}
export function station(s:GameState) {
  const {stage,plan}=s.finale
  const relay=posts.eve, clinic=posts.lin_zhixia, lock=posts.sela
  switch(plan) {
    case 'raid.defend':return stage ? null : {point:lock,label:'锁住横闩',seconds:2}
    case 'raid.hide':return stage ? {point:door,label:'伏低静候巡灯离开',seconds:6} : {point:relay,label:'拉下总闸',seconds:2}
    case 'raid.negotiate':return stage ? {point:lock,label:'举白旗交涉',seconds:4} : {point:clinic,label:'准备交换物资',seconds:2}
    case 'raid.move_wounded':return stage ? {point:relay,label:'送进维护通道',seconds:3} :
      {point:clinic,label:s.flags.eveRefused?'接应受伤哨兵':'抬起伤员担架',seconds:2}
    default:return null
  }
}
export const inYard=(s:GameState)=>s.finale.live || s.phase==='summary'
export function yardGoal(s:GameState) {
  if (s.finale.live) return station(s)?.point
  return s.finale.reviews.length ? door : posts.sela
}
