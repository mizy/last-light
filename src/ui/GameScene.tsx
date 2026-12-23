import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CONTENT_VERSION, inYard, posts, CREW, crewName, planNames, tasks, fieldAction, capacity, payload, fieldCover, gateways, canDepart, ORDERS, commandCompanion, CARGO, cargoNames, isUnsafe, manageCargo, lossText, weather, roomHint, knownBuildings,
  districtGoal, districtMap, snowBlock, preparationStatus, roomBoxes, bridgeBoxes, isSite,
  type CargoCommand, type Cargo, attack, createWorldSnapshot, formatGameTime, interact, movePlayer, stepSimulation, resumeFromPause, isAtHome, getLocation, chooseEvent, resetGame, setPausedBy, retreatAfterDefeat, type ChoiceId, type GameState } from '../domain'
import { archiveEnding, pastEndings, continueGame, readSlot, MANUAL_SLOTS, saveGame, type LoadResult, type ReadSlot, type SaveSlot } from '../storage'
import { loadSettings, saveSettings } from '../settings'
import { ShelterPanel } from './ShelterPanel'
import { SettingsPanel, EventPanel, DefeatPanel } from './Menus'
import './GameScene.css'
import { controls, foeMark } from './controls'
import { useSound } from './Sound'
const Stage=lazy(()=>import('./Stage'))
class StageBoundary extends Component<{children:React.ReactNode;onFail:()=>void}> {
  state={ failed:false }
  static getDerivedStateFromError() {return {failed:true}}
  componentDidCatch(){this.props.onFail()}
  render(){
    return this.state.failed ? null : this.props.children
  }
}

type MoveKey = 'arrowup' | 'arrowdown' | 'arrowleft' | 'arrowright' | 'shift'
function DirectionButton({ label, ariaLabel, keyName, onDirection }: { label: string; ariaLabel: string; keyName: MoveKey; onDirection: (key: MoveKey, active: boolean) => void }) { return <button type="button" aria-label={ariaLabel} style={{ touchAction: 'none' }} onPointerDown={event => { event.currentTarget.setPointerCapture?.(event.pointerId); onDirection(keyName, true) }} onPointerUp={() => onDirection(keyName, false)} onPointerCancel={() => onDirection(keyName, false)} onLostPointerCapture={() => onDirection(keyName, false)}>{label}</button> }
function TouchControls({ onDirection, onInteract, onMelee, onRanged }: { onDirection: (key: MoveKey, active: boolean) => void; onInteract: () => void; onMelee: () => void; onRanged: () => void }) { return <div className="touch-controls"><div className="touch-pad"><DirectionButton label="▲" ariaLabel="向上移动" keyName="arrowup" onDirection={onDirection} /><div><DirectionButton label="◀" ariaLabel="向左移动" keyName="arrowleft" onDirection={onDirection} /><DirectionButton label="▶" ariaLabel="向右移动" keyName="arrowright" onDirection={onDirection} /></div><DirectionButton label="▼" ariaLabel="向下移动" keyName="arrowdown" onDirection={onDirection} /></div><div className="touch-actions"><DirectionButton label="冲" ariaLabel="冲刺" keyName="shift" onDirection={onDirection} /><button className="touch-interact" aria-label="互动" onClick={onInteract}>互动</button><button aria-label="近战攻击" onClick={onMelee}>近战</button><button aria-label="远程攻击" onClick={onRanged}>射击</button></div></div> }

type Menu = 'load' | 'save' | 'settings' | 'new' | 'map' | 'bag' | 'ledger' | null
const slots: Record<ReadSlot, string> = {
  slot1: '手动槽 1', slot2: '手动槽 2', slot3: '手动槽 3', primary: '自动安全点',
  backup: '上一备份', interrupt: '中断快照', archiveOpen: '通关 · 开放', archiveClosed: '通关 · 封闭', archiveSignal: '通关 · 观望',
}
const inCombat = (s: GameState) => s.finale.live || s.enemies.length > 0 || s.field.breach > 0
const team = (s: GameState) => ['主角', ...(s.mode !== 'district' ? s.party : s.characters)
  .filter(c => c.joined && c.alive && c.id===s.shelter.companion && s.shelter.order!=='return').map(c => c.name)].join('、')
const historyHint='通关记录已保留，可在「读档」的往期通关槽查看'

const touchLayout=matchMedia('(pointer:coarse),(max-width:760px)')

