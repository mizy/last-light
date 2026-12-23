import { Canvas } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import { attack, createWorldSnapshot, formatGameTime, interact, movePlayer, stepSimulation, resumeFromPause, isAtHome, getLocation, chooseEvent, resetGame, setPausedBy, retreatAfterDefeat, type ChoiceId, type GameState, type Vec2 } from '../domain'
import { continueGame, readSlot, MANUAL_SLOTS, saveGame, type LoadResult, type ReadSlot, type SaveSlot } from '../storage'
import { loadSettings, saveSettings, type GameSettings } from '../settings'
import './GameScene.css'
import { DistrictWorld, LogisticsWorld, FollowCamera } from './World'

import { SettingsPanel, EventPanel, DefeatPanel } from './Menus'

type MoveKey = 'arrowup' | 'arrowdown' | 'arrowleft' | 'arrowright' | 'shift'
function DirectionButton({ label, ariaLabel, keyName, onDirection }: { label: string; ariaLabel: string; keyName: MoveKey; onDirection: (key: MoveKey, active: boolean) => void }) { return <button type="button" aria-label={ariaLabel} style={{ touchAction: 'none' }} onPointerDown={event => { event.currentTarget.setPointerCapture?.(event.pointerId); onDirection(keyName, true) }} onPointerUp={() => onDirection(keyName, false)} onPointerCancel={() => onDirection(keyName, false)} onLostPointerCapture={() => onDirection(keyName, false)}>{label}</button> }
function TouchControls({ onDirection, onInteract, onMelee, onRanged }: { onDirection: (key: MoveKey, active: boolean) => void; onInteract: () => void; onMelee: () => void; onRanged: () => void }) { return <div className="touch-controls"><div className="touch-pad"><DirectionButton label="▲" ariaLabel="向上移动" keyName="arrowup" onDirection={onDirection} /><div><DirectionButton label="◀" ariaLabel="向左移动" keyName="arrowleft" onDirection={onDirection} /><DirectionButton label="▶" ariaLabel="向右移动" keyName="arrowright" onDirection={onDirection} /></div><DirectionButton label="▼" ariaLabel="向下移动" keyName="arrowdown" onDirection={onDirection} /></div><div className="touch-actions"><DirectionButton label="冲" ariaLabel="冲刺" keyName="shift" onDirection={onDirection} /><button className="touch-interact" aria-label="互动" onClick={onInteract}>E</button><button aria-label="近战攻击" onClick={onMelee}>J</button><button aria-label="远程攻击" onClick={onRanged}>K</button></div></div> }

type Menu = 'load' | 'save' | 'settings' | 'new' | 'map' | null
const slots: Record<ReadSlot, string> = {
  slot1: '手动槽 1', slot2: '手动槽 2', slot3: '手动槽 3', primary: '自动安全点',
  backup: '上一备份', interrupt: '中断快照', archiveOpen: '通关 · 开放', archiveClosed: '通关 · 封闭', archiveSignal: '通关 · 观望',
}
const team = (s: GameState) => ['主角', ...(s.mode === 'logistics' ? s.party : s.characters)
  .filter(c => c.joined && c.alive).map(c => c.name)].join('、')
const archiveSlot = (s: GameState) => s.flags.settlementEntryOpen ? 'archiveOpen' : s.flags.settlementEntryClosed ? 'archiveClosed' : 'archiveSignal'

