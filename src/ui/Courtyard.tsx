import { Vector3, type Object3D, type Camera } from 'three'
import { Html } from '@react-three/drei'
import { WORLD_SCALE, projectDistrictPoint, type CrewId, type WorldSnapshot } from '../domain'
import { Beacon, Block, Encounter, ModelFallback } from './World'
// Reserve room below the radio message.
const gatePosition=(live:boolean)=>(anchor:Object3D,camera:Camera,{width,height}:{width:number;height:number}):[number,number]=>{
  const p=new Vector3().setFromMatrixPosition(anchor.matrixWorld).project(camera)
  const x=(p.x+1)*width/2,y=(1-p.y)*height/2
  if(width>530 || height<=530) return [x,y]
  // Keep the retreat marker on the lintel, beside the squad panel and above the latch.
  const besideOrders=live && y<330 && x>=0 && x<=width
  return [besideOrders?width-76:x,Math.max(206,y)]
}

function Keeper({id}:{id:CrewId}) {
  const coat={sela:'#325678',eve:'#347369',lin_zhixia:'#e7dfd0',xu_xingyao:'#d68a3c'}[id]
  const scarf=id==='lin_zhixia'?'#4c8e88':id==='eve'?'#e6a052':id==='sela'?'#ba5842':'#334150'
  return <group rotation-y={id==='eve'?.47:id==='lin_zhixia'?-.47:0}>
    {[-1,1].map(side=><group key={side}>
      <Block at={[side*.1,.15,.04]} size={[.15,.28,.23]} color="#253645"/>
      <Block at={[side*.23,.51,0]} size={[.11,.34,.19]} color={coat}/>
      <Block at={[side*.23,.34,.03]} size={[.12,.13,.16]} color="#263942"/>
    </group>)}
    <Block at={[0,.47,0]} size={[.38,.5,.3]} color={coat}/>
    <Block at={[0,.64,.04]} size={[.39,.1,.32]} color={scarf}/>
    <Block at={[.085,.52,.175]} size={[.085,.22,.042]} color={scarf}/>
    <mesh position={[0,.83,0]}><sphereGeometry args={[.18,10,8]}/><meshStandardMaterial color="#c88e73"/></mesh>
    <mesh position={[0,.87,-.026]}><sphereGeometry args={[.199,10,6,0,Math.PI*2,0,1.48]}/><meshStandardMaterial color={id==='xu_xingyao'?'#f5b74c':'#263d4c'}/></mesh>
    {id==='lin_zhixia' ? <>
      <Block at={[-.29,.22,.11]} size={[.28,.23,.2]} color="#953e2f"/>
      <Block at={[-.29,.22,.22]} size={[.14,.045,.02]} color="#eee6d7"/>
      <Block at={[-.29,.22,.22]} size={[.045,.14,.02]} color="#eee6d7"/>
    </> : id==='sela' ? <>
      <Block at={[-.31,.29,.09]} size={[.16,.24,.15]} color="#ffb953" glow/>
      <pointLight position={[-.4,.38,.31]} color="#ffb953" intensity={1.45} distance={2.2}/>
    </> : id==='eve' ? <>
      <Block at={[-.26,.5,.14]} size={[.16,.25,.11]} color="#192c31"/>
      <Block at={[-.3,.69,.14]} size={[.026,.2,.026]} color="#202c2f"/>
      <Block at={[-.24,.56,.2]} size={[.05,.025,.01]} color="#a2f2bf" glow/>
    </> : <Block at={[-.28,.21,0]} size={[.26,.23,.36]} color="#71412a"/>}
  </group>
}

