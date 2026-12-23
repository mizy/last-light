import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { projectMapPoint, type WorldPoint, type WorldSnapshot } from '../domain'
import { foeMark } from './controls'

type Point = {x:number;y:number}
type Box = Point & {w:number;h:number}
const overlap=(a:Box,b:Box)=>Math.abs(a.x-b.x)*2<a.w+b.w+8 && Math.abs(a.y-b.y)*2<a.h+b.h+8

// Work in screen pixels so a short landscape view keeps the same separation as desktop.
export function BattleLabels({snapshot:s}:{snapshot:WorldSnapshot}) {
  const {camera,size:{width,height}}=useThree()
  const project=([x,y,z]:WorldPoint):Point=>{
    const p=new Vector3(x,y,z).project(camera)
    return {x:Math.round((p.x+1)*width/2),y:Math.round((1-p.y)*height/2)}
  }
  const units=[
    ...s.actors.map(a=>({id:a.id,name:a.name,at:project([a.point[0],1,a.point[2]]),foe:null})),
    ...s.foes.map(e=>({id:e.id,name:e.name,at:project(projectMapPoint(e.position,s.mode,e.kind==='灰壳犬'?.67:1.1)),foe:e})),
  ].filter(({at})=>at.x>=0&&at.x<=width&&at.y>=0&&at.y<=height)
  const next=s.interactions.find(i=>i.type==='enemy')?.id
  const short=height<=530
  const narrow=width<600
  const inset=short?Math.min(164,width*.19):8
  const floor=height-(short?86:narrow?252:12)
  const ceiling=short?150:narrow?Math.min(320,height*.38):10
  const bodies:Box[]=[
    {x:width/2,y:height/2,w:52,h:64},
    ...units.map(({at})=>({...at,w:42,h:48})),
  ]
  const occupied:Box[]=[]
  const labels=units.map(unit=>{
    const {at,foe}=unit
    const w=foe?104:65,h=23
    const dir=at.x<width/2?-1:1
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max))
    // Prefer the outward side. If the pack closes in, fan labels out above and below.
    const candidates:Box[]=[]
    for(const dy of [0,-30,30,-60,60,-90,90]){
      for(const side of [dir,-dir,0]){
        candidates.push({w,h,x:clamp(at.x+side*(w/2+34),inset+w/2,width-inset-w/2),
          y:clamp(at.y+dy,ceiling+h/2,floor-h/2)})
      }
    }
    const clear=candidates.filter(b=>!occupied.some(other=>overlap(b,other)))
    const slot=clear.find(b=>!bodies.some(body=>overlap(b,body)))??clear[0]??candidates[0]
    occupied.push(slot)
    const locked=s.target===unit.id
    const color=!foe?'#72f1d1':locked?'#ffda85':foe.aim?'#ff775c':'#ffbaaa'
    return {...unit,...slot,color,locked}
  })
  return <Html calculatePosition={()=>[0,0]} zIndexRange={[8,8]} style={{pointerEvents:'none'}}>
    <svg className="battle-lines" width={width} height={height}>
      {labels.map(({id,x,y,at,color,locked})=><g key={id} stroke={color}>
        <line x1={x} y1={y} x2={at.x} y2={at.y} strokeWidth={locked?2:1.3}/>
        <circle cx={at.x} cy={at.y} r={locked?4:2.5} fill={color} stroke="#0a1820"/>
        {locked && <path transform={`translate(${at.x} ${at.y})`} strokeWidth="2.5" fill="none"
          d="M-14 -6v-8h8 M6 -14h8v8 M14 6v8h-8 M-6 14h-8v-8"/>}
      </g>)}
    </svg>
    {labels.map(({id,name,x,y,w,h,foe,locked})=>
      <div key={id} className={foe?'foe-tag':'ally-tag'} style={{left:x-w/2,top:y-h/2,width:w,height:h}}
        data-unit={id} data-locked={locked} data-next={next===id} data-warning={!!foe?.aim}>
        {foe ? <>
          <b>{foeMark(id)}</b>{name} {foe.weak?'破甲':foe.health}
          {foe.aim && <strong>⚠</strong>}
          <i style={{width:foe.health/foe.maxHealth*100+'%'}}/>
        </> : <>◆ {name}</>}
      </div>)}
  </Html>
}
