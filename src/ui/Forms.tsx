import { createContext, memo, useLayoutEffect, useContext, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Group, Color, InstancedMesh, Object3D, MeshStandardMaterial } from 'three'
import { projectMapPoint, type WorldPoint, type WorldSnapshot } from '../domain'

type XYZ = [number,number,number]
const cube = new BoxGeometry()
const paints = new Map<string,MeshStandardMaterial>()
// One immutable unit mesh and a finite palette per renderer, including the dimmed lamp variant.
export function Block({at,size,color,glow=false}:{at:XYZ;size:XYZ;color:string;glow?:boolean}) {
  const id = color + (glow ? '+' : '')
  let paint = paints.get(id)
  if (!paint) {
    paint = new MeshStandardMaterial({color,roughness:.84,emissive:glow?color:'#000',emissiveIntensity:.74})
    paints.set(id,paint)
  }
  return <mesh geometry={cube} material={paint} scale={size} castShadow={!glow && size[1]>.12}
    position={at} receiveShadow dispose={null}/>
}

export const Motion = createContext({paused:false,still:false,strike:0})
export const Shadow = memo(function Shadow({w,d}:{w:number;d:number}) {
  return <mesh position-y={.006} rotation-x={-Math.PI/2} scale={[w,d,1]}>
    <planeGeometry/>
    <shaderMaterial transparent depthWrite={false}
      vertexShader="varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
      fragmentShader="varying vec2 p; void main(){gl_FragColor=vec4(.018,.053,.064,.54*(1.-smoothstep(.05,1.,dot(p,p))));}"/>
  </mesh>
})

const coats:Record<string,[string,string]> = {
  raider:['#8e4936','#564844'], player:['#b05d35','#ffd079'], sela:['#2c4e68','#9dddec'], eve:['#29695f','#d0ebe3'],
  xu_xingyao:['#b57031','#323d43'], lin_zhixia:['#dce1d3','#a84836']
}
export const Suit=memo(function Suit({id}:{id:string}) {
  const [coat,scarf]=coats[id]??['#645750','#dfad7d']
  return <>
    <group>
      <mesh castShadow position-y={.61}><cylinderGeometry args={[.196,.226,.385,9]}/>
        <meshStandardMaterial color={coat} roughness={.9} flatShading/></mesh>
      <Block at={[0,.575,.209]} size={[.034,.3,.022]} color="#422f28"/>
      <Block at={[0,.6,-.202]} size={[.296,.326,.14]} color="#263d44"/>
      <Block at={[0,.69,-.28]} size={[.255,.045,.036]} color={scarf}/>
      <Block at={[0,.764,.018]} size={[.394,.1,.39]} color={scarf}/>
      <Block at={[.117,.663,.189]} size={[.079,.21,.049]} color={scarf}/>
      <mesh castShadow position={[0,.93,-.034]} scale={[1,1.09,1]}><dodecahedronGeometry args={[.229,0]}/>
        <meshStandardMaterial color={id==='xu_xingyao'?'#ffbb46':coat} flatShading roughness={.93}/></mesh>
      <mesh position={[0,.914,.097]} scale={[.89,1,.86]}><sphereGeometry args={[.165,10,8]}/>
        <meshStandardMaterial color="#cb9779" roughness={.81}/></mesh>
      <Block at={[0,.952,.212]} size={[.263,.071,.047]} color="#20343a"/>
      <Block at={[0,1.029,.151]} size={[.312,.047,.134]} color="#263841"/>
      {id==='player'&&<Block at={[0,1.072,.163]} size={[.113,.051,.063]} color="#ffd078" glow/>}
    </group>
    {[-1,1].map(i=><group key={'arm'+i} position={[i*.237,.73,0]}>
      <Block at={[0,-.122,0]} size={[.13,.282,.17]} color={coat}/>
      <Block at={[0,-.252,.017]} size={[.132,.061,.154]} color={scarf}/>
      <Block at={[0,-.323,.056]} size={[.117,.126,.154]} color="#243239"/>
    </group>)}
    {[-1,1].map(i=><group key={'leg'+i} position={[i*.099,.453,0]}>
      <Block at={[0,-.107,0]} size={[.152,.24,.179]} color="#273d45"/>
      <group position-y={-.204}>
        <Block at={[0,-.091,0]} size={[.141,.217,.157]} color="#344850"/>
        <Block at={[0,-.196,.038]} size={[.159,.113,.248]} color="#17242a"/>
      </group>
    </group>)}
  </>
})

