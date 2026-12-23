import { useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { gateways, routes, STATIONS, isSite, snowBlock, roomBoxes, projectRoomPoint, WORLD_SCALE, projectDistrictPoint, projectMapPoint, districtMap, logisticsMap, type Site, type CrewId, type GameState, type Vec2, type WorldSnapshot } from '../domain'
import { CharacterModel, type CharacterAssetId } from '../assets'

const colorByKind: Record<string, string> = { bunker: '#c8905e', cafe: '#b87363', gas: '#d8b66a', factory: '#718c91', hospital: '#c6d5c8', checkpoint: '#8d9a83', supermarket: '#a9b88f', entrance: '#9c8b72', logistics: '#b18d68', warehouse: '#8c7567', workshop: '#6d8c8a', raider_camp: '#865d62', parking: '#7e8a83', exit: '#b7a26d' }
export function DistrictWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  const snow = snapshot.blackout
  if (snapshot.yard) return <Courtyard snapshot={snapshot}/>
  if (snapshot.room) return <Interior snapshot={snapshot} />
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[52, 34]} /><meshStandardMaterial color={snow ? '#b4c8cd' : '#63797b'} roughness={0.95} /></mesh>
    <Block at={[-16.87,.02,0]} size={[3,.05,32]} color={snow ? '#78989d' : '#27434a'} />
    {snapshot.gateways && (['relay','lab'] as const).map(m=><group key={m} position={projectDistrictPoint(gateways[m],.09)}>
      <Beacon name={routes[m][0].name} exit/>
    </group>)}
    {snow && <group position={projectDistrictPoint({x:snowBlock.x+snowBlock.width/2,y:snowBlock.y+snowBlock.height/2})}>
      <Block at={[0,.23,0]} size={[snowBlock.width*WORLD_SCALE,.45,snowBlock.height*WORLD_SCALE]} color="#becfd1" />
      {[-1.55,-.7,.12,.89,1.53].map((x,i) => <mesh key={x} position={[x,.29,i%2?.14:-.14]} scale={[.85,i%2?.56:.87,.7]} castShadow>
        <dodecahedronGeometry args={[1]} /><meshStandardMaterial color="#eaf5f4" flatShading />
      </mesh>)}
      <Html center position={[0,1.3,0]} zIndexRange={[6,1]}><div className="world-label blocked">东口封闭　↙ 绕行车库</div></Html>
    </group>}
    {districtMap.roads.map(road => <Road key={road.id} points={road.points} width={road.width} tone={road.tone} snow={snow} />)}
    {districtMap.lots.map(lot => <mesh key={lot.id} position={projectDistrictPoint({ x: lot.x + lot.width / 2, y: lot.y + lot.height / 2 }, 0.03)} receiveShadow><boxGeometry args={[lot.width * 0.022, 0.06, lot.height * 0.022]} /><meshStandardMaterial color={snow ? '#a9bfc3' : lot.kind === 'park' || lot.kind === 'courtyard' ? '#51696b' : '#798b8b'} roughness={1} /></mesh>)}
    <Street />
    <group position={projectDistrictPoint({x:595,y:489})}>
      <Block at={[0,.78,0]} size={[.08,1.6,.08]} color="#2d4146" />
      <Block at={[0,1.5,0]} size={[.59,.22,.18]} color={snow ? '#556671' : '#ffdb8b'} glow={!snow} />
      <Block at={[0,.69,.09]} size={[.24,.29,.13]} color="#e46441" glow={snow} />
      {Math.hypot(snapshot.player.point[0]+5.3,snapshot.player.point[2]+2.44)<4 &&
        <Html center position={[-.58,1.09,0]} zIndexRange={[6,1]}><div className="world-label">{snow ? '手摇警铃' : '商街 · 值守点'}</div></Html>}
    </group>
    {districtMap.props.map(prop => <Prop key={prop.id} snow={snow} patients={snapshot.patients} {...prop} />)}
    {snapshot.buildings.map(building => <Building key={building.id} {...building} snow={snow} backupPower={snapshot.backupPower} home={snapshot.porterHome} player={snapshot.player.point} />)}
    {snapshot.patients.map(patient=><PatientBed key={patient.name} patient={patient} clinic={false}/>)}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} rescuing={snapshot.rescuing} />)}
    <Player point={snapshot.player.point} />
  </group>
}

