import { useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { projectDistrictPoint, projectMapPoint, districtMap, logisticsMap, type GameState, type Vec2, type WorldSnapshot } from '../domain'
import { CharacterModel, type CharacterAssetId } from '../assets'

const colorByKind: Record<string, string> = { bunker: '#c8905e', cafe: '#b87363', gas: '#d8b66a', factory: '#718c91', hospital: '#c6d5c8', checkpoint: '#8d9a83', supermarket: '#a9b88f', entrance: '#9c8b72', logistics: '#b18d68', warehouse: '#8c7567', workshop: '#6d8c8a', raider_camp: '#865d62', parking: '#7e8a83', exit: '#b7a26d' }
export function DistrictWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[52, 34]} /><meshStandardMaterial color="#63797b" roughness={0.95} /></mesh>
    <mesh position={[0, -0.02, -8.25]} receiveShadow><boxGeometry args={[36.8, 0.04, 1.9]} /><meshStandardMaterial color="#27434a" roughness={1} /></mesh>
    {districtMap.roads.map(road => <Road key={road.id} points={road.points} width={road.width} tone={road.tone} />)}
    {districtMap.lots.map(lot => <mesh key={lot.id} position={projectDistrictPoint({ x: lot.x + lot.width / 2, y: lot.y + lot.height / 2 }, 0.03)} receiveShadow><boxGeometry args={[lot.width * 0.022, 0.06, lot.height * 0.022]} /><meshStandardMaterial color={lot.kind === 'park' || lot.kind === 'courtyard' ? '#51696b' : '#798b8b'} roughness={1} /></mesh>)}
    <Street />
    {districtMap.props.map(prop => <Prop key={prop.id} {...prop} />)}
    {snapshot.buildings.map(building => <Building key={building.id} {...building} home={snapshot.porterHome} player={snapshot.player.point} />)}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} />)}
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

function Road({ points, width, tone, mode = 'district' }: { points: Vec2[]; width: number; tone: string; mode?: GameState['mode'] }) {
  const start = points[0]; const end = points[points.length - 1]
  const a = projectMapPoint(start, mode, 0.04); const b = projectMapPoint(end, mode, 0.04)
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]); const angle = Math.atan2(b[2] - a[2], b[0] - a[0])
  return <mesh position={[(a[0] + b[0]) / 2, 0.052, (a[2] + b[2]) / 2]} rotation-y={-angle} receiveShadow><boxGeometry args={[length, 0.05, width * 0.022]} /><meshStandardMaterial color={tone === 'arterial' ? '#263a40' : tone === 'service' ? '#3d5056' : '#33494d'} roughness={1} /></mesh>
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

function Building({ point, name, kind, highlighted, repaired, looted, home, player }:
  WorldSnapshot['buildings'][number] & { home: boolean; player: WorldSnapshot['player']['point'] }) {
  const color = colorByKind[kind] ?? '#83938d'
  const shop = kind === 'pharmacy'
  const garage = kind === 'garage'
  const bunker = kind === 'bunker'
  const front = Math.abs(point[0] - player[0]) < 1.35 && point[2] > player[2] && point[2] - player[2] < 2.6
  const label = looted ? `${name} · 已取空` : garage && repaired ? '车库 · 已开启' : name
  return <group position={point}>
    {garage || shop ? <>
      {[-1,1].map(side => <group key={side}>
        <Block at={[side*1.23,.34,0]} size={[.18,.68,2.02]} color="#435457" />
        <Block at={[side*1.23,.69,0]} size={[.2,.05,2.04]} color="#b1c3bf" />
        <Block at={[side*1.23,.72,.79]} size={[.24,.16,.2]} color={shop ? '#a2dbbc' : '#ffc06c'} glow />
      </group>)}
      {shop ? <>
        <Block at={[0,1,-.93]} size={[2.65,2,.2]} color="#24444a" />
        <Block at={[0,1.91,-.84]} size={[2.82,.14,.56]} color="#97b8b1" />
        <Block at={[0,1.51,-.78]} size={[.55,.15,.1]} color="#93f2cd" glow />
        <Block at={[0,1.51,-.78]} size={[.15,.55,.1]} color="#93f2cd" glow />
        <Block at={[0,.32,-.59]} size={[2.25,.64,.45]} color="#ad7853" />
        <Block at={[0,.67,-.59]} size={[2.33,.08,.48]} color="#e4d7b1" />
        {!looted && [-.58,.58].map(x => <Block key={x} at={[x,.85,-.62]} size={[.32,.28,.23]} color="#f7c578" glow />)}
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
        color={!bunker || x < 0 || home ? '#ffbf75' : '#1d353b'} glow={!bunker || x < 0 || home} />)}
      {bunker && <pointLight position={[home ? .45 : -.5,1,1.18]} distance={3} intensity={home ? 3.4 : 1.8} color="#ffae51" />}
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
function Actor({ point, name, id, role }: WorldSnapshot['actors'][number]) {
  const porter = id === 'porter'
  return <group position={point}>
    {porter && <Block at={[0,.105,-.35]} size={[.56,.18,1.24]} color="#495954" />}
    <group scale={.82} rotation-x={porter ? -1.25 : 0} position-y={porter ? .34 : 0}>
      <ModelFallback color={porter ? '#b97653' : id === 'sela' ? '#3b5c75' : '#789995'}/>
    </group>
    {id !== 'sela' && <Html position={[porter ? .85 : 0,1.3,0]} center zIndexRange={[6,1]}>
      <div className="world-label actor-label">{porter ? role : name}</div>
    </Html>}
  </group>
}

function Prop({ x, y, kind }: { x: number; y: number; kind: string }) {
  const point = projectDistrictPoint({ x, y }, .08)
  if (kind === 'tree') return <group position={point}>
    <mesh castShadow position-y={.68}><cylinderGeometry args={[.08,.11,1.35,7]} /><meshStandardMaterial color="#503f34" /></mesh>
    {[1.1,1.55,1.94].map((h,i) => <mesh key={h} castShadow position-y={h}>
      <coneGeometry args={[.67 - .13*i,1.1,8]} /><meshStandardMaterial color={i === 2 ? '#678c87' : '#28494a'}/>
    </mesh>)}
  </group>
  if (kind === 'lamp') return <group position={point}>
    <Block at={[0,.81,0]} size={[.06,1.62,.06]} color="#23343b" />
    <Block at={[0,1.69,0]} size={[.18,.22,.18]} color="#ffcb7f" glow />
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
