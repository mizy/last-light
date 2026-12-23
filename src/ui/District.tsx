import { memo } from 'react'
import { Shadow, Surface, Halo, Fittings, type Detail } from './Forms'
import { Html } from '@react-three/drei'
import { gateways, routes, STATIONS, isSite, snowBlock, WORLD_SCALE, projectDistrictPoint, districtMap, type WorldSnapshot } from '../domain'
import { Beacon, Road, Block, Actor, Player, PatientBed } from './World'
const colorByKind: Record<string, string> = { bunker: '#c8905e', cafe: '#b87363', gas: '#d8b66a', factory: '#718c91', hospital: '#c6d5c8', checkpoint: '#8d9a83', supermarket: '#a9b88f', entrance: '#9c8b72', logistics: '#b18d68', warehouse: '#8c7567', workshop: '#6d8c8a', raider_camp: '#865d62', parking: '#7e8a83', exit: '#b7a26d' }
export default function DistrictWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  const snow = snapshot.blackout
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
    <Surface size={[52,34]} snow={snow} height={.082}/>
    <Street snow={snow}/>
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
    <Player snapshot={snapshot} />
  </group>
}

const Street=memo(function Street({snow}:{snow:boolean}) {
  return <group position={projectDistrictPoint({ x:650, y:475 }, .09)}>
    <StreetEdges snow={snow}/>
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
    <group position={[-3.59,0,-1.44]} rotation-y={.23}>
      <Block at={[0,.22,0]} size={[1.45,.36,.72]} color="#9a5741" />
      <Block at={[-.08,.5,0]} size={[.86,.34,.62]} color="#203942" />
      <Block at={[-.08,.68,0]} size={[.88,.05,.65]} color={snow?'#e5f4f9':'#98b5b1'} />
      <Block at={[.7,.25,0]} size={[.13,.14,.7]} color={snow?'#a7baba':'#ffbe58'} glow={!snow}/>
      <Block at={[-.63,.27,0]} size={[.04,.08,.69]} color="#ce402a"/>
      {snow && <Block at={[.47,.43,0]} size={[.46,.08,.69]} color="#dcebf1"/>}
      {[-.45,.45].map(x => <mesh key={x} position={[x,.15,0]} rotation-x={Math.PI/2}>
        <cylinderGeometry args={[.16,.16,.77,10]} /><meshStandardMaterial color="#18282d"/>
      </mesh>)}
    </group>
  </group>
})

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
    <group position-y={.081}><Shadow w={3.5} d={2.98}/></group>
    {garage || shop ? <>
      {[-1,1].map(side => <group key={side}>
        <Block at={[side*1.23,.34,0]} size={[.18,.68,2.02]} color="#435457" />
        <Block at={[side*1.23,.69,0]} size={[.2,.05,2.04]} color="#b1c3bf" />
        <Block at={[side*1.23,.72,.79]} size={[.24,.16,.2]} color={snow && shop ? '#415b60' : shop ? '#a2dbbc' : '#ffc06c'} glow={!shop || !snow} />
      </group>)}
      {shop ? <>
        <Shopfront snow={!!snow}/>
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
      {[-.79,.79].map(x=><Block key={x} at={[x,1.63,.012]} size={[.062,.098,1.51]} color="#53696a"/>)}
      {lit&&<group position={[.18,.104,1.14]}><Halo radius={1.43}/></group>}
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

function Prop({ x, y, kind, snow, patients }: { x: number; y: number; kind: string; snow:boolean; patients:WorldSnapshot['patients'] }) {
  const point = projectDistrictPoint({ x, y }, .08)
  // The windbreak clears the trees immediately in front of the cots.
  if (kind==='tree' && patients.some(p=>Math.abs(p.point[0]-point[0])<1.5 && point[2]>=p.point[2] && point[2]-p.point[2]<2)) {
    return <mesh position={point}><cylinderGeometry args={[.12,.14,.25,7]}/><meshStandardMaterial color="#816952"/></mesh>
  }
  if (kind === 'tree') return <group position={point}>
    <mesh castShadow position-y={.68}><cylinderGeometry args={[.08,.11,1.35,7]} /><meshStandardMaterial color="#503f34" /></mesh>
    {snow&&[.94,1.42,1.81].map((h,i)=><mesh key={i} position-y={h}>
      <coneGeometry args={[.728-i*.136,1.07,9]}/><meshStandardMaterial color="#28474e" roughness={1}/></mesh>)}
    {[1.1,1.55,1.94].map((h,i) => <mesh key={h} castShadow position-y={h}>
      <coneGeometry args={[.67 - .13*i,1.1,8]} /><meshStandardMaterial color={snow ? '#dbe8eb' : i === 2 ? '#678c87' : '#28494a'}/>
    </mesh>)}
  </group>
  if (kind === 'lamp') return <group position={point}>
    {!snow&&<group position-y={.04}><Halo radius={1.48}/></group>}
    <Block at={[0,.23,0]} size={[.12,.46,.12]} color="#253743"/>
    <Block at={[0,1.83,0]} size={[.28,.053,.28]} color={snow?'#c6dae7':'#283c45'}/>
    <Block at={[0,.81,0]} size={[.06,1.62,.06]} color="#23343b" />
    <Block at={[0,1.69,0]} size={[.18,.22,.18]} color={snow ? '#304653' : '#ffcb7f'} glow={!snow} />
  </group>
  return <group position={point}><Block at={[0,.15,0]} size={[.74,.3,.28]} color={kind === 'bench' ? '#957455' : '#9cb1b3'} /></group>
}

// Morning stalls and a suspended string of lamps share the same attachment points after the outage.
const Shopfront=memo(function Shopfront({snow}:{snow:boolean}){
  const enamel='#325259',ice='#dce9ef'
  const parts:Detail[]=[]
  for(const side of [-1,1]){
    const x=side*1.99
    parts.push([x,1.02,-.85,1.31,2.04,.32,enamel],[x,2.08,-.76,1.39,.12,.65,snow?ice:'#426c6e'],
      [x,.41,-.42,1.34,.77,.59,'#925940'],[x,.83,-.4,1.38,.07,.65,'#ddb58b'])
    for(let j=-2;j<=2;j++) {
      parts.push([x+j*.265,1.76,-.4,.265,.1,.78,snow?ice:j%2?'#bc5439':'#edd0a2'],
        [x+j*.265,1.643,-.017,.263,.183,.052,j%2?'#a65039':'#cfb590'])
      if(!snow) parts.push([x+j*.208,.975,-.36,.126,.186+.06*(j%2),.145,j%2?'#c05831':'#c99843'])
    }
    if(snow)parts.push([x,.91,-.4,1.34,.111,.59,ice])
    for(let i=0;i<6;i++) parts.push([side*1.21,.13,1.4+.46*i,.187,.086,.32,snow?ice:i%2?'#d09e59':'#303e43'])
    parts.push([side*3.37,1.32,-2.12,.082,2.62,.081,'#29434a'])
    for(let i=0;i<6;i++)parts.push([side*3.37,.47+i*.146,-2.12,.088,.065,.093,'#c68543'])
  }
  // Cable sags between two posts. Segments and lamps share one curve.
  return <group>
    <Fittings parts={parts}/>
    {[-1,1].map(i=><group key={i} position-x={i*1.98}>
      <Block at={[0,1.26,-.68]} size={[1.12,.75,.05]} color={snow?'#263c4c':'#ffc480'} glow={!snow}/>
      {!snow&&<group position={[0,.05,.09]}><Halo radius={1.49}/></group>}
      {Array.from({length:4},(_,j)=><Block key={j} at={[-.52+.35*j,1.26,-.64]} size={[.034,.74,.034]} color={enamel}/>)}
    </group>)}
    {Array.from({length:20},(_,i)=>{
      const x=(i-9.5)*.337,y=2.22+.039*x*x
      return <group key={i} position={[x,y,-2.12]} rotation-z={x*.078}>
        <Block at={[0,0,0]} size={[.348,.021,.02]} color="#182b35"/>
        {i%2===0&&<mesh position-y={-.086}><sphereGeometry args={[.057,8,6]}/>
          <meshBasicMaterial color={snow?'#546673':i%4?'#ffd578':'#ff9958'}/></mesh>}
      </group>
    })}
    {!snow&&<pointLight position={[0,1.6,.04]} intensity={6} distance={3.8} color="#ffc077"/>}
  </group>
})

const StreetEdges=memo(function StreetEdges({snow}:{snow:boolean}){
  const parts:Detail[]=[]
  for(const side of [-1,1]) {
    for(let j=0;j<36;j++){
      const x=side*(1.52+j*.56)
      if(j<4||j>6)parts.push([x,.013,-.675,.544,.021,.218,snow?'#d3e4ed':'#839899'])
      if(snow)parts.push([x,.032+.019*Math.sin(j),-.828,.57,.109,.23+.14*Math.sin(j*3.1),'#d5e4ef'])
      parts.push([x,.006,-3.26,.473,.012,.04,'#a7b3ae'])
    }
    for(const j of [-1,1]) parts.push([side*.43+j*.06,.004,2.08,.039,.007,3.25,snow?'#779099':'#293a40'])
    if(snow)for(let j=0;j<14;j++)parts.push([side*1.072,.066,j*.26+1,.216,.1,.32,'#d4e4ed'])
  }
  return <Fittings parts={parts}/>
})