export function Walker({point,id,health,scene}:{point:WorldPoint;id:string;health:number;scene?:WorldSnapshot}) {
  const rig=useRef<Group>(null)
  const {paused,still,strike}=useContext(Motion)
  const pose=useRef({point,health,gait:0,clock:0,move:0,run:false,angle:0,hit:0,elapsed:0,attack:0,cue:scene?strike:0})
  const prone=id==='porter'||!health
  useFrame((_,delta)=>{
    const body=rig.current
    if(!body || body.children.length<5) return
    const p=pose.current
    const dt=paused?0:Math.min(delta,.09)
    p.elapsed+=dt
    p.clock+=dt
    const dx=point[0]-p.point[0], dz=point[2]-p.point[2], distance=Math.hypot(dx,dz)
    if(distance>.0001 && distance<.82) {
      p.angle=Math.atan2(dx,dz)
      p.run=distance/Math.max(.014,p.elapsed)>2.65
      p.gait+=distance*5.5
      p.move=.093
      p.elapsed=0
    }
    p.point=point
    if(p.health>health) p.hit=.32
    if(scene&&strike!==p.cue) {
      p.cue=strike
      if(p.cue) p.attack=.39
    }
    p.health=health
    const attacking=Math.max(p.attack,(scene?.combat.cooldown??0)-.4)>0
    if(attacking&&scene?.combat.target) {
      const t=projectMapPoint(scene.combat.target,scene.mode)
      p.angle=Math.atan2(t[0]-point[0],t[2]-point[2])
    }
    const stride=!still && p.move>0 ? Math.sin(p.gait)*(p.run?.86:.54) : 0
    const lean=scene?.working ? .64 : p.hit>0 ? -.26 : p.move>0 ? (p.run ? .23 : .11) : 0
    body.rotation.set(prone?-Math.PI/2:0,prone?0:p.angle,0)
    body.position.set(0,prone?.23:Math.abs(stride)*.056,prone?(id==='porter'?.18:.51):0)
    const [torso,left,right,legA,legB]=body.children
    torso.rotation.x=lean
    torso.position.z=-lean*.42
    torso.position.y=still||prone?0:.012*Math.sin(p.clock*2.75)
    const reach=scene?.working?-1.2+(still?0:Math.sin(p.clock*10)*.2):0
    left.rotation.x=attacking?-1.47:reach+stride
    right.rotation.x=attacking?-1.86:reach-stride
    left.position.z=right.position.z=lean*.29
    legA.rotation.x=-stride
    legB.rotation.x=stride
    legA.children[1].rotation.x=Math.max(0,stride)*.74
    legB.children[1].rotation.x=Math.max(0,-stride)*.74
    p.move=Math.max(0,p.move-dt)
    p.hit=Math.max(0,p.hit-dt)
    p.attack=Math.max(0,p.attack-dt)
  })
  return <>
    <Shadow w={prone?.78:.91} d={prone?1.64:.64}/>
    <group position-y={id==='porter'?.22:0}><group ref={rig}><Suit id={id}/></group></group>
  </>
}

// Thin, unlit decals are independent of the directional shadow setting.
export const Surface=memo(function Surface({size,height,inside=false,snow=false}:{
  size:[number,number];height:number;inside?:boolean;snow?:boolean
}){
  return <mesh rotation-x={-Math.PI/2} position-y={height}>
    <planeGeometry args={size}/>
    <shaderMaterial transparent depthWrite={false}
      uniforms={{inside:{value:inside},snow:{value:snow}}}
      vertexShader="varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
      fragmentShader={`
        varying vec2 p;
        uniform bool inside,snow;
        float hash(vec2 k){
          vec3 q=fract(vec3(k.xyx)*vec3(.1031,.103,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          vec2 tile=p*1.6;
          float salt=hash(floor(p*38.));
          float dust=hash(floor((p+vec2(p.y*.33,0.))*vec2(8.,27.)));
          float edge=min(fract(tile.x),fract(tile.y));
          float joint=1.-smoothstep(.005,.027,edge);
          float dark=inside?(.18*joint+.067*hash(floor(tile))):.07*salt;
          float frost=(snow?.052:.021)*smoothstep(.39,1.,dust+salt*.28);
          gl_FragColor=frost>dark?vec4(.87,.95,1.,frost):vec4(.03,.07,.08,dark);
        }
      `}/>
  </mesh>
},(a,b)=>a.height===b.height&&a.snow===b.snow&&a.inside===b.inside&&a.size[0]===b.size[0]&&a.size[1]===b.size[1])

export const Halo=memo(function Halo({radius=1,color='#ffbf71'}:{radius?:number;color?:string}){
  return <mesh rotation-x={-Math.PI/2}>
    <planeGeometry args={[radius*2,radius*2]}/>
    <shaderMaterial transparent depthWrite={false} uniforms={{tint:{value:new Color(color)}}}
      vertexShader="varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
      fragmentShader="varying vec2 p;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.48*pow(max(0.,1.-length(p)),1.7));}"/>
  </mesh>
})

export type Detail = [number,number,number,number,number,number,string]
export const Fittings=memo(function Fittings({parts}:{parts:Detail[]}){
  const batch=useRef<InstancedMesh>(null)
  useLayoutEffect(()=>{
    const mesh=batch.current!
    const transform=new Object3D()
    parts.forEach(([x,y,z,w,h,d,c],i)=>{
      transform.position.set(x,y,z)
      transform.scale.set(w,h,d)
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      mesh.setColorAt(i,new Color(c))
    })
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
  },[parts])
  return <instancedMesh ref={batch} castShadow receiveShadow args={[cube,undefined,parts.length]}>
    <meshStandardMaterial roughness={.88}/>
  </instancedMesh>
})
