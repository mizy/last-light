import type { BuildingState } from './game-state'
import type { GameMode, Vec2 } from './types'
import type { ExpeditionNodeId } from './content-ids'

export type Region = Exclude<GameMode,'district'>
export const regions = {logistics:'东部物流区', relay:'山地通信区', lab:'实验区外围'}
export const gateways = {
  logistics:{x:1525,y:110}, relay:{x:835,y:113}, lab:{x:203,y:590}
}
const logisticsBuildings: BuildingState[] = [
  { id: 'region.logistics.entrance', name: '物流区入口', kind: 'entrance', position: { x: 90, y: 420 }, open: true, looted: false, repaired: true },
  { id: 'region.logistics.tollgate', name: '堵塞收费站', kind: 'logistics', position: { x: 170, y: 420 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.warehouse', name: '物流仓库', kind: 'warehouse', position: { x: 500, y: 220 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.workshop', name: '维修车间', kind: 'workshop', position: { x: 500, y: 700 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.raider_camp', name: '流寇营地', kind: 'raider_camp', position: { x: 900, y: 380 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.parking', name: '房车停车场', kind: 'parking', position: { x: 1200, y: 700 }, open: true, looted: false, repaired: false },
  { id: 'region.logistics.exit', name: '撤离点', kind: 'exit', position: { x: 1400, y: 180 }, open: true, looted: false, repaired: true },
]
function station(id:ExpeditionNodeId,name:string,kind:BuildingState['kind'],x:number,y:number):BuildingState {
  return {id,name,kind,position:{x,y},open:true,repaired:false,looted:false}
}
export const routes:Record<Region,BuildingState[]>={
  logistics:logisticsBuildings,
  relay:[
    station('region.relay.entrance','北侧高架','entrance',400,790),
    station('region.relay.mast','雪岭中继塔','workshop',400,340),
    station('region.relay.exit','索道撤离点','exit',845,340),
  ],
  lab:[
    station('region.lab.entrance','西侧隔离带','entrance',1280,600),
    station('region.lab.archive','封存样本库','warehouse',820,600),
    station('region.lab.exit','河堤撤离点','exit',820,170),
  ]
}

// Stable across reloads, independent of frame rate and visit order.
export function roll(seed:string,key:string) {
  let n=17
  for (const ch of seed+'|'+key) n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0
  return n%997
}
export function fieldCover(mode:Region,seed:string,broken:string[]=[]) {
  const layout={
    logistics:[[300,280],[595,129],[600,575],[741,454],[1048,260],[1330,819],[316,656],[1000,535]],
    relay:[[505,221],[247,429],[536,576],[707,445],[111,645]],
    lab:[[945,490],[601,667],[700,333],[939,192],[1094,708]],
  }[mode]
  const sheds=routes[mode].filter(b=>b.kind!=='entrance' && b.kind!=='exit').map(b=>({
    id:'shed-'+b.id,x:b.position.x-128,y:b.position.y-109,width:96,height:55
  }))
  return layout.map(([x,y],i)=>{
    const id=mode+'-'+i,offset=roll(seed,id)
    return {id,x:x+offset%21,y:y+offset%15,width:i%2?64:82,height:44}
  }).concat(sheds).filter(box=>!broken.includes(box.id))
}

export function blocksRay(a:Vec2,b:Vec2,box:ReturnType<typeof fieldCover>[number],pad=0) {
  let lo=0,hi=1
  for (const axis of ['x','y'] as const) {
    const min=box[axis]-pad, max=box[axis]+(axis==='x'?box.width:box.height)+pad
    const d=b[axis]-a[axis]
    if (!d) { if(a[axis]<min || a[axis]>max) return false; continue }
    const u=(min-a[axis])/d,v=(max-a[axis])/d
    lo=Math.max(lo,Math.min(u,v))
    hi=Math.min(hi,Math.max(u,v))
  }
  return hi>=lo
}
