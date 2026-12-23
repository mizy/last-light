import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { projectMapPoint, type GameState, type Vec2, type WorldSnapshot } from '../domain'
import { Halo, Block, Walker, Shadow, Suit } from './Forms'
export function Beacon({name,active=false,exit=false}:{name:string;active?:boolean;exit?:boolean}) {
  const color=exit?'#53efbc':active?'#ffc363':'#7ca5b0'
  return <group>
    {[-1,1].map(i=><group key={i} position-x={i*1.22}>
      <Block at={[0,.54,0]} size={[.12,1.08,.12]} color="#243942"/>
      <Block at={[0,1.11,0]} size={[.16,.31,.16]} color={color} glow/>
      <Block at={[0,.38,0]} size={[.14,.16,.14]} color="#db904b"/>
    </group>)}
    <mesh rotation-x={-Math.PI/2} position-y={.03}><ringGeometry args={[1.19,1.22,32]}/><meshBasicMaterial color={color}/></mesh>
    {(active||exit) && <pointLight position={[1,1,0]} color={color} intensity={4} distance={3}/>}
    <Html position={[0,1.76,-1.4]} center zIndexRange={[5,1]}><div className="world-label" style={{color}}>{name}</div></Html>
  </group>
}

function Beam({start,end,color,width}:{start:WorldSnapshot['player']['point'];end:WorldSnapshot['player']['point'];color:string;width:number}) {
  const x=end[0]-start[0],z=end[2]-start[2]
  return <mesh position={[(start[0]+end[0])/2,.24,(start[2]+end[2])/2]} rotation-y={-Math.atan2(z,x)}>
    <boxGeometry args={[Math.hypot(x,z),.018,width]}/><meshBasicMaterial transparent opacity={.75} color={color}/>
  </mesh>
}

export function Encounter({snapshot:s}:{snapshot:WorldSnapshot}) {
  return <group>
    {s.actors.map(actor=><Actor key={actor.id} {...actor}/>)}
    {s.foes.map((e,i)=>{
      const point=projectMapPoint(e.position,s.mode,.1)
      const aim=e.aim&&projectMapPoint(e.aim,s.mode,.15)
      const beast=e.kind==='辐甲兽',human=e.kind==='流寇'
      const plate=e.hit?'#fff8ef':e.weak?'#fb9647':beast?'#38454a':human?'#874531':'#4d5156'
      const to=aim??(e.facing?projectMapPoint(e.facing,s.mode):s.player.point)
      return <group key={e.id}>
        {aim && <>
          <Beam start={point} end={aim} color="#ff513d" width={beast?.5:.048}/>
          <mesh position={aim} rotation-x={-Math.PI/2}><ringGeometry args={[.72,.82,32]}/><meshBasicMaterial color="#ff6041"/></mesh>
        </>}
        <group position={point}>
          <group rotation-y={-Math.atan2(to[2]-point[2],to[0]-point[0])}>
            <Shadow w={beast?2.3:1.39} d={beast?1.23:.94}/>
            {human?<group>
              <group rotation-y={Math.PI/2} rotation-z={e.hit?.29:0}><Suit id="raider"/></group>
              <Block at={[0,1.13,0]} size={[.46,.25,.42]} color={e.role==='leader'?'#e7ae58':'#262934'}/>
              <Block at={[.42,.7,.15]} size={[e.role==='sniper'?1.32:.86,.13,.11]} color="#1b2632"/>
            </group>:<group scale={beast?1.65:1}>
              <Block at={[0,.39,0]} size={[.83,.42,.39]} color={plate}/>
              <group position={[-.524,.48,0]} rotation-z={e.aim?.07:-.48}>
                <Block at={[0,0,0]} size={[.344,.096,.109]} color={plate}/>
              </group>
              <Block at={[.595,.49,0]} size={[.256,.144,.256]} color="#27343e"/>
              <Block at={[.42,.55,0]} size={[.36,.34,.36]} color={plate}/>
              {[-1,1].map(side=><group key={side} position-z={side*.16}>
                <Block at={[.61,.6,0]} size={[.045,.08,.09]} color="#ff7649" glow/>
                {!beast&&<mesh position={[.32,.743,0]} rotation-z={.24}>
                  <coneGeometry args={[.103,.247,5]}/><meshStandardMaterial color="#182e36"/>
                </mesh>}
                {beast&&<Block at={[.58,.46,0]} size={[.43,.13,.14]} color="#cab898"/>}
                {[-.3,0,.29].map(x=><Block key={x} at={[x,.58,0]} size={[.22,.13,.23]} color={e.weak?'#ffab60':'#738994'}/>)}
                {[-.28,.29].map(x=><Block key={x} at={[x,.18,0]} size={[.13,.36,.13]} color="#243541"/>)}
              </group>)}
            </group>}
          </group>
          <Html position={[0,human||beast?1.58:1+i%2*.25,0]} center zIndexRange={[7,1]}><div className="foe-tag" style={{transform:Math.abs(point[0]-s.player.point[0])<.93?`translate(${point[0]<s.player.point[0]?-56:56}%, -35%)`:undefined}}>{s.target===e.id?'◎ ':''}{e.aim?'⚠ ':''}{e.name} {e.weak?'破甲':e.health}<i style={{width:e.health/e.maxHealth*100+'%'}}/></div></Html>
        </group>
      </group>
    })}
    {s.combat.muzzle>0 && s.combat.target && <Beam start={s.player.point} end={projectMapPoint(s.combat.target,s.mode)} color="#ffdc6c" width={.06}/>}
    {s.combat.flash>0 && <pointLight position={s.player.point} intensity={14} distance={6} color="#fce49a"/>}
    <Player snapshot={s}/>
  </group>
}