function Beacon({name,active=false,exit=false}:{name:string;active?:boolean;exit?:boolean}) {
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

export function LogisticsWorld({ snapshot:s }: { snapshot: WorldSnapshot }) {
  const color=s.mode==='relay'?'#649792':s.mode==='lab'?'#a67551':'#48636c'
  const ground=s.night?'#4c697b':'#a3b9c1'
  const roads=s.mode==='logistics'?logisticsMap.roads:[{id:s.mode,width:62,tone:'arterial',points:routes[s.mode==='relay'?'relay':'lab'].map(b=>b.position)}]
  return <group>
    <mesh rotation-x={-Math.PI/2} receiveShadow><planeGeometry args={[65,46]}/><meshStandardMaterial color={ground} roughness={1}/></mesh>
    {roads.map(r=>r.points.slice(1).map((p,i)=><Road key={r.id+i} points={[r.points[i],p]} width={r.width} tone={r.tone} mode={s.mode}/>))}
    {[-1,1].map(side=><group key={side}>
      {Array.from({length:22},(_,i)=><group key={i} position={[i*1.95-20,0,side*(12+(i*7%5)*.35)]}>
        <Block at={[0,.7,0]} size={[1.84,1.4+(i%3),2.3]} color="#405860"/>
        <Block at={[0,1.43+(i%3)*.5,0]} size={[1.88,.14,2.36]} color="#a5bbc5"/>
      </group>)}
    </group>)}
    {s.cover.filter(b=>!b.id.startsWith('shed-')).map(b=>{
      const w=b.width*WORLD_SCALE,d=b.height*WORLD_SCALE
      return <group key={b.id} position={projectMapPoint({x:b.x+b.width/2,y:b.y+b.height/2},s.mode)}>
        <Block at={[0,.51,0]} size={[w,1,d]} color={color}/>
        <Block at={[0,1.03,0]} size={[w+.04,.12,d+.04]} color="#c4d5dc"/>
        {[-.41,-.24,0,.24,.41].map(x=><Block key={x} at={[w*x,.52,d/2]} size={[.058,.88,.048]} color="#283f47"/>)}
        {[-.4,.4].map(x=><Block key={x} at={[w*x,.85,d/2+.03]} size={[.19,.09,.04]} color="#ffbb57" glow/>)}
      </group>
    })}
    {s.buildings.map(b=><group key={b.id} position={b.point}>
      <Beacon name={(b.looted?'✓ ':'')+b.name} active={b.id===s.destination} exit={b.kind==='exit'}/>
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

function Encounter({snapshot:s}:{snapshot:WorldSnapshot}) {
  return <group>
    {s.actors.map(actor=><Actor key={actor.id} {...actor}/>)}
    {s.foes.map(e=>{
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
            {human?<group>
              <ModelFallback color={plate}/>
              <Block at={[0,1.13,0]} size={[.46,.25,.42]} color={e.role==='leader'?'#e7ae58':'#262934'}/>
              <Block at={[.42,.7,.15]} size={[e.role==='sniper'?1.32:.86,.13,.11]} color="#1b2632"/>
            </group>:<group scale={beast?1.65:1}>
              <Block at={[0,.39,0]} size={[.83,.42,.39]} color={plate}/>
              <Block at={[.42,.55,0]} size={[.36,.34,.36]} color={plate}/>
              {[-1,1].map(side=><group key={side} position-z={side*.16}>
                <Block at={[.61,.6,0]} size={[.045,.08,.09]} color="#ff7649" glow/>
                {beast&&<Block at={[.58,.46,0]} size={[.43,.13,.14]} color="#cab898"/>}
                {[-.3,0,.29].map(x=><Block key={x} at={[x,.58,0]} size={[.22,.13,.23]} color={e.weak?'#ffab60':'#738994'}/>)}
                {[-.28,.29].map(x=><Block key={x} at={[x,.18,0]} size={[.13,.36,.13]} color="#243541"/>)}
              </group>)}
            </group>}
          </group>
          <Html position={[0,human||beast?1.58:1,0]} center zIndexRange={[7,1]}><div className="foe-tag">{s.target===e.id?'◎ ':''}{e.aim?'⚠ ':''}{e.name} {e.weak?'破甲':e.health}<i style={{width:e.health/e.maxHealth*100+'%'}}/></div></Html>
        </group>
      </group>
    })}
    {s.combat.muzzle>0 && s.combat.target && <Beam start={s.player.point} end={projectMapPoint(s.combat.target,s.mode)} color="#ffdc6c" width={.06}/>}
    {s.combat.flash>0 && <pointLight position={s.player.point} intensity={14} distance={6} color="#fce49a"/>}
    {s.player.health?<Player point={s.player.point}/>:<group position={s.player.point} rotation-z={Math.PI/2}>
      <ModelFallback color="#d2a06a"/>
    </group>}
  </group>
}

function Road({ points, width, tone, snow, mode = 'district' }: { points: Vec2[]; width: number; tone: string; snow?:boolean; mode?: GameState['mode'] }) {
  const start = points[0]; const end = points[points.length - 1]
  const a = projectMapPoint(start, mode, 0.04); const b = projectMapPoint(end, mode, 0.04)
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]); const angle = Math.atan2(b[2] - a[2], b[0] - a[0])
  return <mesh position={[(a[0] + b[0]) / 2, 0.052, (a[2] + b[2]) / 2]} rotation-y={-angle} receiveShadow><boxGeometry args={[length, 0.05, width * 0.022]} /><meshStandardMaterial color={snow ? '#7896a0' : tone === 'arterial' ? '#263a40' : tone === 'service' ? '#3d5056' : '#33494d'} roughness={1} /></mesh>
}

function ModelFallback({ color = '#779e9a' }: { color?: string }) { return <><mesh castShadow position={[0, 0.45, 0]}><capsuleGeometry args={[0.24, 0.48, 4, 8]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, 0.98, 0]}><sphereGeometry args={[0.21, 10, 8]} /><meshStandardMaterial color="#d0ad8c" /></mesh></> }
function AssetCharacter({ id, fallbackColor, loadAsset = false }: { id: CharacterAssetId; fallbackColor?: string; loadAsset?: boolean }) {
  const [requested, setRequested] = useState(false)
  useEffect(() => {
    if (!loadAsset) { setRequested(false); return }
    const timer = window.setTimeout(() => setRequested(true), 300)
    return () => window.clearTimeout(timer)
  }, [loadAsset])
  if (!requested) return <ModelFallback color={fallbackColor} />
  return <Suspense fallback={<ModelFallback color={fallbackColor} />}><CharacterModel id={id} fallback={<ModelFallback color={fallbackColor} />} /></Suspense>
}

type XYZ = [number, number, number]
function Block({ at, size, color, glow = false }: { at: XYZ; size: XYZ; color: string; glow?: boolean }) {
  return <mesh castShadow={!glow} receiveShadow position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={.87} emissive={glow ? color : '#000'} emissiveIntensity={.8} />
  </mesh>
}

function Street() {
  return <group position={projectDistrictPoint({ x:650, y:475 }, .09)}>
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * 1.07,.025,3.25]} size={[.17,.05,4.4]} color="#b4c5c2" />
      <Block at={[side * 3.24,.01,-.51]} size={[4,.04,.18]} color="#9bafaf" />
      {Array.from({length:6}, (_, i) => <Block key={i} at={[side * (1.6 + .92*i),.01,0]} size={[.51,.02,.045]} color="#e8c985" />)}
      <group position={[side * 1.65,0,-1.05]}>
        <Block at={[0,.2,0]} size={[.55,.4,.58]} color="#a47355" />
        <Block at={[0,.43,0]} size={[.6,.06,.62]} color="#e3c78c" />
        <Block at={[.04,.53,0]} size={[.35,.17,.34]} color="#426261" />
      </group>
    </group>)}
    {[-.72,-.36,0,.36,.72].map(x => <Block key={x} at={[x,.01,.6]} size={[.21,.02,.44]} color="#c0cac4" />)}
    {[1.6,2.1,3.9,4.4,4.9].map(z => <Block key={z} at={[0,.01,z]} size={[.05,.02,.29]} color="#d6ac6b" />)}
    <group position={[-2.6,0,-1.3]} rotation-y={.23}>
      <Block at={[0,.22,0]} size={[1.45,.36,.72]} color="#9a5741" />
      <Block at={[-.08,.5,0]} size={[.86,.34,.62]} color="#203942" />
      <Block at={[-.08,.68,0]} size={[.88,.05,.65]} color="#c6d5d2" />
      {[-.45,.45].map(x => <mesh key={x} position={[x,.15,0]} rotation-x={Math.PI/2}>
        <cylinderGeometry args={[.16,.16,.77,10]} /><meshStandardMaterial color="#18282d"/>
      </mesh>)}
    </group>
  </group>
}

