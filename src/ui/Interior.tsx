import { memo } from 'react'
import { Surface, Fittings, Halo, type Detail } from './Forms'
import { Html } from '@react-three/drei'
import { STATIONS, isSite, roomBoxes, projectRoomPoint, WORLD_SCALE, type Site, type WorldSnapshot } from '../domain'
import { Block, Actor, Player, PatientBed } from './World'
export default function Interior({ snapshot }: { snapshot: WorldSnapshot }) {
  const { room, cabinet, sealing } = snapshot
  const roof = room === 'bridge'
  const station = isSite(room) ? STATIONS[room] : null
  const wall = station?.color ?? '#465762'
  const lamp = snapshot.blackout && !snapshot.backupPower ? '#f09b52' : '#ffda91'
  const off=snapshot.ward&&!snapshot.backupPower
  const stairwell = room === 'tower' || room === 'property' || room === 'garage' || room === 'bunker'
  return <group>
    <Block at={[0,-.19,0]} size={[42,.24,32]} color={roof ? '#506470' : '#152932'} />
    <ambientLight intensity={.46} color="#ffe2b4" />
    {station ? <>
      <Surface size={[8,7]} height={.079} inside/>
      <Block at={[0,0,0]} size={[8,.15,7]} color="#586266" />
      <Block at={[0,1,-3.55]} size={[8,2,.15]} color={wall} />
      <Block at={[0,1.82,-3.42]} size={[6.7,.08,.1]} color={off?'#564940':lamp} glow={!off} />
      <pointLight position={[.1,2.3,-2]} intensity={off?1.4:10.7} distance={6} color={lamp} />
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
      {snapshot.ward ? <Infirmary snapshot={snapshot}/> : isSite(room) && <Equipment site={room} cabinet={cabinet} />}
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
    <Player snapshot={snapshot} />
  </group>
}

// Equipment sits on the east bench. The bench is also the collision footprint.
function Equipment({ site,cabinet }: { site: Site;cabinet:WorldSnapshot['cabinet'] }) {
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
      case 'water':
      case 'substation':
        return <Motor pump={site==='water'} online={cabinet==='empty'}/>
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
            <meshStandardMaterial color={'#527a89'}/></mesh>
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

function Infirmary({snapshot:s}: {snapshot:WorldSnapshot}) {
  const occupied=s.patients.filter(p=>p.place==='医疗区').length
  return <group>
    <WardTrim clinic={s.clinic}/>
    <group position={[2.71,1.24,-3.11]} scale={.67}><Motor pump={false} online={s.generatorRunning}/></group>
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
    <Html center position={[2.72,1.56,-3.03]} zIndexRange={[6,1]}><div className="world-label">{s.generatorRunning?'发电中':s.backupPower?'蓄电供电':'断电'} · {s.waterOn?'净水中':'停泵'}</div></Html>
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
    {s.clinic && s.backupPower && <>
      <Block at={[-3.78,1.19,.05]} size={[.15,.11,2.75]} color="#9bdccf" glow/>
      <pointLight position={[-2.35,2.2,.12]} color="#aceadb" intensity={5} distance={4}/>
    </>}
  </group>
}

function Motor({pump,online}:{pump:boolean;online:boolean}) {
  return <group>
    <Block at={[0,.073,0]} size={[1.55,.146,.59]} color="#253944"/>
    <mesh position={[-.25,.391,0]} rotation-z={Math.PI/2} castShadow>
      <cylinderGeometry args={[.238,.238,.777,12]}/>
      <meshStandardMaterial color={pump?'#316b76':'#ad693b'} metalness={.29} roughness={.61}/>
    </mesh>
    {[-.54,-.45,-.36,-.27,-.18,-.09,0].map(x=><mesh key={x} position={[x,.391,0]} rotation-y={Math.PI/2}>
      <torusGeometry args={[.245,.016,5,12]}/><meshStandardMaterial color="#293f4e" roughness={.66}/></mesh>)}
    <Block at={[.411,.394,0]} size={[.56,.53,.491]} color={pump?'#497b85':'#c38644'}/>
    {pump?<group>
      <mesh position={[.406,.67,0]}><cylinderGeometry args={[.116,.116,.26,12]}/><meshStandardMaterial color="#9caeb0"/></mesh>
      <mesh position={[.406,.83,0]} rotation-x={Math.PI/2}><torusGeometry args={[.174,.037,6,14]}/><meshStandardMaterial color="#cd5333"/></mesh>
      <Block at={[.406,.83,0]} size={[.345,.047,.047]} color="#cd5333"/>
    </group>:<>
      <Block at={[-.23,.687,0]} size={[.82,.12,.385]} color="#485652"/>
      <Block at={[-.23,.782,0]} size={[.176,.08,.177]} color="#a18c6e"/>
    </>}
    <Block at={[.41,.45,.259]} size={[.39,.25,.04]} color="#16262d"/>
    {[-1,0,1].map(i=><Block key={i} at={[.41+.105*i,.45,.29]} size={[.05,.105,.032]} color={online?'#9df4c2':'#d16345'} glow={online}/>)}
  </group>
}

const WardTrim=memo(function WardTrim({clinic}:{clinic:boolean}){
  const parts:Detail[]=[]
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)parts.push([side*3.83,.55,i-.3-2.8,.12,.855,.922,'#36575c'])
    for(let i=0;i<9;i++)parts.push([side*(i*.358+.72),.128,-1.63,.24,.048,.065,clinic?'#79cfbf':'#c99054'])
    parts.push([side*1.81,.986,-3.368,.06,1.971,.152,'#213943'])
  }
  for(let i=0;i<5;i++)parts.push([-3.38+i*.297,.413,-2.946,.27,.62,.565,i%2?'#d4d7c0':'#718d89'])
  return <group>
    <Fittings parts={parts}/>
    <Block at={[-2.83,.771,-2.96]} size={[1.58,.116,.642]} color="#ded3b4"/>
    {[0,1,2,3].map(i=><group position={[-3.4+i*.189,.84,-2.855]} key={i}>
      <mesh position-y={.126}><cylinderGeometry args={[.06,.064,.25,10]}/><meshStandardMaterial color={i%2?'#51938f':'#cb7840'}/></mesh>
      <Block at={[0,.263,0]} size={[.093,.043,.094]} color="#f3e9d8"/>
    </group>)}
    <group position={[-2.5,.116,-1.415]}><Halo radius={2.25} color={clinic?'#ffe1a4':'#e19354'}/></group>
  </group>
})