export function GameScene() {
  const [touch,setTouch]=useState(touchLayout.matches)
  useEffect(()=>{
    const change=()=>setTouch(touchLayout.matches)
    touchLayout.addEventListener('change',change)
    return ()=>touchLayout.removeEventListener('change',change)
  },[])
  const [state, render] = useState(resetGame)
  const [playing, setPlaying] = useState(false)
  const [menu, setMenu] = useState<Menu>(null)
  const [status, setStatus] = useState('')
  const [archiveError,setArchiveError]=useState('')
  const keepEnding=(s:GameState, {loadMessage,confirmation}:{loadMessage?:string;confirmation?:string}={})=>{
    const result=archiveEnding(s)
    setArchiveError(result.ok?'':result.message)
    const notice=!result.ok ? '通关档写入失败。可在暂停菜单重试。'+result.message
      : result.pastEnding ? historyHint : confirmation
    if(loadMessage || notice) setStatus([loadMessage,notice].filter(Boolean).join(' · '))
    return result.ok
  }
  const [settings, setSettings] = useState(loadSettings)
  const latest = useRef(state)
  const keys = useRef(new Set<string>())
  const active = useRef(false)
  const [unloaded,setUnloaded]=useState(false)
  const [ready,setReady]=useState(false)
  const onReady=useCallback(()=>setReady(true),[])
  const strikes=useRef(0)
  const [session,setSession]=useState(0)
  const resetView=()=>{
    setSession(id=>id+1)
    setReady(false)
    strikes.current=0
    keys.current.clear()
    active.current=true
  }
  const publish = (next: GameState) => {
    if (latest.current.district.room !== next.district.room || latest.current.mode!==next.mode || inYard(latest.current)!==inYard(next)) {
      keys.current.clear()
      setReady(false)
    }
    latest.current = next
    if (next.paused || next.currentEvent) keys.current.clear()
    render(next)
  }
  const write = (next: GameState, slot: SaveSlot, overwrite = false) => {
    const result = saveGame(next, Date.now(), slot, overwrite)
    if(result.ok && slot==='interrupt' && (next.expedition||next.finale.live)) setStatus('')
    else setStatus(result.ok ? `${slots[slot]}已保存` : result.message)
    return result.ok
  }
  const start = () => {
    if(latest.current.flags.completed && !keepEnding(latest.current)) return
    const fresh = { ...resetGame(), worldSeed: crypto.getRandomValues(new Uint32Array(4)).join('-') }
    const saved=saveGame(fresh,Date.now(),'primary',true)
    if(!saved.ok && saved.code==='archive'){
      setArchiveError(saved.message)
      return
    }
    if(!saved.ok && !window.confirm(saved.message+' 仍要开始吗？关闭页面前请另存到可用的手动槽。')) return
    setStatus(saved.ok?(saved.pastEnding?historyHint:'自动安全点已保存'):saved.message)
    setArchiveError('')
    resetView()
    publish(fresh)
    setMenu(null)
    setPlaying(true)
  }
  const openLoad = () => { setStatus(''); setMenu('load') }
  const load = (result: LoadResult) => {
    if (!result.ok) { setStatus(result.message); return }
    if(latest.current.flags.completed && archiveError && !keepEnding(latest.current)) return
    resetView()
    publish(result.state)
    setPlaying(true)
    setMenu(null)
    if(result.state.flags.completed) keepEnding(result.state,{loadMessage:result.message})
    else {
      setStatus(result.message)
      setArchiveError('')
    }
  }
  const toTitle = () => {
    const current = latest.current
    if (!write(current, 'interrupt') && !window.confirm('中断快照写入失败。仍要离开并放弃未保存的进度吗？')) return
    active.current = false
    setReady(false)
    setMenu(null)
    setPlaying(false)
  }
  const apply = (next: GameState) => {
    const before = latest.current
    if (next === before) return
    publish(next)
    const a = before.district, b = next.district
    const transfer = before.mode !== next.mode || a.room !== b.room
    const chosen = !!before.currentEvent && before.currentEvent !== next.currentEvent
    const danger = isUnsafe(next)
    const safe = before.shelter.history !== next.shelter.history || before.shelter.order !== next.shelter.order || transfer || chosen || a.night !== b.night || a.searchUntil !== b.searchUntil ||
      a.bag !== b.bag || a.searched !== b.searched || before.phase !== next.phase || before.lastReportAt !== next.lastReportAt ||
      (!isAtHome(before) && isAtHome(next)) || before.flags !== next.flags || before.buildings !== next.buildings
    if (danger) {
      const progress=before.finale.stage!==next.finale.stage || before.field.task?.id!==next.field.task?.id || !!before.finale.gate!==!!next.finale.gate
      if (progress || !isUnsafe(before) || safe || next.eventLog !== before.eventLog) write(next, 'interrupt')
    } else if (safe || isUnsafe(before)) {
      if (transfer) write(next, 'interrupt')
      const saved = write(next, 'primary')
      if (next.flags.completed && !before.flags.completed)
        keepEnding(next,{confirmation:saved?'已保留通关档案与安全点':undefined})
    }
  }
  const pause = () => publish(setPausedBy(latest.current, 'manual'))
  const resume = () => publish(resumeFromPause(latest.current))
  const direction = (key: MoveKey, held: boolean) => {
    if (held) keys.current.add(key)
    else keys.current.delete(key)
  }
  const choose = (id: ChoiceId) => {
    if (id === 'summary.restart') { setMenu('new'); return }
    apply(chooseEvent(latest.current, id))
    if (id === 'summary.exit') toTitle()
  }

  useEffect(() => {
    if (!status) return
    const timer = window.setTimeout(() => setStatus(''), 4800)
    return () => clearTimeout(timer)
  }, [status])

  useEffect(() => {
    if (!playing) return
    const interrupt = () => {
      if (!active.current) return
      setMenu(null)
      const next = setPausedBy(latest.current, 'visibility')
      publish(next)
      write(next, 'interrupt')
    }
    const visibility = () => { if (document.hidden) interrupt() }
    const clearInput = () => keys.current.clear()
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', interrupt)
    window.addEventListener('blur', clearInput)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', interrupt)
      window.removeEventListener('blur', clearInput)
      clearInput()
    }
  }, [playing])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      const s = latest.current
      if (event.key === 'Escape' || (menu === 'ledger' && event.key.toLowerCase() === 'l') || (menu === 'bag' && event.key.toLowerCase() === 'i')) {
        if (menu) setMenu(null)
        else if (playing && s.player.alive) s.paused ? resume() : pause()
        return
      }
      if (!playing || menu || s.paused || s.currentEvent) return
      const key = event.key.toLowerCase()
      if (key.startsWith('arrow')) event.preventDefault()
      if (!ready && !['w','a','s','d','shift'].includes(key) && !key.startsWith('arrow')) return
      keys.current.add(key)
      if (key === 'i' && !inYard(s) && s.mode === 'district' && !s.enemies.length && s.district.searchUntil === null) {
        keys.current.clear()
        setMenu('bag')
      }
      if (key === 'l' && s.flags.gateSealed && s.player.alive && !inCombat(s)) { keys.current.clear(); setMenu('ledger') }
      if (key === 'f') apply(interact(s,'enter'))
      if (key === 'e') apply(interact(s))
      if ((s.expedition||s.finale.live) && !event.repeat) {
        const command=({r:'escape','1':'heal','2':'light','3':'revive',x:'cancel'} as const)[key as 'r'|'1'|'2'|'3'|'x']
        if(command) apply(fieldAction(s,command))
        if(['z','c','v'].includes(key)) apply(commandCompanion(s,ORDERS[['z','c','v'].indexOf(key)]))
      }
      if (key === 'j' || key === 'k') attackWith(key === 'j' ? 'melee' : 'ranged')
      if (key === 'm' && !inCombat(s)) { pause(); setMenu('map') }
    }
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [playing, menu, ready])

  useEffect(() => {
    if (!playing || !ready || menu || state.paused || state.currentEvent) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const elapsed = now - last
      if (elapsed >= 15 && !document.hidden && active.current) {
        last = now
        const held = keys.current
        const x = Number(held.has('d') || held.has('arrowright')) - Number(held.has('a') || held.has('arrowleft'))
        const y = Number(held.has('s') || held.has('arrowdown')) - Number(held.has('w') || held.has('arrowup'))
        const s = latest.current
        const moved = x || y ? movePlayer(s, { x, y }, elapsed, held.has('shift')) : s
        apply(stepSimulation(moved, elapsed))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, ready, menu, state.paused, state.currentEvent])

  const snapshot = useMemo(() => createWorldSnapshot(state), [state])
  const silent=useSound({s:snapshot,playing,muted:!!menu||state.paused||!ready,volume:settings.volume,
    shots:strikes.current,event:state.currentEvent?.id,signal:!!state.flags.signal})
  const nearby = snapshot.interactions.find(item => item.id !== 'enter')
  const door = snapshot.interactions.find(item => item.id === 'enter')
  const extras = snapshot.interactions.filter(item => item !== nearby && item !== door && (item.id !== 'sela' || snapshot.ward))
  const goal = districtGoal(state)
  const pos = state.player.position
  const compass = goal && Math.hypot(goal.x-pos.x,goal.y-pos.y) > 42
    ? ['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(goal.y-pos.y,goal.x-pos.x)*4/Math.PI)+8)%8] : ''
  const shock = !settings.reducedMotion && state.currentEvent?.id === 'disaster.day0'
  const storm = !snapshot.yard && snapshot.blackout && !snapshot.room && snapshot.mode === "district"
  const attackWith = (mode: 'melee' | 'ranged') => {
    const next=attack(latest.current,mode)
    if(next.step>latest.current.step) strikes.current++
    apply(next)
  }
  const act = () => apply(interact(latest.current, nearby?.id))
  const inventory = state.expedition?.carried ?? state.resources
  const close = () => setMenu(null)
  const {field,expedition,party}=state
  const task=field.task
  const escape=() => apply(fieldAction(latest.current,latest.current.field.task?'cancel':'escape'))
  const {finale}=state
  const fighting=!!expedition || finale.live
  const candidate=nearby?.type==='enemy' && fighting ? snapshot.foes.find(e=>e.id===nearby.id) : null
  const locked=snapshot.foes.find(e=>e.id===snapshot.target)
  const eventVisible=playing && !menu && !unloaded && state.player.alive && !state.paused && !!state.currentEvent
  const hint=(keys:string,label:string)=>touch?label:keys+' '+label
  const dark=snapshot.yard?.dark
  const exit=state.buildings.find(b=>b.kind==='exit')?.position
  const bearing=exit?Math.round(Math.atan2(exit.y-pos.y,exit.x-pos.x)*4/Math.PI):0
  return <main className={settings.highContrast ? 'high-contrast' : ''}>
    {!playing ? <div className="title-screen">
      <WinterCity />
      <section className="title-panel" hidden={!!menu}>
        <div className="eyebrow">LAST LIGHT　 /　 CHAPTER 01　·　{CONTENT_VERSION}</div>
        <h1>雪停之前</h1>
        <p>一座城，五个同伴，和一盏为你留着的灯。</p>
        <nav>
          <button className="primary" onClick={() => setMenu('new')}>开始新游戏</button>
          <button disabled={!continueGame().ok} onClick={() => load(continueGame())}>继续游玩</button>
          <button onClick={openLoad}>读档</button>
          <button onClick={() => setMenu('settings')}>设置</button>
        </nav>
      </section>
    </div> : <>
      <section onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{
        if(ready && !menu && e.pointerType==='mouse' && (e.button===0 || e.button===2)) attackWith(e.button===2?'ranged':'melee')
      }} className={`viewport ${settings.showWorldLabels ? '' : 'labels-hidden'} ${shock ? 'quake' : ''}`}>
        <StageBoundary onFail={()=>{setUnloaded(true);pause()}}>
          <Suspense fallback={null}>
            <Stage session={session} snapshot={snapshot} settings={settings} paused={state.paused||!!menu||!!state.currentEvent}
              strike={strikes.current} onReady={onReady}/>
          </Suspense>
        </StageBoundary>
        {!ready&&<div className="stage-loading">正在抵达 · {getLocation(state)}</div>}
      </section>
      {unloaded&&<div className="backdrop stage-message" role="alert"><section className="panel">
        <h2>场景未能加载</h2><p>已暂停。请检查网络或离线缓存，重新载入后选择继续游玩。</p>
        <button onClick={()=>location.reload()}>重新载入</button>
      </section></div>}
      {shock && <div className="flash" />}
      <aside className={`hud${state.phase==='summary'?' epilogue':''}${fighting?' field':''}${field.hurt?' struck':''}`} hidden={!ready || !!menu || state.paused || !!state.currentEvent}>
        <header>
          <section className="objective">
            <div className="eyebrow">{formatGameTime(state.clock)}　/　{getLocation(state)}</div>
            <strong>{controls(roomHint(state),touch)}{compass && <em> · {compass}</em>}</strong>
            <div className="readout"><output className="survey">东 {Math.round(pos.x)}　南 {Math.round(pos.y)}</output>　{weather(state)}　伤势 {state.player.injury}
              {silent?' · 音频不可用':!settings.volume?' · 静音':''}</div>
            <small>食物 {Math.round(inventory.food)}　水 {Math.round(inventory.water)}　药品 {inventory.medicine}　燃料 {Math.round(inventory.fuel)}　弹药 {inventory.ammunition}</small>
          </section>
          <nav>{state.flags.gateSealed && <button disabled={inCombat(state)} onClick={() => {keys.current.clear(); setMenu('ledger')}}>账本{state.settlement.population>state.settlement.capacity?' !':''}</button>}{state.mode === 'district' && !snapshot.yard && <button disabled={!!state.enemies.length || state.district.searchUntil !== null}
            onClick={() => { keys.current.clear(); setMenu('bag') }}>背包</button>}<button disabled={inCombat(state)} onClick={() => { pause(); setMenu('map') }}>地图</button><button onClick={pause}>暂停</button></nav>
        </header>
        <div className="feedback" aria-live="polite">{controls(state.eventLog[0]?.text??'',touch)}</div>
        {fighting && <section className="squad">
          {expedition ? <div className="route-line"><b>{['→','↘','↓','↙','←','↖','↑','↗'][(bearing+8)%8]} 撤离</b>
            <span>负重 {payload(expedition).toFixed(1)}/{capacity(expedition.vehicle)} · 噪音 {field.noise}/3 · 寒冷 {Math.round(state.player.cold)}</span></div> :
          <div className="route-line"><b>{finale.plan && planNames[finale.plan]}</b>
            <span>{dark?'已断电':snapshot.backupPower?'供电':'无电'} · {finale.gate>0?'外门 '+Math.ceil(finale.gate)+' 秒':'已破门'} · 余 {Math.ceil(finale.remaining)} 秒</span></div>}
          <div>主角 {Math.ceil(state.player.health)}　{party[0]?.name} {Math.ceil(party[0]?.health??0)}
            {field.down>0?'　倒地 '+Math.ceil(field.down)+' 秒':field.companionDown>0?'　救援 '+Math.ceil(field.companionDown)+' 秒':''}
            {(state.enemies.length>0||field.breach>0) && <strong>　敌 × {state.enemies.length}</strong>}</div>
          <div className="commands">{ORDERS.map((order,i)=><button key={order} aria-pressed={state.shelter.order===order}
            onClick={()=>apply(commandCompanion(latest.current,order))}>{hint(['Z','C','V'][i],['跟随','守点','撤退'][i])}</button>)}</div>
          <div className="commands">
            <button onClick={()=>apply(fieldAction(latest.current,'heal'))} disabled={!inventory.medicine||!!task}>{hint('1','包扎')}</button>
            {field.companionDown>0?<button onClick={()=>apply(fieldAction(latest.current,'revive'))}>{hint('3','扶起')}</button>:
              finale.live ? <button disabled>北 ↑ 内门</button> : <button disabled={!inventory.fuel||!state.enemies.some(e=>e.kind==='灰壳犬')} onClick={()=>apply(fieldAction(latest.current,'light'))}>{hint('2','强光')}</button>}
            <button className="exit" onClick={escape}>{task?hint('X','取消'):hint('R',finale.live?'退守':'撤离')}</button>
          </div>
          {field.breach>0 && <output>{expedition?.currentNode!=='region.logistics.warehouse'?'警戒追击':Math.hypot(pos.x-500,pos.y-220)<136?'卷门开启中':'回到卷门前'} · {Math.ceil(field.breach)} 秒</output>}
          {field.delay && <small>警戒封锁 · 下次绕路多用 2 小时</small>}
          {task && <output>{task.id==='station'?snapshot.yard?.target?.label:tasks[task.id]} · {task.left.toFixed(1)} 秒</output>}
          {!inventory.ammunition && <small>无弹药 · {hint('J','近战')}</small>}
        </section>}
        {storm && <div className="loss">{lossText(state)} <span>{snapshot.backupPower ? '应急供电' : '电网离线'}</span></div>}
        <div className="action">
          {candidate ? <button className="primary target-card" onClick={act} data-next={candidate.id}>
            {locked && <b>已锁定 {foeMark(locked.id)} {locked.name} · {locked.health}</b>}
            {locked?.id!==candidate.id && <span>{hint('E',locked?'切换至':'锁定')} {foeMark(candidate.id)} {candidate.name} · {candidate.health}</span>}
          </button> : nearby && <button className="primary" onClick={act}><b>{hint('E',nearby.label)}</b><small>{controls(nearby.detail,touch)}</small></button>}
          {door && <button className="door" onClick={() => apply(interact(latest.current,'enter'))}>{hint('F',door.label)}</button>}
          {extras.map(item => <button key={item.id} onClick={() => apply(interact(latest.current,item.id))}>{item.label} · {item.detail}</button>)}
        </div>
        <footer>
          <div className="vitals">生命 {Math.ceil(state.player.health)}　体力 {Math.round(state.player.stamina)}　威胁 {Math.round(state.settlement.threat)}%</div>
          {state.phase==='summary'?<span>WASD 移动　E 回访　L 账本　M 前院地图　Esc 暂停</span>:fighting?<span>停步射击　掩体可挡枪　R {finale.live?'退守':'撤离'}需 3 秒，受击中断</span>:<span>WASD 移动　Shift 冲刺　F 开门　I 背包　{state.flags.gateSealed && 'L 账本　'}M 地图　Esc 暂停</span>}
          <nav><button onClick={() => attackWith('melee')}>J 近战</button><button disabled={!!expedition&&!inventory.ammunition} onClick={() => attackWith('ranged')}>K 射击</button></nav>
        </footer>
        <TouchControls onDirection={direction} onInteract={act} onMelee={() => attackWith('melee')} onRanged={() => attackWith('ranged')} />
      </aside>
      {!menu && !unloaded && ( !state.player.alive ? <DefeatPanel district={state.mode === 'district'} onLoad={openLoad} onRetreat={() => apply(retreatAfterDefeat(latest.current))} /> :
        state.paused ? <div className="backdrop"><section role="dialog" className="panel">
          <div className="eyebrow">{formatGameTime(state.clock)}　/　{getLocation(state)}</div>
          <h2>{state.pausedBy === 'visibility' ? '中断已暂停' : '已暂停'}</h2>
          <button className="primary" onClick={resume}>继续游戏</button>
          {state.flags.completed && archiveError && <>
            <p role="alert">通关档待保存。{archiveError}</p>
            <button onClick={()=>keepEnding(latest.current,{confirmation:'已保留通关档案'})}>重试归档</button>
          </>}
          <button disabled={isUnsafe(state)} onClick={() => setMenu('save')}>{isUnsafe(state) ? state.enemies.length ? '战斗中仅保留中断快照' : '仅保留中断快照' : '保存游戏'}</button>
          <button onClick={openLoad}>读档</button>
          <button onClick={() => setMenu('settings')}>设置</button>
          <button onClick={toTitle}>返回标题</button>
        </section></div> :
        state.currentEvent && <EventPanel state={state} onChoose={choose} status={status} touch={touch}/>)}
    </>}
    {menu === 'settings' && <SettingsPanel settings={settings} onClose={close} onChange={next => {
      setSettings(next)
      if (!saveSettings(next)) setStatus('无法写入本地设置，刷新后会丢失。')
    }} />}
    {menu === 'new' && <div className="backdrop"><section role="dialog" className="panel">
      <h2>开始新的旅程？</h2>
      <p>从灾前第七天重新开始，更新自动档与中断进度。手动槽和通关记录保留。</p>
      {archiveError && <p role="alert">通关档待保存。{archiveError} 释放空间后再次确认可重试归档。</p>}
      <button className="primary" onClick={start}>确认新游戏</button><button onClick={close}>取消</button>
    </section></div>}
    {menu === 'ledger' && <ShelterPanel state={state} close={close}
      bed={()=>{apply(interact(latest.current,'camp')); close()}}
      command={order=>{apply(commandCompanion(latest.current,order)); close()}} />}
    {menu === 'bag' && <Bag state={state} onClose={close} command={(command,item) => {
      apply(manageCargo(latest.current,command,item))
    }} />}
    {menu === 'map' && <StreetMap state={state} onClose={close} />}
    {(menu === 'load' || menu === 'save') && <SlotMenu saving={menu === 'save'} onClose={close} onLoad={load}
      onSave={(slot, confirmed) => { if (write(latest.current, slot, confirmed)) close() }} />}
    {status && !eventVisible && <div className="status" role="status">{status}</div>}
  </main>
}