export default function Courtyard({snapshot:s}:{snapshot:WorldSnapshot}) {
  const yard=s.yard!
  const lit=!yard.dark && s.backupPower
  const torch=lit?'#ffd393':'#2e4151'
  const at=(x:number,y:number,h=0)=>projectDistrictPoint({x,y},h)
  const shelter=yard.open?'#d48347':'#456373'
  const wide=yard.open
  return <group>
    <mesh rotation-x={-Math.PI/2} position={at(835,880)} receiveShadow>
      <planeGeometry args={[52,40]}/><meshStandardMaterial color={yard.live?'#7a939f':'#afc4cb'} roughness={1}/>
    </mesh>
    <group position={at(835,664)}>
      <Block at={[0,1,-1.5]} size={[25,2.3,3.4]} color="#39505a"/>
      <Block at={[0,2.2,-1.5]} size={[25,.22,3.5]} color="#c9dcdf"/>
      <Block at={[0,1.15,.31]} size={[4.7,2.32,.38]} color="#132830"/>
      <Block at={[0,2.38,.65]} size={[5.3,.12,.86]} color="#adc1c7"/>
      <Block at={[0,2.21,.75]} size={[3.66,.09,.12]} color={torch} glow={lit}/>
      {[-1,1].map(side=><group key={side}>
        <group position={[side*(wide?2.89:1.09),.99,.53]} rotation-z={yard.damage*side*.003}>
          <Block at={[0,0,0]} size={[2.12,2,.17]} color={shelter}/>
          {[-.75,0,.75].map(x=><Block key={x} at={[x,0,.1]} size={[.08,1.94,.07]} color="#243d46"/>)}
          <Block at={[0,.39,.1]} size={[2.1,.12,.06]} color={yard.damage?'#ed7042':'#d3a763'}/>
          {yard.damage>0 && <group rotation-z={side*.53}><Block at={[0,0,.14]} size={[.08,2.12,.02]} color="#311f18"/></group>}
        </group>
        {[3.8,5,6.2,7.4].map(x=><Block key={x} at={[x*side,1.37,.25]} size={[.97,.54,.06]} color={torch} glow={lit}/>)}
        <Block at={[6.8*side,.47,5.4]} size={[.5,.96,11]} color="#445e68"/>
        <Block at={[6.8*side,1,5.4]} size={[.57,.14,11]} color="#bed2d9"/>
      </group>)}
      {lit && <pointLight position={[0,1.65,1.45]} color="#ffb365" intensity={11} distance={5}/>}
      <Html position={[0,2.85,0]} center calculatePosition={gatePosition(yard.live)} zIndexRange={[4,1]}><div className="world-label active gate-label">
        {yard.live?'北门 · 退守点':wide?'开放聚落 · 北门记录':yard.closed?'封闭地堡 · 北门记录':'北门记录'}
        {yard.damage>0?'　损伤 '+yard.damage+'%':''}
      </div></Html>
    </group>
    <group position={at(835,858)}>
      <Block at={[0,.021,0]} size={[2.96,.028,8]} color="#536873"/>
      {[-1,1].map(side=><group key={side}>
        <Block at={[side*1.42,.043,0]} size={[.055,.028,8]} color="#d9a45d"/>
        {[0,1,2,3,4].map(i=><Block key={i} at={[side*1.24,.039,-3+i*1.56]} size={[.08,.024,.58]} color="#b2cdd1"/>)}
        <Block at={[side*4.22,.025,-.56]} size={[3,.044,2.25]} color="#6a797b"/>
      </group>)}
    </group>
    {s.cover.map(b=><group key={b.id} position={at(b.x+b.width/2,b.y+b.height/2)}>
      <Block at={[0,.41,0]} size={[b.width*WORLD_SCALE,.82,b.height*WORLD_SCALE]} color="#354f5d"/>
      <Block at={[0,.85,0]} size={[2.42,.1,1.03]} color="#d5e6eb"/>
      {[-.82,0,.82].map(x=><group key={x} rotation-z={-.43}><Block at={[x,.36+x*.46,.5]} size={[.19,.47,.02]} color="#d49451"/></group>)}
    </group>)}
    <group position={at(835,966)}>
      {[-1,1].map(i=><group key={i} position-x={i*2.08}>
        <Block at={[0,.69,0]} size={[.19,1.38,.2]} color="#243d45"/>
        <Block at={[0,1.41,0]} size={[.2,.2,.2]} color={yard.live?'#ff5f43':torch} glow={yard.live||lit}/>
        {yard.live && yard.gate>0 && <Block at={[-i, .5,0]} size={[2,.82,.18]} color={s.upgrades.gate?'#a97443':'#654442'}/>}
      </group>)}
    </group>
    {yard.live ? <>
      <group position={at(608,830)}>
        <Block at={[0,.64,0]} size={[.72,1.26,.8]} color="#22495a"/>
        <Block at={[0,1,.42]} size={[.42,.26,.04]} color={torch} glow={lit}/>
        <Block at={[0,.64,.49]} size={[.12,.42,.09]} color="#e8984a"/>
      </group>
      {yard.target && <group position={projectDistrictPoint(yard.target.point,.09)}>
        <Beacon name={yard.target.label} active/>
      </group>}
      {yard.gate>0 && <group position={at(835,1040)}>
        {[-1,1].map(i=><group key={i} position-x={i*.86}><ModelFallback color="#854939"/>
          <pointLight position-y={.7} intensity={4} distance={2.7} color="#ff684b"/></group>)}
      </group>}
    </> : <>
      {yard.crew.map(c=><group key={c.id} position={projectDistrictPoint(c.point,.08)}>
        <mesh rotation-x={-Math.PI/2}><ringGeometry args={[.6,.63,28]}/><meshBasicMaterial color={c.visited?'#6cafa4':'#ffc673'}/></mesh>
        {c.present?<Keeper id={c.id}/>:
          <><Block at={[0,.39,0]} size={[.58,.74,.48]} color="#355366"/><Block at={[0,.77,0]} size={[.52,.04,.35]} color="#edd5a7"/></>}
        <Html position={[0,1.52,0]} center zIndexRange={[5,1]}><div className="world-label">{c.visited?'✓ ':''}{c.name}{c.present?'':' · 留言'}</div></Html>
      </group>)}
      {yard.newNeighbours && [-1,1].map(i=><group position={at(835+162*i,750)} key={i}>
        <Block at={[0,1.56,0]} size={[2.52,.12,1.55]} color="#b66035"/>
        {[-1,1].map(k=><Block key={k} at={[k,.78,0]} size={[.09,1.56,.09]} color="#46555c"/>)}
        <Block at={[0,1.64,0]} size={[2.58,.07,1.58]} color="#d5e5eb"/>
        <Block at={[-.88,1.27,.74]} size={[.17,.27,.17]} color="#ffb561" glow/>
        <Block at={[0,.23,.75]} size={[1.36,.46,.31]} color="#79503b"/>
        <Block at={[0,.49,.75]} size={[1.48,.06,.41]} color="#c69864"/>
        <group position-z={.46} scale={.87}><ModelFallback color={i<0?'#734847':'#ad9754'}/></group>
        <pointLight position={[0,1,.7]} color="#ffd187" distance={3} intensity={4}/>
      </group>)}
    </>}
    {(yard.escort || yard.evacuated || (yard.live && yard.rescue)) &&
      <group position={yard.escort?s.player.point:yard.evacuated?at(610,767):at(1060,810)}>
        {(yard.injured==='哨兵'?[0]:[0,1]).map(i=><group key={i} position-x={yard.escort?.74+i*.77:(i-.5)*.82}>
          {[-1,1].map(k=><group key={k} position-x={k*.239}>
            <Block at={[0,.074,0]} size={[.077,.096,1.711]} color="#273e48"/>
            <group position={[0,.134,-.877]} rotation-x={.64}>
              <Block at={[0,0,0]} size={[.077,.091,.273]} color="#d79143"/>
            </group>
          </group>)}
          <Block at={[0,.24,0]} size={[.68,.17,1.58]} color="#915434"/>
          <Block at={[0,.45,.09]} size={[.56,.32,1.1]} color={i?'#bf8a56':'#86abbb'}/>
          {[-.24,.31].map(z=><Block key={z} at={[0,.618,z]} size={[.59,.03,.064]} color="#374552"/>)}
          <Block at={[0,.45,-.59]} size={[.31,.32,.34]} color="#d1a07f"/>
          {[-.34,.34].map(x=><Block key={x} at={[x,.27,0]} size={[.052,.08,1.95]} color="#758e91"/>)}
        </group>)}
        <Html center position={[yard.escort?1.15:0,.9,1.87]} zIndexRange={[5,1]}><div className="world-label">{yard.injured} · {yard.evacuated?'已安置':'担架'}</div></Html>
      </group>}
    <Encounter snapshot={s}/>
  </group>
}