function Building({ point, name, kind, highlighted, repaired, looted, home, player, snow, backupPower }:
  WorldSnapshot['buildings'][number] & { home: boolean; snow?:boolean; backupPower?:boolean; player: WorldSnapshot['player']['point'] }) {
  const color = colorByKind[kind] ?? (isSite(kind) ? STATIONS[kind].color : '#83938d')
  const shop = kind === 'pharmacy'
  const garage = kind === 'garage'
  const bunker = kind === 'bunker'
  const lit = !snow || !!(backupPower && (bunker || kind === 'hospital' || kind === 'substation'))
  const front = Math.abs(point[0] - player[0]) < 1.35 && point[2] > player[2] && point[2] - player[2] < 4.5
  const label = looted ? `${name} · 已取空` : garage && repaired ? '车库 · 已开启' : name
  return <group position={point}>
    {garage || shop ? <>
      {[-1,1].map(side => <group key={side}>
        <Block at={[side*1.23,.34,0]} size={[.18,.68,2.02]} color="#435457" />
        <Block at={[side*1.23,.69,0]} size={[.2,.05,2.04]} color="#b1c3bf" />
        <Block at={[side*1.23,.72,.79]} size={[.24,.16,.2]} color={snow && shop ? '#415b60' : shop ? '#a2dbbc' : '#ffc06c'} glow={!shop || !snow} />
      </group>)}
      {shop ? <>
        <Block at={[0,1,-.93]} size={[2.65,2,.2]} color="#24444a" />
        <Block at={[0,1.91,-.84]} size={[2.82,.14,.56]} color={snow ? '#ebf6f8' : '#97b8b1'} />
        <Block at={[0,1.51,-.78]} size={[.55,.15,.1]} color={lit ? '#93f2cd' : '#517075'} glow={lit} />
        <Block at={[0,1.51,-.78]} size={[.15,.55,.1]} color={lit ? '#93f2cd' : '#517075'} glow={lit} />
        <Block at={[0,.32,-.59]} size={[2.25,.64,.45]} color="#ad7853" />
        <Block at={[0,.67,-.59]} size={[2.33,.08,.48]} color="#e4d7b1" />
        {!looted && [-.58,.58].map(x => <Block key={x} at={[x,.85,-.62]} size={[.32,.28,.23]} color="#f7c578" glow={lit} />)}
      </> : <>
        {!repaired && <Block at={[0,.56,.35]} size={[2.3,1.12,.16]} color="#607b80" />}
        {!repaired && [0,.35,.7].map(y => <Block key={y} at={[0,.35+y,.46]} size={[2.28,.08,.04]} color="#d39a55" />)}
      </>}
    </> : <group scale-y={front ? .15 : 1}>
      <Block at={[0,.73,0]} size={[bunker ? 2 : 1.94,1.46,1.53]} color={bunker ? '#33474e' : color} />
      <Block at={[0,1.5,0]} size={[2.08,.15,1.67]} color="#344850" />
      <Block at={[0,1.6,0]} size={[1.98,.05,1.58]} color="#93acad" />
      <Block at={[-.48,1.72,-.25]} size={[.68,.2,.49]} color="#5a6968" />
      <Block at={[0,.57,.78]} size={[.56,1.15,.04]} color={highlighted ? '#b47942' : '#122831'} />
      <Block at={[0,1.19,.87]} size={[.93,.1,.45]} color="#203b43" />
      {[-.64,.64].map(x => <Block key={x} at={[x,.85,.79]} size={[.37,.38,.05]}
        color={lit && (!bunker || x < 0) || bunker && home && x > 0 ? '#ffbf75' : '#1d353b'} glow={lit && (!bunker || x < 0) || bunker && home && x > 0} />)}
      {kind === 'tower' && [1.87,2.46,3.05].map(h => <group key={h} position-y={h}>
        <Block at={[0,0,0]} size={[1.91,.59,1.5]} color="#586974"/>
        {[-.62,0,.62].map(x => <Block key={x} at={[x,.03,.765]} size={[.32,.28,.05]} color={lit ? '#ffcf91' : '#203843'} glow={lit} />)}
      </group>)}
      {kind === 'water' && [-.47,.47].map(x => <mesh key={x} position={[x,1.89,0]} castShadow>
        <cylinderGeometry args={[.39,.39,.7,12]}/><meshStandardMaterial color="#8cadb5" /></mesh>)}
      {kind === 'substation' && [-.6,0,.6].map(x => <group key={x} position-x={x}>
        <Block at={[0,2,0]} size={[.09,.81,.09]} color="#273a4a" />
        {[1.92,2.1,2.28].map(h => <Block key={h} at={[0,h,0]} size={[.32,.09,.32]} color="#dbb27c" />)}
      </group>)}
      {kind === 'hospital' && <group position={[0,1.87,.66]}>
        <Block at={[0,0,0]} size={[.58,.16,.08]} color="#dc5a47" glow={lit}/>
        <Block at={[0,0,0]} size={[.16,.58,.08]} color="#dc5a47" glow={lit}/>
      </group>}
      {snow && <Block at={[0,kind === 'tower'?3.4:1.7,0]} size={[2.08,.17,1.67]} color="#e8f1f3" />}
      {bunker && (lit || home) && <pointLight position={[home ? .45 : -.5,1,1.18]} distance={3} intensity={home ? 3.4 : 1.8} color="#ffae51" />}
    </group>}
    {(!front || shop || garage) && Math.hypot(point[0]-player[0],point[2]-player[2]) < 9 &&
      <Html position={garage ? [-1.45,1,0] : [0,2.1,shop ? -.93 : 0]} center zIndexRange={[8,1]}>
        <div className={`world-label ${highlighted ? 'active' : ''}`}>{label}</div>
      </Html>}
  </group>
}