function SlotMenu({ saving, onClose, onLoad, onSave }: {
  saving: boolean; onClose: () => void; onLoad: (result: LoadResult) => void
  onSave: (slot: typeof MANUAL_SLOTS[number], confirmed: boolean) => void
}) {
  const [confirm, setConfirm] = useState<typeof MANUAL_SLOTS[number] | null>(null)
  const list: ReadSlot[] = saving ? [...MANUAL_SLOTS] : [...Object.keys(slots) as ReadSlot[],...pastEndings()]
  return <div className="backdrop"><section role="dialog" className="panel slots">
    <h2>{confirm ? `覆盖${slots[confirm]}？` : saving ? '保存游戏' : '读取存档'}</h2>
    {confirm ? <>
      <button className="primary" onClick={() => onSave(confirm, true)}>确认覆盖</button>
      <button onClick={() => setConfirm(null)}>取消</button>
    </> : <>
      {list.map(slot => {
        const result = readSlot(slot)
        if (slot.startsWith('archive') && !result.ok && result.code === 'missing') return null
        const manual = MANUAL_SLOTS.find(id => id === slot)
        return <button key={slot} disabled={!saving && !result.ok} onClick={() => {
          if (!saving) onLoad(readSlot(slot))
          else if (manual && !result.ok && result.code === 'missing') onSave(manual, false)
          else if (manual) setConfirm(manual)
        }}>
          <strong>{slots[slot] ?? (slot.startsWith('archiveOpen.')?'往期通关 · 开放':slot.startsWith('archiveClosed.')?'往期通关 · 封闭':'往期通关 · 观望')}</strong>
          {result.ok ? <>
            <small>{formatGameTime(result.state.clock)} · {getLocation(result.state)} · {team(result.state)}</small>
            <small>{controls(roomHint(result.state),touchLayout.matches)}</small>
            <small>{new Date(result.savedAt).toLocaleString('zh-CN')} {result.migrated && ' · 可迁移旧档'}</small>
          </> : <small>{result.message}</small>}
        </button>
      })}
      <button onClick={onClose}>返回</button>
    </>}
  </section></div>
}