export function Road({ points, width, tone, snow, mode = 'district' }: { points: Vec2[]; width: number; tone: string; snow?:boolean; mode?: GameState['mode'] }) {
  const start = points[0]; const end = points[points.length - 1]
  const a = projectMapPoint(start, mode, 0.04); const b = projectMapPoint(end, mode, 0.04)
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]); const angle = Math.atan2(b[2] - a[2], b[0] - a[0])
  return <mesh position={[(a[0] + b[0]) / 2, 0.052, (a[2] + b[2]) / 2]} rotation-y={-angle} receiveShadow><boxGeometry args={[length, 0.05, width * 0.022]} /><meshStandardMaterial color={snow ? '#7896a0' : tone === 'arterial' ? '#263a40' : tone === 'service' ? '#3d5056' : '#33494d'} roughness={1} /></mesh>
}

export function ModelFallback({ color = '#779e9a' }: { color?: string }) { return <><mesh castShadow position={[0, 0.45, 0]}><capsuleGeometry args={[0.24, 0.48, 4, 8]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, 0.98, 0]}><sphereGeometry args={[0.21, 10, 8]} /><meshStandardMaterial color="#d0ad8c" /></mesh></> }

export { Block } from './Forms'
export function Player({ snapshot:s }: { snapshot:WorldSnapshot }) {
  return <group position={s.player.point}>
    <Walker point={s.player.point} id="player" health={s.player.health} scene={s}/>
    <mesh rotation-x={-Math.PI/2} position-y={.012}><ringGeometry args={[.35,.38,32]} /><meshBasicMaterial color="#ffd489" /></mesh>
    <pointLight position-y={.9} color="#efbd73" intensity={1} distance={2} />
  </group>
}
export function Actor({ point, name, id, role, rescuing, health }: WorldSnapshot['actors'][number] & { rescuing?: boolean }) {
  const porter = id === 'porter'
  if (name === '灰壳犬') return <group position={point}>
    <Block at={[0,.32,0]} size={[.68,.34,.39]} color="#4a5257" />
    <Block at={[-.34,.52,0]} size={[.33,.32,.32]} color="#303b44" />
    {[-1,1].map(i=><group key={i} position-z={i*.13}>
      <Block at={[-.5,.56,0]} size={[.05,.06,.07]} color="#ef7f55" glow/>
      {[-.23,.23].map(x=><Block key={x} at={[x,.13,0]} size={[.1,.26,.1]} color="#2f3e44"/>)}
    </group>)}
    <Html center position={[0,1.08,0]} zIndexRange={[7,1]}><div className="world-label blocked">灰壳犬</div></Html>
  </group>
  return <group position={point}>
    {porter && <Block at={[0,.105,-.35]} size={[.56,.18,1.24]} color="#495954" />}
    <Walker id={id} point={point} health={health}/>
    {rescuing && id === 'sela' && <>
      <Block at={[-.18,.53,.16]} size={[.14,.19,.15]} color="#ffcd73" glow />
      <pointLight position={[-.21,.75,.24]} intensity={2.4} color="#ffce79" distance={2.1}/>
    </>}
    {(id !== 'sela' || rescuing) && <Html position={[porter ? .85 : 0,1.3,0]} center zIndexRange={[6,1]}>
      <div className="world-label actor-label">{porter ? role : name}</div>
    </Html>}
  </group>
}