function Player({ point }: { point: readonly [number, number, number] }) {
  return <group position={point}>
    <group scale={.59}><AssetCharacter id="protagonist" fallbackColor="#d2a06a" loadAsset /></group>
    <mesh rotation-x={-Math.PI/2} position-y={.012}><ringGeometry args={[.35,.38,32]} /><meshBasicMaterial color="#ffd489" /></mesh>
    <pointLight position-y={.9} color="#efbd73" intensity={1} distance={2} />
  </group>
}
function Actor({ point, name, id, role, rescuing, health }: WorldSnapshot['actors'][number] & { rescuing?: boolean }) {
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
    <group scale={.82} rotation-x={porter||!health ? -1.25 : 0} position-y={porter ? .34 : 0}>
      <ModelFallback color={porter ? '#b97653' : id === 'sela' ? '#3b5c75' : id==='lin_zhixia' ? '#ebe3d2' : id==='xu_xingyao' ? '#c78042' : '#527e79'}/>
    </group>
    {rescuing && id === 'sela' && <>
      <Block at={[-.18,.53,.16]} size={[.14,.19,.15]} color="#ffcd73" glow />
      <pointLight position={[-.21,.75,.24]} intensity={2.4} color="#ffce79" distance={2.1}/>
    </>}
    {(id !== 'sela' || rescuing) && <Html position={[porter ? .85 : 0,1.3,0]} center zIndexRange={[6,1]}>
      <div className="world-label actor-label">{porter ? role : name}</div>
    </Html>}
  </group>
}