function Bag({ state:s, command, onClose }: {
  state:GameState; command:(action:CargoCommand,item:Cargo)=>void; onClose:()=>void
}) {
  const home = isAtHome(s) && s.phase !== 'disaster'
  return <div className="backdrop"><section role="dialog" className="panel bag">
    <h2>随身背包</h2>
    <p>{home ? '每次装入一份，入库会转移该项全部物资。' : '回地堡可转移物资。'}食物和水恢复体力，药品治疗伤势。</p>
    <small>体力 {Math.round(s.player.stamina)}　生命 {Math.round(s.player.health)}　伤势 {s.player.injury}</small>
    {CARGO.map(item => {
      const n = s.district.bag[item]
      const need = item === 'medicine' ? s.player.injury > 0 || s.player.health < s.player.maxHealth : s.player.stamina < 100 || (item==='food'?s.shelter.needs.hunger:s.shelter.needs.thirst)>0
      return <div className="cargo" key={item}>
        <span>{cargoNames[item]} × {n}<small>库存 {Math.floor(s.resources[item])}</small></span>
        <button disabled={!home || s.resources[item]<1} onClick={() => command('pack',item)}>装入</button>
        <button disabled={!home || !n} onClick={() => command('store',item)}>入库</button>
        <button disabled={!n || item==='materials' || !need} onClick={() => command('use',item)}>使用</button>
      </div>
    })}
    <button onClick={onClose}>合上背包</button>
  </section></div>
}

