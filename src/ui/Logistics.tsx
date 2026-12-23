import { memo } from 'react'
import { Surface, Shadow, Halo, Fittings, type Detail } from './Forms'
import { routes, WORLD_SCALE, projectMapPoint, logisticsMap, type WorldSnapshot } from '../domain'
import { Block, Encounter, Road, Beacon } from './World'
export default function LogisticsWorld({ snapshot:s }: { snapshot: WorldSnapshot }) {
  const color=s.mode==='relay'?'#649792':s.mode==='lab'?'#a67551':'#48636c'
  const ground=s.night?'#577189':'#a3b9c1'
  const roads=s.mode==='logistics'?logisticsMap.roads:[{id:s.mode,width:62,tone:'arterial',points:routes[s.mode==='relay'?'relay':'lab'].map(b=>b.position)}]
  return <group>
    <mesh rotation-x={-Math.PI/2} receiveShadow><planeGeometry args={[65,46]}/><meshStandardMaterial color={ground} roughness={1}/></mesh>
    {roads.map(r=>r.points.slice(1).map((p,i)=><Road key={r.id+i} points={[r.points[i],p]} width={r.width} tone={r.tone} mode={s.mode}/>))}
    <Surface size={[65,46]} height={.083} snow/>
    <Skyline/>
    {s.cover.filter(b=>!b.id.startsWith('shed-')).map(b=>{
      const w=b.width*WORLD_SCALE,d=b.height*WORLD_SCALE
      return <group key={b.id} position={projectMapPoint({x:b.x+b.width/2,y:b.y+b.height/2},s.mode)}>
        <group position-y={.089}><Shadow w={w*1.64} d={d*2.04}/></group>
        {[-1,1].map(side=><Block key={side} at={[side*w*.375,1.1,0]} size={[.053,.027,d*.84]} color="#5c7174"/>)}
        <Block at={[0,.51,0]} size={[w,1,d]} color={color}/>
        <Block at={[0,1.03,0]} size={[w+.04,.12,d+.04]} color="#c4d5dc"/>
        {[-.41,-.24,0,.24,.41].map(x=><Block key={x} at={[w*x,.52,d/2]} size={[.058,.88,.048]} color="#283f47"/>)}
        {[-.4,.4].map(x=><Block key={x} at={[w*x,.85,d/2+.03]} size={[.19,.09,.04]} color="#ffbb57" glow/>)}
      </group>
    })}
    {s.buildings.map(b=><group key={b.id} position={b.point}>
      {b.id==='region.logistics.warehouse' && s.cover.some(c=>c.id==='shed-'+b.id)&&<LoadingBay/>}
      <Beacon name={s.foes.length && b.kind!=='exit'?undefined:(b.looted?'✓ ':'')+b.name} active={b.id===s.destination} exit={b.kind==='exit'}/>
      {s.cover.some(c=>c.id==='shed-'+b.id) && <group position={[-1.75,0,-1.8]}>
        <Block at={[0,.48,0]} size={[2.12,.97,1.2]} color={b.looted?'#42505b':color}/>
        <Block at={[0,1.04,0]} size={[2.24,.15,1.26]} color="#bccecf"/>
        {[-.76,-.28,.2,.68].map(x=><Block key={x} at={[x,.61,.62]} size={[.34,.35,.04]} color={b.looted?'#1c353e':'#ffc376'} glow={!b.looted}/>)}
        {b.id==='region.relay.mast' && <group>
          <Block at={[0,2.32,0]} size={[.13,3.3,.13]} color="#365160"/>
          <mesh position={[0,3,0]} rotation-y={.6}><sphereGeometry args={[.71,12,8,0,Math.PI]}/><meshStandardMaterial color="#a9d5d4"/></mesh>
          <Block at={[0,4,0]} size={[.21,.21,.21]} color={b.looted?'#51eaa4':'#ff5d40'} glow/>
        </group>}
        {b.kind==='parking' && [-.65,.65].map(x=><Block key={x} at={[x,.14,.56]} size={[.47,.45,.23]} color="#152432"/>)}
      </group>}
    </group>)}
    <Encounter snapshot={s}/>
  </group>
}

const LoadingBay=memo(function LoadingBay(){
  const parts:Detail[]=[]
  for(let j=0;j<18;j++){
    const x=j*.324-2.75
    parts.push([x,.078,-1.047,.196,.013,.075,j%2?'#c88947':'#7c9496'])
    parts.push([x,.025,2.22,.22,.022,.053,'#a2b9c1'])
  }
  for(let j=0;j<7;j++) {
    parts.push([-.083*j-1.32,1.188,-1.8,.041,.099,1.23,'#879fa2'])
    parts.push([-1.73,1.231,-1.357-.15*j,2.1,.038,.07,'#d4e4e9'])
  }
  return <group>
    <Fittings parts={parts}/>
    <Block at={[-2.55,1.641,-1.91]} size={[.105,1.04,.116]} color="#293d44"/>
    <Block at={[-2.55,2.18,-1.784]} size={[.562,.162,.443]} color="#ffb264" glow/>
    <group position={[-2.57,.096,-.5]}><Halo radius={2.45}/></group>
    <pointLight position={[-2.57,1.95,-.67]} intensity={5.2} color="#ffc172" distance={5.1}/>
  </group>
})

const Skyline=memo(function Skyline(){
  const parts:Detail[]=[]
  for(const side of [-1,1]) for(let i=0;i<22;i++){
    const x=i*1.95-20,z=side*(12+(i*7%5)*.35),h=1.4+i%3
    parts.push([x,h/2,z,1.84,h,2.3,'#384f5a'],[x,h+.05,z,1.88,.14,2.36,'#b9cfd7'])
    for(let j=0;j<4;j++)parts.push([x-.6+j*.4,h-.39,z-side*1.16,.3,.24,.08,'#223344'])
  }
  return <Fittings parts={parts}/>
})