function Prop({ x, y, kind, snow, patients }: { x: number; y: number; kind: string; snow:boolean; patients:WorldSnapshot['patients'] }) {
  const point = projectDistrictPoint({ x, y }, .08)
  // The windbreak clears the trees immediately in front of the cots.
  if (kind==='tree' && patients.some(p=>Math.abs(p.point[0]-point[0])<1.5 && point[2]>=p.point[2] && point[2]-p.point[2]<2)) {
    return <mesh position={point}><cylinderGeometry args={[.12,.14,.25,7]}/><meshStandardMaterial color="#816952"/></mesh>
  }
  if (kind === 'tree') return <group position={point}>
    <mesh castShadow position-y={.68}><cylinderGeometry args={[.08,.11,1.35,7]} /><meshStandardMaterial color="#503f34" /></mesh>
    {[1.1,1.55,1.94].map((h,i) => <mesh key={h} castShadow position-y={h}>
      <coneGeometry args={[.67 - .13*i,1.1,8]} /><meshStandardMaterial color={snow ? '#dbe8eb' : i === 2 ? '#678c87' : '#28494a'}/>
    </mesh>)}
  </group>
  if (kind === 'lamp') return <group position={point}>
    <Block at={[0,.81,0]} size={[.06,1.62,.06]} color="#23343b" />
    <Block at={[0,1.69,0]} size={[.18,.22,.18]} color={snow ? '#304653' : '#ffcb7f'} glow={!snow} />
  </group>
  return <group position={point}><Block at={[0,.15,0]} size={[.74,.3,.28]} color={kind === 'bench' ? '#957455' : '#9cb1b3'} /></group>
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

function Interior({ snapshot }: { snapshot: WorldSnapshot }) {
  const { room, cabinet, sealing } = snapshot
  const roof = room === 'bridge'
  const station = isSite(room) ? STATIONS[room] : null
  const wall = station?.color ?? '#465762'
  const lamp = snapshot.blackout && !snapshot.backupPower ? '#f09b52' : '#ffda91'
  const stairwell = room === 'tower' || room === 'property' || room === 'garage' || room === 'bunker'
  return <group>
    <Block at={[0,-.19,0]} size={[42,.24,32]} color={roof ? '#506470' : '#152932'} />
    <ambientLight intensity={.46} color="#ffe2b4" />
    {station ? <>
      <Block at={[0,0,0]} size={[8,.15,7]} color="#586266" />
      <Block at={[0,1,-3.55]} size={[8,2,.15]} color={wall} />
      <Block at={[0,1.82,-3.42]} size={[6.7,.08,.1]} color={lamp} glow />
      <pointLight position={[.1,2.3,-2]} intensity={9} distance={6} color={lamp} />
      {[-1,1].map(side => <group key={side}>
        <Block at={[3.98*side,.6,0]} size={[.18,1.2,7.2]} color={wall} />
        <Block at={[2.46*side,.21,3.51]} size={[3,.4,.2]} color={wall} />
        <Block at={[.88*side,.09,2.94]} size={[.07,.025,.95]} color={lamp} glow />
        <Block at={[1.15*side,1.1,-3.42]} size={[.92,.66,.1]} color="#2d4248" />
      </group>)}
      {room==='garage' && <ParkedVan van={snapshot.van}/>}
      {roomBoxes.map((b,i) => (snapshot.ward && i>0) || (room==='garage' && i===1) ? null : <group key={b.id} position={projectRoomPoint({x:b.x+b.width/2,y:b.y+b.height/2})}>
        <Block at={[0,.37,0]} size={[b.width*WORLD_SCALE,.69,b.height*WORLD_SCALE]} color={wall} />
        <Block at={[0,.73,0]} size={[b.width*WORLD_SCALE,.09,b.height*WORLD_SCALE]} color="#beab90" />
        {i === 1 && [-.74,0,.74].map(z => <Block key={z} at={[0,1,z]} size={[1.11,.45,.64]} color={room === 'hospital' || room === 'pharmacy' ? '#dce7e6' : room === 'garage' || room === 'factory' ? '#30414a' : '#987453'}/>)}
        {i === 2 && (room === 'hospital' || room === 'pharmacy') && <Block at={[.56,.88,0]} size={[.48,.18,.62]} color="#e4e3de" />}
      </group>)}
      {snapshot.ward ? <Infirmary snapshot={snapshot}/> : isSite(room) && <Equipment site={room} />}
      {(cabinet !== 'empty' || sealing) && <group position={[0,1,-2.85]}>
        <Block at={[0,0,0]} size={[.84,.48,.48]} color={sealing ? '#bc5d3e' : '#364450'} />
        <Block at={[0,.07,.26]} size={[.59,.09,.03]} color={cabinet === 'open' ? '#9ceabb' : lamp} glow />
        {cabinet === 'open' && <Block at={[0,.45,-.2]} size={[.84,.44,.07]} color="#c7af77" />}
      </group>}
      <Html center position={[0,1.56,-3]} zIndexRange={[6,1]}><div className="world-label">{sealing ? '封门控制台' : snapshot.ward ? '北 · 值班台' : cabinet === 'empty' ? '已取空' : station.work}</div></Html>
      {stairwell && !sealing && <group position={[2.96,0,.23]}>
        {[0,1,2,3,4].map(i => <Block key={i} at={[i*.22-.55,.08+i*.065,0]} size={[.23,.16+i*.13,1.06]} color={i===4 ? lamp : '#acb8b5'}/>)}
        <Html center position={[0,1.13,0]} zIndexRange={[6,1]}><div className="world-label">{room === 'tower'||room === 'property' ? '↑ 屋顶' : '↓ 维护通道'}</div></Html>
      </group>}
    </> : <>
      {snapshot.patients.map(patient=><PatientBed key={patient.name} patient={patient} clinic={false}/>)}
      {roof && Array.from({length:9},(_,i) => <Block key={i} at={[i*2.5-10,.3,-5.4-i%3]} size={[2,1+i%4,2.3]} color="#667d85"/>)}
      <Block at={[0,0,0]} size={[8,.15,2.35]} color={roof ? '#889a9d' : '#576066'} />
      {[-1,1].map(side => <group key={side}>
        <Block at={[0,.26,side*1.14]} size={[8,.34,.13]} color={wall} />
        <Block at={[0,.44,side*1.14]} size={[8,.04,.09]} color={lamp} glow />
        <Block at={[side*3,0,0]} size={[2.17,.16,6.2]} color={wall} />
        <Html center position={[side*3,1.55,0]} zIndexRange={[6,1]}><div className="world-label">{roof ? side<0 ? '住宅' : '物业' : side<0 ? '车库' : '地堡'}</div></Html>
      </group>)}
      {!roof && [-3,-1,1,3].map(x => <group key={x} position-x={x}>
        <Block at={[0,.9,-1.24]} size={[.16,1.8,.24]} color="#995c3e" />
        <Block at={[0,1.65,-1.09]} size={[.34,.14,.16]} color={lamp} glow />
        <pointLight position={[0,1.4,-.9]} distance={3} intensity={2.5} color={lamp}/>
      </group>)}
    </>}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} rescuing={snapshot.ward}/>)}
    <Player point={snapshot.player.point} />
  </group>
}