function StreetMap({ state, onClose }: { state: GameState; onClose: () => void }) {
  const {room, roads, searched, taken} = state.district
  if(state.phase==='summary') return <div className="backdrop"><section role="dialog" className="panel map">
    <h2>门前回访</h2>
    <p>北门 · 东 835 南 725　查看第一章记录</p>
    {CREW.map(id=><p key={id}>{state.finale.reviews.includes(id)?'✓ ':''}{crewName(state,id)}　东 {posts[id].x} 南 {posts[id].y}</p>)}
    <button onClick={onClose}>返回暂停菜单</button>
  </section></div>
  const known = knownBuildings(state)
  const goal = districtGoal(state)
  const ready = preparationStatus(state)
  const city = state.mode === 'district'
  const route = room === 'bridge' || room === 'passage'
  return <div className="backdrop"><section role="dialog" className="panel map">
    <h2>调查地图　↑ 北</h2>
    <svg viewBox={room ? '0 0 400 350' : '0 0 1672 1200'}>
      {room ? <>
        {(route ? bridgeBoxes : roomBoxes).map(b => <rect key={b.id} {...b} fill="#425e66"/>)}
        <text x="200" y="332" fontSize="15" textAnchor="middle" fill="#f7d490">{route ? room === 'bridge' ? '← 住宅　　　　物业 →' : '← 车库　　　　地堡 →' : '南门'}</text>
      </> : <>
        {city && districtMap.roads.filter(r => roads.includes(r.id)).map(r =>
          <polyline key={r.id} fill="none" stroke="#32505b" strokeWidth={r.width} points={r.points.map(p=>[p.x,p.y].join(',')).join(' ')} />)}
        {city && state.district.loss && <rect {...snowBlock} fill="#e2977f" />}
        {city && canDepart(state) && ['relay','lab'].map((r,i)=>{
          const p=i?gateways.lab:gateways.relay
          return <text key={r} x={p.x} y={p.y} fill="#94ffd7" fontSize="42">{i?'西侧隔离带':'北侧高架'}</text>
        })}
        {state.mode!=='district' && fieldCover(state.mode,state.worldSeed,state.field.broken).map(b=><rect key={b.id} {...b} fill="#527a80"/>)}
        {known.map(b => {
          const site = isSite(b.kind) ? b.kind : null
          return <g key={b.id} transform={`translate(${b.position.x} ${b.position.y})`}>
            <rect x="-17" y="-17" width="34" height="34" fill={state.explored.includes(b.id) ? '#82d0c1' : '#587378'}/>
            <text y="-32" textAnchor="middle" fontSize="42" fill="#e1eeeb">{b.name}</text>
            <text x="31" y="16" fontSize="42" fill="#93dfc1">{site && taken.includes(site) ? ' ✓' : site && searched.includes(site) ? ' ◇' : ''}</text>
          </g>
        })}
      </>}
      {goal && <circle cx={goal.x} cy={goal.y} r={room?17:44} fill="none" stroke="#ffc66a" strokeWidth={room?2:7}/>}
      <circle cx={state.player.position.x} cy={state.player.position.y} r={room?7:18} fill="#ffca76" stroke="#fff" strokeWidth="3"/>
    </svg>
    <p>● 当前位置　○ 目标　{controls(roomHint(state),touchLayout.matches)}</p>
    {city && <>
      <small>路牌与已知地点　◇ 已搜索　✓ 已拾取　{state.district.loss && '红色为雪障'}</small>
      <small>已备妥　{[ready.power && '供电',ready.water && '净水',ready.route && '通道',ready.broadcast && '广播',ready.aid && '急救',ready.stores && '仓储'].filter(Boolean).join(' · ') || '暂无'}</small>
      {state.district.loss && <small>{lossText(state)}</small>}
    </>}
    <small>{state.eventLog.find(entry => entry.text.includes('日报'))?.text}</small>
    <button onClick={onClose}>返回暂停菜单</button>
  </section></div>
}

