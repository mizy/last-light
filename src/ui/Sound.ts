import { useEffect, useRef, useState } from 'react'
import { projectMapPoint, type WorldPoint, type WorldSnapshot } from '../domain'

export function bearing(source:WorldPoint,listener:WorldPoint) {
  const dx=source[0]-listener[0], dz=source[2]-listener[2]
  return {pan:Math.max(-.92,Math.min(.92,dx/4)),gain:1/(1+(dx*dx+dz*dz)*.06)}
}

type MixInput = {
  s:WorldSnapshot; playing:boolean; muted:boolean; volume:number; shots:number
  event:string|undefined; signal:boolean
}

// Single listener, aligned with the fixed camera. Gain models distance, pan follows screen X.
function soundscape(ctx:AudioContext) {
  const output=ctx.createGain()
  output.gain.value=0
  output.connect(ctx.destination)
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  function voice(hz:number,cut:number) {
    const level=ctx.createGain(),pan=ctx.createStereoPanner()
    const source=hz?ctx.createOscillator():ctx.createBufferSource()
    if('frequency' in source) {
      source.frequency.value=hz
      source.type=hz<100?'triangle':'sine'
    } else {
      source.buffer=noise
      source.loop=true
    }
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=cut
    level.gain.value=0
    source.connect(filter).connect(level).connect(pan).connect(output)
    source.onended=()=>{source.disconnect();filter.disconnect();level.disconnect();pan.disconnect()}
    return {source,level,pan,filter}
  }
  const wind=voice(0,680),generator=voice(53,330),rotor=voice(107,280)
  for(const v of [wind,generator,rotor]) v.source.start()
  let foot=0,radioAt=0,warningAt=0,step=1
  let previous:MixInput|undefined
  function update(next:MixInput) {
    const {s,muted,playing,volume,event,signal}=next
    const now=ctx.currentTime
    const prior=previous
    previous=next
    const active=playing&&!muted&&volume>0
    const gain=active?volume/100*.62:0
    if (output.gain.value!==gain) output.gain.setTargetAtTime(gain,now,.024)
    if (!active) {
      if(ctx.state==='running') void ctx.suspend().catch(()=>{})
      return
    }
    if(ctx.state!=='running') return
    const point=s.player.point
    function cue(hz:number,end:number,duration:number,strength:number,at:WorldPoint=point,delay=0) {
      const {gain,pan}=bearing(at,point)
      const v=voice(hz,hz?2400:end)
      const t=now+delay
      v.pan.pan.value=pan
      v.level.gain.setValueAtTime(0,t)
      v.level.gain.linearRampToValueAtTime(gain*strength,t+.012)
      v.level.gain.exponentialRampToValueAtTime(.0001,t+duration)
      if('frequency' in v.source) v.source.frequency.exponentialRampToValueAtTime(end,t+duration)
      v.source.start(t)
      v.source.stop(t+duration+.02)
    }
    const outdoors=!s.room||s.room==='bridge'
    const storm=s.weather.startsWith('暴雪')
    const motor=bearing([2.72,1,-3],point)
    wind.pan.pan.setTargetAtTime(Math.sin(now*.36)*.65,now,.08)
    wind.filter.frequency.setTargetAtTime(490+Math.sin(now*.91)*180,now,.13)
    wind.level.gain.setTargetAtTime(outdoors?(storm?.38:.16):.031,now,.13)
    for(const v of [generator,rotor]){
      v.pan.pan.setTargetAtTime(motor.pan,now,.12)
      v.level.gain.setTargetAtTime(s.generatorRunning&&(s.ward||s.room==='substation')?motor.gain*(v===generator?.21:.075):0,now,.14)
    }
    const same=prior&&prior.playing&&!prior.muted&&prior.s.room===s.room&&prior.s.mode===s.mode&&!!prior.s.yard===!!s.yard
    if(!same) foot=0
    else {
      const old=prior.s.player.point
      const moved=Math.hypot(old[0]-point[0],old[2]-point[2])
      if(moved<1) foot+=moved
      if(foot>=.59) {
        step=-step
        const boot:WorldPoint=[point[0]+step*.64,0,point[2]]
        cue(0,outdoors&&storm?2290:940,.18,.49,boot)
        cue(step===1?114:97,43,.14,.32,boot)
        foot%=.59
      }
      if(next.shots!==prior.shots||s.combat.muzzle>prior.s.combat.muzzle) {
        cue(0,s.combat.muzzle?4300:840,.29,.88)
        cue(175,38,.26,.38)
      }
      if(s.player.health<prior.s.player.health) cue(160,41,.35,.54)
      if(s.working&&!prior.s.working) cue(0,2430,.48,.46)
      if(s.yard?.live===false&&prior.s.yard?.live) cue(262,392,.54,.24)
    }
    const danger=s.foes.find(e=>e.aim)??s.foes[0]
    if((danger||s.yard?.live)&&now>=warningAt) {
      const source=danger?projectMapPoint(danger.position,s.mode):projectMapPoint({x:835,y:975},'district')
      cue(418,810,.23,.23,source)
      cue(620,450,.21,.19,source,.26)
      warningAt=now+(danger?.aim?1.4:3.6)
    }
    const message=event==='act2.hook'||event==='shelter.signal'
    if((message&&event!==prior?.event)||(s.ward&&signal&&now>=radioAt)) {
      const desk:WorldPoint=s.ward?[.7,1,-3.1]:point
      cue(0,3900,.46,.27,desk)
      cue(784,780,.19,.16,desk,.05)
      cue(990,986,.33,.15,desk,.23)
      radioAt=now+9
    } else if(event&&event!==prior?.event) cue(355,435,.15,.12)
    if(s.yard&&!s.yard.live&&s.yard.open!==prior?.s.yard?.open) {
      for(const [i,hz] of (s.yard.open?[262,392,523]:[392,330,262]).entries()) cue(hz,hz,1,.14,point,.32*i)
    }
  }
  return {ctx,update}
}

export function useSound(input:MixInput) {
  const engine=useRef<ReturnType<typeof soundscape>>()
  const [unavailable,setUnavailable]=useState(false)
  const latest=useRef(input)
  useEffect(()=>{
    latest.current=input
    const audio=engine.current
    if(!audio)return
    if(input.playing&&!input.muted&&input.volume&&audio.ctx.state==='suspended'){
      void audio.ctx.resume().then(()=>audio.update(latest.current)).catch(()=>setUnavailable(true))
    }else audio.update(input)
  },[input])
  useEffect(()=>{
    let failed=false
    function unlock(){
      if(failed||!latest.current.volume||engine.current)return
      let ctx:AudioContext|undefined
      try {
        ctx=new AudioContext()
        const audio=soundscape(ctx)
        engine.current=audio
        void ctx.resume().then(()=>audio.update(latest.current)).catch(()=>setUnavailable(true))
      }catch{
        failed=true
        void ctx?.close().catch(()=>{})
        setUnavailable(true)
      }
    }
    window.addEventListener('pointerdown',unlock)
    window.addEventListener('keydown',unlock)
    return ()=>{
      window.removeEventListener('pointerdown',unlock)
      window.removeEventListener('keydown',unlock)
      void engine.current?.ctx.close().catch(()=>{})
      engine.current=undefined
    }
  },[])
  return unavailable
}