// Equipment sits on the east bench. The bench is also the collision footprint.
function Equipment({ site }: { site: Site }) {
  const equipment = () => {
    switch (site) {
      case 'bunker':
      case 'checkpoint':
      case 'cafe':
        return <>
          <Block at={[0,.26,0]} size={[1.04,.52,.41]} color="#293f49"/>
          <Block at={[.17,.29,.22]} size={[.56,.17,.03]} color={site==='cafe' ? '#f8b867' : '#73c4b2'} glow/>
          <Block at={[-.41,.67,0]} size={[.04,.79,.04]} color="#939c96"/>
          {[-.34,-.21].map(x => <Block key={x} at={[x,.3,.25]} size={[.09,.11,.05]} color="#cca46c"/>)}
        </>
      case 'tower':
      case 'property':
        return <>
          <Block at={[0,.47,-.14]} size={[1.55,.98,.25]} color="#414d50"/>
          {Array.from({length:8},(_,i)=><Block key={i} at={[(i%4-1.5)*.37,i<4?.24:.7,.01]}
            size={[.32,.39,.07]} color={i===3 ? '#d3a569' : '#759198'} />)}
        </>
      case 'factory':
      case 'garage':
        return <>
          {[-.48,.04].map(x => <mesh key={x} position={[x,.31,0]} rotation-y={Math.PI/2} castShadow>
            <torusGeometry args={[.24,.105,7,12]}/><meshStandardMaterial color="#202d34" roughness={1}/>
          </mesh>)}
          <Block at={[.55,.12,0]} size={[.5,.26,.47]} color="#b65840"/>
        </>
      case 'pharmacy':
      case 'hospital':
        return <>
          <Block at={[-.31,.18,0]} size={[.66,.36,.48]} color="#e3e2cf"/>
          <Block at={[-.31,.19,.25]} size={[.31,.08,.03]} color="#bb5342"/>
          <Block at={[-.31,.19,.25]} size={[.08,.28,.03]} color="#bb5342"/>
        </>
      default:
        return [-.56,0,.56].map(x => <group key={x} position-x={x}>
          <mesh position-y={.36} castShadow><cylinderGeometry args={[.21,.21,.69,10]} />
            <meshStandardMaterial color={site==='substation' ? '#694135' : '#527a89'}/></mesh>
          <Block at={[0,.74,0]} size={[.21,.1,.21]} color="#eabf79"/>
        </group>)
    }
  }
  return <group position={[2.4,.78,1.67]}>{equipment()}</group>
}