export function GameScene() {
  const [state, render] = useState(resetGame)
  const [playing, setPlaying] = useState(false)
  const [menu, setMenu] = useState<Menu>(null)
  const [status, setStatus] = useState('')
  const [settings, setSettings] = useState(loadSettings)
  const latest = useRef(state)
  const keys = useRef(new Set<string>())
  const active = useRef(false)
  const publish = (next: GameState) => {
    latest.current = next
    if (next.paused || next.currentEvent) keys.current.clear()
    render(next)
  }
  const write = (next: GameState, slot: SaveSlot, overwrite = false) => {
    const result = saveGame(next, Date.now(), slot, overwrite)
    setStatus(result.ok ? `${slots[slot]}已保存` : result.message)
    return result.ok
  }
  const start = () => {
    const fresh = { ...resetGame(), worldSeed: crypto.getRandomValues(new Uint32Array(4)).join('-') }
    active.current = true
    publish(fresh)
    setMenu(null)
    setPlaying(true)
    write(fresh, 'primary', true)
  }
  const load = (result: LoadResult) => {
    if (!result.ok) { setStatus(result.message); return }
    keys.current.clear()
    active.current = true
    publish(result.state)
    setPlaying(true)
    setMenu(null)
    setStatus(result.message)
  }
  const toTitle = () => {
    const current = latest.current
    if (!write(current, 'interrupt') && !window.confirm('中断快照写入失败。仍要离开并放弃未保存的进度吗？')) return
    active.current = false
    setMenu(null)
    setPlaying(false)
  }
  const apply = (next: GameState) => {
    const before = latest.current
    if (next === before) return
    publish(next)
    const transfer = before.mode !== next.mode
    const chosen = !!before.currentEvent && before.currentEvent !== next.currentEvent
    const danger = !next.player.alive || next.enemies.length > 0
    const safe = transfer || chosen || before.phase !== next.phase || before.lastReportAt !== next.lastReportAt ||
      (!isAtHome(before) && isAtHome(next)) || before.flags !== next.flags || before.buildings !== next.buildings
    if (danger) {
      if (!before.enemies.length || !next.player.alive || next.eventLog !== before.eventLog) write(next, 'interrupt')
    } else if (safe || before.enemies.length > 0) {
      if (transfer) write(next, 'interrupt')
      const saved = write(next, 'primary')
      if (next.flags.completed && !before.flags.completed) {
        const archived = saveGame(next, Date.now(), archiveSlot(next))
        if (!archived.ok) setStatus(archived.message)
        else if (saved) setStatus('已保留通关档案与安全点')
      }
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
      if (event.key === 'Escape') {
        if (menu) setMenu(null)
        else if (playing && s.player.alive) s.paused ? resume() : pause()
        return
      }
      if (!playing || menu || s.paused || s.currentEvent) return
      const key = event.key.toLowerCase()
      if (key.startsWith('arrow')) event.preventDefault()
      keys.current.add(key)
      if (key === 'e') apply(interact(s))
      if (key === 'j' || key === 'k') apply(attack(s, key === 'j' ? 'melee' : 'ranged'))
      if (key === 'm') { pause(); setMenu('map') }
    }
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [playing, menu])

  useEffect(() => {
    if (!playing || menu || state.paused || state.currentEvent) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const elapsed = now - last
      if (elapsed >= 32 && !document.hidden && active.current) {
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
  }, [playing, menu, state.paused, state.currentEvent])

  const snapshot = useMemo(() => createWorldSnapshot(state), [state])
  const nearby = snapshot.interactions[0]
  const attackWith = (mode: 'melee' | 'ranged') => apply(attack(latest.current, mode))
  const act = () => apply(interact(latest.current, nearby?.id))
  const inventory = state.expedition?.carried ?? state.resources
  const close = () => setMenu(null)
  return <main className={settings.highContrast ? 'high-contrast' : ''}>
    {!playing ? <div className="title-screen">
      <WinterCity />
      <section className="title-panel" hidden={!!menu}>
        <div className="eyebrow">LAST LIGHT　 /　 CHAPTER 01</div>
        <h1>雪停之前</h1>
        <p>一座城，五个同伴，和一盏为你留着的灯。</p>
        <nav>
          <button className="primary" onClick={() => setMenu('new')}>开始新游戏</button>
          <button disabled={!continueGame().ok} onClick={() => load(continueGame())}>继续游玩</button>
          <button onClick={() => setMenu('load')}>读档</button>
          <button onClick={() => setMenu('settings')}>设置</button>
        </nav>
      </section>
    </div> : <>
      <section className={`viewport ${settings.showWorldLabels ? '' : 'labels-hidden'}`}>
        <Canvas shadows dpr={[1, 1.25]} camera={{ position: [0, 11, 9], fov: 42 }}
          frameloop={state.paused ? 'demand' : 'always'}
          fallback={<div>3D 场景暂时无法加载，请刷新页面重试。</div>}>
          <color attach="background" args={['#18303a']} />
          <fog attach="fog" args={['#233f49', 16, 35]} />
          <ambientLight intensity={0.55} color="#c0dae5" />
          <directionalLight castShadow position={[-6, 12, 5]} intensity={1.8} color="#ffe6c0"
            shadow-mapSize={[1024, 1024]} shadow-camera-left={-17} shadow-camera-right={17}
            shadow-camera-top={15} shadow-camera-bottom={-15} shadow-normalBias={0.025} />
          <hemisphereLight intensity={0.8} color="#d1e8e6" groundColor="#203b43" />
          {snapshot.mode === 'district' ? <DistrictWorld snapshot={snapshot} /> : <LogisticsWorld snapshot={snapshot} />}
          <FollowCamera target={snapshot.player.point} />
          {!settings.reducedMotion && <Sparkles count={140} scale={[36, 8, 26]} size={2} speed={0.2} color="#d7e8dd" />}
        </Canvas>
      </section>
      <aside className="hud" hidden={!!menu || state.paused || !!state.currentEvent}>
        <header>
          <section className="objective">
            <div className="eyebrow">{formatGameTime(state.clock)}　/　{getLocation(state)}</div>
            <strong>{state.objective}</strong>
            <small>食物 {Math.round(inventory.food)}　水 {Math.round(inventory.water)}　药品 {inventory.medicine}　燃料 {Math.round(inventory.fuel)}　弹药 {inventory.ammunition}</small>
          </section>
          <nav><button onClick={() => { pause(); setMenu('map') }}>地图</button><button onClick={pause}>暂停</button></nav>
        </header>
        <div className="feedback" aria-live="polite">{state.eventLog[0]?.text}</div>
        <div className="action">
          {nearby && <button className="primary" onClick={act}><b>E　{nearby.label}</b><small>{nearby.detail}</small></button>}
        </div>
        <footer>
          <div className="vitals">生命 {Math.ceil(state.player.health)}　体力 {Math.round(state.player.stamina)}　威胁 {Math.round(state.settlement.threat)}%</div>
          <span>WASD 移动　Shift 冲刺　M 地图　Esc 暂停</span>
          <nav><button onClick={() => attackWith('melee')}>J 近战</button><button onClick={() => attackWith('ranged')}>K 射击</button></nav>
        </footer>
        <TouchControls onDirection={direction} onInteract={act} onMelee={() => attackWith('melee')} onRanged={() => attackWith('ranged')} />
      </aside>
      {!menu && ( !state.player.alive ? <DefeatPanel onLoad={() => setMenu('load')} onRetreat={() => apply(retreatAfterDefeat(latest.current))} /> :
        state.paused ? <div className="backdrop"><section role="dialog" className="panel">
          <div className="eyebrow">{formatGameTime(state.clock)}　/　{getLocation(state)}</div>
          <h2>{state.pausedBy === 'visibility' ? '中断已暂停' : '已暂停'}</h2>
          <button className="primary" onClick={resume}>继续游戏</button>
          <button disabled={!!state.enemies.length} onClick={() => setMenu('save')}>{state.enemies.length ? '战斗中仅保留中断快照' : '保存游戏'}</button>
          <button onClick={() => setMenu('load')}>读档</button>
          <button onClick={() => setMenu('settings')}>设置</button>
          <button onClick={toTitle}>返回标题</button>
        </section></div> :
        state.currentEvent && <EventPanel state={state} onChoose={choose} />)}
    </>}
    {menu === 'settings' && <SettingsPanel settings={settings} onClose={close} onChange={next => {
      setSettings(next)
      if (!saveSettings(next)) setStatus('无法写入本地设置，刷新后会丢失。')
    }} />}
    {menu === 'new' && <div className="backdrop"><section role="dialog" className="panel">
      <h2>开始新的旅程？</h2>
      <p>从灾前第七天重新开始，更新自动档与中断进度。手动槽和通关记录保留。</p>
      <button className="primary" onClick={start}>确认新游戏</button><button onClick={close}>取消</button>
    </section></div>}
    {menu === 'map' && <StreetMap state={state} onClose={close} />}
    {(menu === 'load' || menu === 'save') && <SlotMenu saving={menu === 'save'} onClose={close} onLoad={load}
      onSave={(slot, confirmed) => { if (write(latest.current, slot, confirmed)) close() }} />}
    {status && <div className="status" role="status">{status}</div>}
  </main>
}

function SlotMenu({ saving, onClose, onLoad, onSave }: {
  saving: boolean; onClose: () => void; onLoad: (result: LoadResult) => void
  onSave: (slot: typeof MANUAL_SLOTS[number], confirmed: boolean) => void
}) {
  const [confirm, setConfirm] = useState<typeof MANUAL_SLOTS[number] | null>(null)
  const list: ReadSlot[] = saving ? [...MANUAL_SLOTS] : Object.keys(slots) as ReadSlot[]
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
          <strong>{slots[slot]}</strong>
          {result.ok ? <>
            <small>{formatGameTime(result.state.clock)} · {getLocation(result.state)} · {team(result.state)}</small>
            <small>{result.state.objective}</small>
            <small>{new Date(result.savedAt).toLocaleString('zh-CN')} {result.migrated && ' · 可迁移旧档'}</small>
          </> : <small>{result.message}</small>}
        </button>
      })}
      <button onClick={onClose}>返回</button>
    </>}
  </section></div>
}