export function FollowCamera({ target, ward }: { target: readonly [number, number, number]; ward:boolean }) {
  const { camera, size } = useThree()
  useLayoutEffect(() => {
    // A narrow screen must frame both beds, including while the player is at the desk.
    const fit = ward && size.width>0 ? Math.max(1,.94*size.height/size.width) : 1
    const x=fit>1 ? 0 : target[0]
    const z=fit>1 ? .94 : target[2]
    camera.position.set(x,.35+10.65*fit,z+9*fit)
    camera.lookAt(x,.35,z)
  }, [camera, target, size.width, size.height, ward])
  return null
}

export function PatientBed({patient,clinic}: { patient:WorldSnapshot['patients'][number];clinic:boolean }) {
  const inside=patient.place==='医疗区'
  const crowded=patient.place==='门厅缺床'
  const light=patient.treated || clinic
  return <group position={patient.point}>
    <Shadow w={inside?1.76:2.1} d={inside?2.38:1.4}/>
    {!inside && !crowded && patient.place!=='门外等候' && <>
      <Block at={[0,.39,-.56]} size={[1.77,.86,.09]} color={patient.place==='车库暖棚'?'#845b40':'#415f68'}/>
      <Block at={[0,.84,-.54]} size={[1.81,.07,.17]} color="#cfdfdd"/>
      {patient.place==='车库暖棚' && <pointLight position={[0,.91,0]} color="#ffad59" intensity={2} distance={2.6}/>}
    </>}
    <group rotation-y={patient.name==='陈川' || !inside ? Math.PI/2 : 0} scale={inside?1:.79}>
      {inside && <>
        {[-.86,.86].map(z=><Block key={z} at={[0,.27,z]} size={[1.1,.54,.09]} color="#385055"/>)}
        <Block at={[0,.37,0]} size={[1.18,.16,2.05]} color="#44585c"/>
      </>}
      <group position-y={inside ? .46 : 0}>
        <Block at={[0,.072,0]} size={[1.05,.135,1.99]} color={inside?'#c3d9ce':'#675344'}/>
        <Block at={[0,.17,-.63]} size={[.74,.16,.39]} color="#efe6cf"/>
        <mesh position={[0,.32,-.57]} castShadow><sphereGeometry args={[.2,12,8]}/><meshStandardMaterial color="#cfa88b"/></mesh>
        <mesh position={[0,.305,-.647]}><sphereGeometry args={[.205,12,8,0,Math.PI*2,1.025,2.116]}/><meshStandardMaterial color="#463534"/></mesh>
        {[-1,1].map(side=><group key={side}>
          <Block at={[side*.061,.502,-.58]} size={[.048,.023,.017]} color="#4a3833"/>
          <Block at={[side*.399,.288,-.12]} size={[.125,.168,.52]} color="#607678"/>
          <Block at={[side*.39,.337,.162]} size={[.122,.122,.141]} color="#dbac92"/>
          <Block at={[side*.149,.227,.891]} size={[.222,.24,.215]} color="#31434b"/>
          {inside&&<Block at={[side*.496,.226,.283]} size={[.053,.13,.91]} color="#708385"/>}
        </group>)}
        <Block at={[0,.37,-.58]} size={[.4,.09,.41]} color="#e2d6c2"/>
        <Block at={[0,.255,.28]} size={[.77,.3,1.27]} color={patient.injury>1?'#a45941':'#428481'}/>
        <Block at={[0,.414,.025]} size={[.78,.028,.11]} color="#e2ce9a"/>
        <Block at={[.47,.46,-.79]} size={[.08,.92,.08]} color="#385055"/>
        <Block at={[.47,.94,-.79]} size={[.28,.15,.26]} color={light?'#ffda86':'#657779'} glow={light}/>
        {light&&<group position={[.35,.461,-.46]}><Halo radius={.92}/></group>}
        {light && <pointLight position={[.45,1.1,-.45]} intensity={2.4} distance={2.65} color="#ffb86d"/>}
      </group>
    </group>
    <Html center position={[0,inside?1.91:1.44,0]} zIndexRange={[7,1]}>
      <div className={`world-label ${inside||crowded?'patient-tag':''} ${crowded?'blocked':''}`}>
        {patient.name}<span> · {inside?'在床':patient.place}</span> · {patient.injury?`伤 ${patient.injury}`:'稳定'}
      </div>
    </Html>
  </group>
}