function ParkedVan({van}:{van:WorldSnapshot['van']}) {
  return <group position={[-2.67,.08,.19]}>
    <Block at={[0,.21,0]} size={[1.17,.25,2.12]} color="#273941"/>
    {[-.56,.56].map(x=>[-.68,.68].map(z=><mesh key={x+':'+z} position={[x,.18,z]} rotation-z={Math.PI/2}>
      <cylinderGeometry args={[.22,.22,.16,12]}/><meshStandardMaterial color="#18262a"/>
    </mesh>))}
    {van.reason!=='已拆解' && <>
      <Block at={[0,.71,-.29]} size={[1.21,.91,1.52]} color="#b9b8a6"/>
      <Block at={[0,1.2,-.29]} size={[1.29,.1,1.61]} color="#dddaca"/>
      <Block at={[0,.57,0]} size={[1.24,.14,2.04]} color="#bd7840"/>
      <Block at={[0,.81,.59]} size={[1.14,.44,.4]} color="#244757"/>
      <Block at={[0,.49,.8]} size={[1.16,.32,.46]} color="#a8aa9d"/>
      {[-.43,.43].map(x=><Block key={x} at={[x,.45,1.045]} size={[.19,.1,.05]}
        color={van.ready?'#ffcc77':'#4f5b5a'} glow={van.ready}/>)}
    </>}
    <Html center position={[0,1.74,0]} zIndexRange={[6,1]}><div className="world-label">房车 · {van.reason}</div></Html>
  </group>
}