function StreetMap({ state, onClose }: { state: GameState; onClose: () => void }) {
  const known = state.buildings.filter(b => state.explored.includes(b.id) || state.expedition?.currentNode === b.id ||
    (b.kind === 'garage' && state.flags['prepared-7']) || (b.kind === 'pharmacy' && state.buildings.some(g => g.kind === 'garage' && g.repaired)))
  const points: Vec2[] = [...known.map(b => b.position), state.player.position]
  const left = Math.min(...points.map(p => p.x)) - 100
  const top = Math.min(...points.map(p => p.y)) - 60
  const width = Math.max(...points.map(p => p.x)) + 100 - left
  const height = Math.max(...points.map(p => p.y)) + 60 - top
  return <div className="backdrop"><section role="dialog" className="panel map">
    <h2>调查地图　↑ 北</h2>
    <svg viewBox={`${left} ${top} ${width} ${height}`}>
      {known.map(b => <g key={b.id} transform={`translate(${b.position.x} ${b.position.y})`}>
        <rect x="-9" y="-9" width="18" height="18" fill="#80b5b9"/>
        <text y="-18" textAnchor="middle" fontSize={Math.max(13, width / 34)} fill="#e1eeeb">{b.name}{b.looted || b.kind === 'garage' && b.repaired ? ' ✓' : ''}</text>
      </g>)}
      <circle cx={state.player.position.x} cy={state.player.position.y} r="8" fill="#ffca76" stroke="#fff"/>
    </svg>
    <p>● 当前位置　{state.objective}</p>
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