function WinterCity() {
  return <svg className="city" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#102631"/><stop offset=".65" stopColor="#769496"/><stop offset="1" stopColor="#344d56"/></linearGradient>
      <radialGradient id="light"><stop stopColor="#ffd791" stopOpacity=".75"/><stop offset="1" stopColor="#ffbe66" stopOpacity="0"/></radialGradient>
      <pattern id="windows" width="24" height="29" patternUnits="userSpaceOnUse"><rect width="12" height="17" fill="#0c2530" opacity=".3"/></pattern>
    </defs>
    <rect width="1440" height="900" fill="url(#sky)"/>
    <circle cx="1022" cy="237" r="81" fill="#d2dfd7" opacity=".82"/>
    {[0, 1, 2].map(layer => <g key={layer} opacity={0.24 + layer * 0.31}>
      {Array.from({length: 17}, (_, i) => {
        const h = 90 + (i * 127 + layer * 51) % 335
        return <g key={i} transform={`translate(${i * 100 - layer * 33} ${537 + layer * 108 - h})`}>
          <path d={`M0 ${h}V0H12V-9H51V0H86V${h}Z`} fill={['#5b797f','#34515d','#132e38'][layer]}/>
          <rect width="86" height={h} fill="url(#windows)"/>
          {i % 3 === 1 && <rect x="24" y="29" width="12" height="17" fill="#f2be76"/>}
        </g>
      })}
    </g>)}
    <path d="M0 592L720 713 1440 644V900H0" fill="#718b91"/>
    <path d="M0 590L720 726 1440 655V900H0" fill="#122b35"/>
    <path d="M1200 0Q1190 260 1139 419M1139 419Q1300 450 1440 286M1139 424Q970 498 773 257" stroke="#1a343b" strokeWidth="3" fill="none"/>
    <path d="M1139 741V399H1072L1044 426" stroke="#0e2530" strokeWidth="12" fill="none"/>
    <path d="M1002 442L1033 421H1061L1081 442Z" fill="#0e2530"/>
    <circle cx="1040" cy="452" r="147" fill="url(#light)"/>
    <ellipse cx="1040" cy="443" rx="28" ry="7" fill="#ffe7af"/>
    <ellipse cx="1040" cy="776" rx="246" ry="26" fill="url(#light)" opacity=".55"/>
    {Array.from({length: 260}, (_, i) => <circle key={i} cx={i * 1019 % 1440} cy={i * i * 29 % 887} r={1 + (i % 4) * .52} opacity={.18 + i % 7 * .07} fill="#f0f8fa"/>)}
  </svg>
}