function PatientBed({patient,clinic}: { patient:WorldSnapshot['patients'][number];clinic:boolean }) {
  const inside=patient.place==='医疗区'
  const crowded=patient.place==='门厅缺床'
  const light=patient.treated || clinic
  return <group position={patient.point}>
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
        <Block at={[0,.37,-.58]} size={[.4,.09,.41]} color="#e2d6c2"/>
        <Block at={[0,.255,.28]} size={[.77,.3,1.27]} color={patient.injury>1?'#a45941':'#428481'}/>
        <Block at={[0,.414,.025]} size={[.78,.028,.11]} color="#e2ce9a"/>
        <Block at={[.47,.46,-.79]} size={[.08,.92,.08]} color="#385055"/>
        <Block at={[.47,.94,-.79]} size={[.28,.15,.26]} color={light?'#ffda86':'#657779'} glow={light}/>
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

function Infirmary({snapshot:s}: {snapshot:WorldSnapshot}) {
  const occupied=s.patients.filter(p=>p.place==='医疗区').length
  return <group>
    {s.upgrades.gate && [-1,1].map(i=><Block key={i} at={[i*.88,.48,3.19]} size={[.34,.96,.38]} color="#c68948"/>)}
    {s.upgrades.workshop && <group position={[.7,.45,-3.1]}>
      <Block at={[0,0,0]} size={[1.3,.76,.63]} color="#b77f46"/>
      <Block at={[0,.45,0]} size={[1.4,.14,.68]} color="#627b82"/>
      <Html center position={[0,1,0]} zIndexRange={[6,1]}><div className="world-label">制造间</div></Html>
    </group>}
    {s.upgrades.water && <Block at={[3.53,.75,-2.8]} size={[.34,1.4,.43]} color="#68c6d7" glow={s.waterOn}/>}
    <Block at={[-2.78,1.13,-3.38]} size={[1.01,1.01,.09]} color="#22404b"/>
    {[[.69,.17],[.17,.69]].map(([w,h])=><Block key={w} at={[-2.78,1.14,-3.31]} size={[w,h,.1]}
      color={s.clinic?'#87e4cd':'#df9456'} glow={s.clinic}/>)}
    <Block at={[2.72,.65,-3.03]} size={[1.42,1.19,.8]} color="#36545a"/>
    {[0,1,2,3].map(i=><Block key={i} at={[2.21+i*.32,.72,-2.6]} size={[.19,.56,.06]}
      color={(i<2?s.backupPower:s.waterOn)?'#77cebe':'#855543'} glow={i<2?s.backupPower:s.waterOn}/>)}
    <Html center position={[2.72,1.56,-3.03]} zIndexRange={[6,1]}><div className="world-label">{s.backupPower?'供电':'断电'} · {s.waterOn?'净水中':'停泵'}</div></Html>
    {[-2.7,2.55].map((x,i)=><group key={x}>
      <Block at={[x,.09,i?1.7:.08]} size={[i?2.48:1.53,.02,i?1.26:2.54]} color="#344b50"/>
      {i===1 && occupied<2 && <group position={[x,.18,1.7]}>
        <Block at={[0,.17,0]} size={[1.67,.31,.77]} color="#47565c"/>
        {[-.52,.52].map(a=><Block key={a} at={[a,.36,0]} size={[.3,.55,.74]} color="#9e8052"/>)}
        <Html center position={[0,1,0]} zIndexRange={[6,1]}><div className="world-label">折叠床 · 待铺</div></Html>
      </group>}
      {i===0 && !occupied && <group position={[x,.12,i?1.7:.08]} rotation-y={i?Math.PI/2:0}>
        <Block at={[0,.12,0]} size={[1,.25,1.83]} color="#40565b"/>
        <Block at={[0,.3,0]} size={[1,.17,1.83]} color="#91a9aa"/>
        <Block at={[0,.42,-.54]} size={[.71,.13,.45]} color="#d6d5bf"/>
        <Html center position={[0,1,0]} zIndexRange={[6,1]}><div className="world-label">空床</div></Html>
      </group>}
    </group>)}
    {s.patients.map(patient=><PatientBed key={patient.name} patient={patient} clinic={s.clinic}/>)}
    {s.clinic && <>
      <Block at={[-3.78,1.19,.05]} size={[.15,.11,2.75]} color="#9bdccf" glow/>
      <pointLight position={[-2.35,2.2,.12]} color="#aceadb" intensity={5} distance={4}/>
    </>}
  </group>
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

function Courtyard({snapshot:s}:{snapshot:WorldSnapshot}) {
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
      <Html position={[0,2.85,0]} center zIndexRange={[4,1]}><div className="world-label active">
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
          <Block at={[0,.24,0]} size={[.68,.17,1.58]} color="#915434"/>
          <Block at={[0,.45,.09]} size={[.56,.32,1.1]} color={i?'#bf8a56':'#86abbb'}/>
          <Block at={[0,.45,-.59]} size={[.31,.32,.34]} color="#d1a07f"/>
          {[-.34,.34].map(x=><Block key={x} at={[x,.27,0]} size={[.052,.08,1.95]} color="#758e91"/>)}
        </group>)}
        <Html center position={[yard.escort?1.15:0,.9,1.87]} zIndexRange={[5,1]}><div className="world-label">{yard.injured} · {yard.evacuated?'已安置':'担架'}</div></Html>
      </group>}
    <Encounter snapshot={s}/>
  </group>
}
