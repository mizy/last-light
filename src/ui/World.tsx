import { useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { STATIONS, isSite, snowBlock, roomBoxes, projectRoomPoint, WORLD_SCALE, projectDistrictPoint, projectMapPoint, districtMap, logisticsMap, type Site, type GameState, type Vec2, type WorldSnapshot } from '../domain'
import { CharacterModel, type CharacterAssetId } from '../assets'

const colorByKind: Record<string, string> = { bunker: '#c8905e', cafe: '#b87363', gas: '#d8b66a', factory: '#718c91', hospital: '#c6d5c8', checkpoint: '#8d9a83', supermarket: '#a9b88f', entrance: '#9c8b72', logistics: '#b18d68', warehouse: '#8c7567', workshop: '#6d8c8a', raider_camp: '#865d62', parking: '#7e8a83', exit: '#b7a26d' }
export function DistrictWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  const snow = snapshot.blackout
  if (snapshot.room) return <Interior snapshot={snapshot} />
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[52, 34]} /><meshStandardMaterial color={snow ? '#b4c8cd' : '#63797b'} roughness={0.95} /></mesh>
    <Block at={[-16.87,.02,0]} size={[3,.05,32]} color={snow ? '#78989d' : '#27434a'} />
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
    {districtMap.props.map(prop => <Prop key={prop.id} snow={snow} {...prop} />)}
    {snapshot.buildings.map(building => <Building key={building.id} {...building} snow={snow} backupPower={snapshot.backupPower} home={snapshot.porterHome} player={snapshot.player.point} />)}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} rescuing={snapshot.rescuing} />)}
    <Player point={snapshot.player.point} />
  </group>
}

export function LogisticsWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[52, 34]} /><meshStandardMaterial color="#657b76" roughness={1} /></mesh>
    {logisticsMap.roads.map(road => <Road key={road.id} points={road.points} width={road.width} tone={road.tone} mode="logistics" />)}
    <mesh position={[0, 0.02, -7.4]} receiveShadow><boxGeometry args={[8, 0.08, 1.2]} /><meshStandardMaterial color="#4a5c5d" roughness={1} /></mesh>
    {snapshot.buildings.map(building => <Building key={building.id} {...building} home={snapshot.porterHome} player={snapshot.player.point} />)}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} />)}
    <Player point={snapshot.player.point} />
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
function Actor({ point, name, id, role, rescuing }: WorldSnapshot['actors'][number] & { rescuing?: boolean }) {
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
    <group scale={.82} rotation-x={porter ? -1.25 : 0} position-y={porter ? .34 : 0}>
      <ModelFallback color={porter ? '#b97653' : id === 'sela' ? '#3b5c75' : '#789995'}/>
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

function Prop({ x, y, kind, snow }: { x: number; y: number; kind: string; snow:boolean }) {
  const point = projectDistrictPoint({ x, y }, .08)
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

export function FollowCamera({ target }: { target: readonly [number, number, number] }) {
  const { camera } = useThree()
  useLayoutEffect(() => {
    camera.position.set(target[0], 11, target[2] + 9)
    camera.lookAt(target[0], .35, target[2])
  }, [camera, target])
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
      {roomBoxes.map((b,i) => <group key={b.id} position={projectRoomPoint({x:b.x+b.width/2,y:b.y+b.height/2})}>
        <Block at={[0,.37,0]} size={[b.width*WORLD_SCALE,.69,b.height*WORLD_SCALE]} color={wall} />
        <Block at={[0,.73,0]} size={[b.width*WORLD_SCALE,.09,b.height*WORLD_SCALE]} color="#beab90" />
        {i === 1 && [-.74,0,.74].map(z => <Block key={z} at={[0,1,z]} size={[1.11,.45,.64]} color={room === 'hospital' || room === 'pharmacy' ? '#dce7e6' : room === 'garage' || room === 'factory' ? '#30414a' : '#987453'}/>)}
        {i === 2 && (room === 'hospital' || room === 'pharmacy') && <Block at={[.56,.88,0]} size={[.48,.18,.62]} color="#e4e3de" />}
      </group>)}
      {isSite(room) && <Equipment site={room} />}
      {(cabinet !== 'empty' || sealing) && <group position={[0,1,-2.85]}>
        <Block at={[0,0,0]} size={[.84,.48,.48]} color={sealing ? '#bc5d3e' : '#364450'} />
        <Block at={[0,.07,.26]} size={[.59,.09,.03]} color={cabinet === 'open' ? '#9ceabb' : lamp} glow />
        {cabinet === 'open' && <Block at={[0,.45,-.2]} size={[.84,.44,.07]} color="#c7af77" />}
      </group>}
      <Html center position={[0,1.56,-3]} zIndexRange={[6,1]}><div className="world-label">{sealing ? '封门控制台' : cabinet === 'empty' ? '已取空' : station.work}</div></Html>
      {stairwell && !sealing && <group position={[2.96,0,.23]}>
        {[0,1,2,3,4].map(i => <Block key={i} at={[i*.22-.55,.08+i*.065,0]} size={[.23,.16+i*.13,1.06]} color={i===4 ? lamp : '#acb8b5'}/>)}
        <Html center position={[0,1.13,0]} zIndexRange={[6,1]}><div className="world-label">{room === 'tower'||room === 'property' ? '↑ 屋顶' : '↓ 维护通道'}</div></Html>
      </group>}
    </> : <>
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
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} />)}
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
