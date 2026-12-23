import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { InstancedMesh, Object3D, Points } from 'three'
import type { WorldPoint, WorldSnapshot } from '../domain'
import type { GameSettings } from '../settings'
import { FollowCamera } from './World'
import { Motion } from './Forms'

const District=lazy(()=>import('./District'))
const Interior=lazy(()=>import('./Interior'))
const Courtyard=lazy(()=>import('./Courtyard'))
const Logistics=lazy(()=>import('./Logistics'))

type View = {snapshot:WorldSnapshot; settings:GameSettings; paused:boolean; session:number; onReady:()=>void; strike:number}

function Ready({onReady}:{onReady:()=>void}) {
  useLayoutEffect(onReady,[onReady])
  return null
}

// Sustained slow frames only. A menu, a tab change or a single shader compilation must not change quality.
function Budget({drop}:{drop:()=>void}) {
  const sample=useRef({seconds:0,frames:0})
  useFrame((_,dt)=>{
    if(document.hidden || dt>.25) {sample.current={seconds:0,frames:0};return}
    const w=sample.current
    w.seconds+=dt
    w.frames++
    if(w.seconds>3) {
      if(w.frames/w.seconds<36) drop()
      sample.current={seconds:0,frames:0}
    }
  })
  return null
}

function Flurry({point,rain,low,storm}:{point:WorldPoint;rain:boolean;low:boolean;storm:boolean}) {
  const group=useRef<Points>(null)
  const positions=useMemo(()=>{
    const a=new Float32Array((low?240:storm?1450:670)*3)
    for(let i=0;i<a.length;i+=3) {
      a[i]=((i*73)%1709)/1709*24-12
      a[i+1]=((i*389)%1571)/1571*8
      a[i+2]=((i*187)%1583)/1583*20-10
    }
    return a
  },[low,storm])
  useFrame((_,delta)=>{
    if(!group.current)return
    const dt=Math.min(delta,.05)
    for(let i=0;i<positions.length;i+=3) {
      positions[i]+=dt*(storm?1.95:.63)
      positions[i+1]-=dt*(rain?9:.84+(i%7)*.12)
      if(positions[i+1]<0)positions[i+1]+=8
      if(positions[i]>12)positions[i]-=24
    }
    group.current.geometry.attributes.position.needsUpdate=true
  })
  return <points ref={group} position={[point[0],0,point[2]]} frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
    <pointsMaterial transparent opacity={rain?.42:.69} color="#ddf5ff" depthWrite={false} size={rain?.024:.042}/>
  </points>
}

function Tracks({point}:{point:WorldPoint}) {
  const prints=useRef<InstancedMesh>(null)
  const path=useRef({point,step:0})
  const foot=useMemo(()=>new Object3D(),[])
  useLayoutEffect(()=>{
    const mesh=prints.current!,p=path.current
    if(!p.step)mesh.count=0
    const dx=point[0]-p.point[0],dz=point[2]-p.point[2],d=Math.hypot(dx,dz)
    if(d<.44)return
    if(d>1.25) {p.step=mesh.count=0;p.point=point;return}
    const side=p.step%2?.103:-.103
    foot.position.set(p.point[0]-dz/d*side,.113,p.point[2]+dx/d*side)
    foot.rotation.y=Math.atan2(dx,dz)
    foot.updateMatrix()
    mesh.setMatrixAt(p.step++%36,foot.matrix)
    mesh.count=Math.min(p.step,36)
    mesh.instanceMatrix.needsUpdate=true
    p.point=point
  },[point,foot])
  return <instancedMesh ref={prints} args={[undefined,undefined,36]} frustumCulled={false}>
    <boxGeometry args={[.124,.009,.222]}/>
    <meshBasicMaterial color="#253d48" transparent opacity={.45} depthWrite={false}/>
  </instancedMesh>
}

export default function Stage({snapshot:s,settings,paused,onReady,strike,session}:View) {
  const [slow,setSlow]=useState(false)
  const low=settings.quality==='low'||(settings.quality==='auto'&&(slow||navigator.hardwareConcurrency<=4||matchMedia('(pointer: coarse)').matches))
  const Zone=s.yard?Courtyard:s.room?Interior:s.mode==='district'?District:Logistics
  const point=s.player.point
  const storm=s.weather.startsWith('暴雪'),rain=s.weather.startsWith('冻雨')
  const outdoors=!s.room||s.room==='bridge'
  const dark=s.yard?.dark || s.ward&&!s.backupPower
  const key=session+'-'+(s.yard?'yard':s.room||s.mode)
  const compact=window.innerWidth*window.innerHeight<600000
  const resolution=low ? (compact?1:.76) : Math.min(window.devicePixelRatio,1.35)
  const motion=useMemo(()=>({paused,still:settings.reducedMotion,strike}),[paused,settings.reducedMotion,strike])
  const target=useMemo(()=>new Object3D(),[])
  target.position.set(point[0],0,point[2])
  return <Canvas dpr={resolution} shadows={!low}
    gl={{antialias:compact||!low,alpha:false,powerPreference:'default'}} camera={{position:[0,11,9],fov:42}}
    frameloop={paused?'demand':'always'} data-quality={low?'low':'high'}
    fallback={<div>无法使用 WebGL。请启用硬件加速后重试。</div>}>
    <Suspense fallback={null}>
      <Motion.Provider value={motion}>
        <color attach="background" args={['#122630']}/>
        {outdoors&&<fog attach="fog" args={[s.night?'#183543':storm?'#8caab6':'#75979b',15.8,storm?27:36]}/>}
        <ambientLight intensity={dark?.13:.4} color="#b7d4df"/>
        <primitive object={target}/>
        <directionalLight castShadow={!low} target={target} position={[point[0]-7,12,point[2]+5]}
          intensity={dark?.16:s.night?.49:storm?.97:1.97} color={storm||s.night?'#b2d8f7':'#ffe2af'}
          shadow-mapSize={[1024,1024]} shadow-camera-left={-11} shadow-camera-right={11}
          shadow-camera-top={10} shadow-camera-bottom={-10} shadow-normalBias={.028}/>
        <hemisphereLight intensity={dark?.33:s.night?.52:.93} color="#d1e8e6" groundColor="#32434a"/>
        <Zone key={key} snapshot={s}/>
        <FollowCamera target={point} ward={s.ward}/>
        {outdoors && storm && <Tracks key={"snow-"+key} point={point}/>}
        {!paused&&!settings.reducedMotion && outdoors && (storm||rain||s.weather.startsWith('风雪')) &&
          <Flurry point={point} rain={rain} low={low} storm={storm}/>}
        {!paused&&!low&&settings.quality==='auto'&&<Budget drop={()=>setSlow(true)}/>}
        <Ready key={"ready-"+key} onReady={onReady}/>
      </Motion.Provider>
    </Suspense>
  </Canvas>
}
