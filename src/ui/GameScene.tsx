import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, Sparkles } from '@react-three/drei'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { attack, createWorldSnapshot, formatGameTime, projectDistrictPoint, projectMapPoint, districtMap, logisticsMap, interact, movePlayer, stepSimulation, togglePause, chooseEvent, resetGame, setPausedBy, retreatAfterDefeat, type ChoiceId, type GameState, type Vec2, type WorldSnapshot } from '../domain'
import { hasSave as hasPersistedSave, loadGame, saveGame as persistGame } from '../storage'
import { loadSettings, saveSettings, type GameSettings } from '../settings'
import './GameScene.css'
import { CharacterModel, type CharacterAssetId } from '../assets'

const colorByKind: Record<string, string> = { bunker: '#c8905e', cafe: '#b87363', gas: '#d8b66a', factory: '#718c91', hospital: '#c6d5c8', checkpoint: '#8d9a83', supermarket: '#a9b88f', entrance: '#9c8b72', logistics: '#b18d68', warehouse: '#8c7567', workshop: '#6d8c8a', raider_camp: '#865d62', parking: '#7e8a83', exit: '#b7a26d' }
const formatResource = (value: number) => Math.round(value).toString()
const formatPressure = (state: GameState) => state.phase === 'preparation'
  ? `灾难倒计时 · 还剩 ${Math.max(0, -state.prepDay)} 天`
  : state.phase === 'disaster'
    ? '灾难已发生 · 先回到地堡'
    : `地堡威胁 · ${Math.round(state.settlement.threat)}%`
type MoveKey = 'arrowup' | 'arrowdown' | 'arrowleft' | 'arrowright'

export function GameScene({ initialMode = 'district' }: { initialMode?: 'district' } = {}) {
  const [state, setState] = useState<GameState>(() => ({ ...resetGame(), mode: initialMode }))
  const [screen, setScreen] = useState<'title' | 'game'>('title')
  const [saveStatus, setSaveStatus] = useState('')
  const [hasSave, setHasSave] = useState(() => typeof window !== 'undefined' && hasPersistedSave())
  const [keys, setKeys] = useState<Set<string>>(new Set())
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings())
  const [showSettings, setShowSettings] = useState(false)
  const latestState = useRef(state)
  const lastSafePoint = useRef<string>('')
  latestState.current = state

  const startNewGame = () => { setState({ ...resetGame(), mode: initialMode }); setScreen('game'); setSaveStatus('') }
  const continueGame = () => {
    const result = loadGame()
    if (!result.ok) { setHasSave(hasPersistedSave()); setSaveStatus(result.message); return }
    setState(result.state); setHasSave(true); setScreen('game'); setSaveStatus(result.source === 'backup' ? '主存档损坏，已从备份恢复' : result.migrated ? '已迁移旧版本存档' : '已读取存档')
  }
  const saveCurrentGame = () => { const result = persistGame(state); if (result.ok) { setHasSave(true); setSaveStatus('已保存'); window.setTimeout(() => setSaveStatus(''), 1800) } else setSaveStatus(result.message) }
  const exitToTitle = () => { const result = persistGame(state); if (result.ok) { setHasSave(true); setScreen('title'); setSaveStatus('') } else setSaveStatus(result.message) }
  const updateSettings = (next: GameSettings) => { setSettings(next); if (!saveSettings(next)) setSaveStatus('设置已生效，但无法写入本地存储，刷新后会丢失。') }
  const setDirectionHeld = (key: MoveKey, active: boolean) => setKeys(current => {
    if (current.has(key) === active) return current
    const next = new Set(current)
    if (active) next.add(key)
    else next.delete(key)
    return next
  })
  const handleEventChoice = (choiceId: ChoiceId) => {
    if (choiceId === 'summary.exit') {
      const next = chooseEvent(latestState.current, choiceId)
      const result = persistGame(next)
      setState(next)
      if (result.ok) { setHasSave(true); setScreen('title'); setSaveStatus('') }
      else setSaveStatus(result.message)
      return
    }
    setState(current => chooseEvent(current, choiceId))
  }
  const handleRetreat = () => { setState(current => retreatAfterDefeat(current)); setSaveStatus('已撤回地堡，本次远征携带物资已丢失。') }

  useEffect(() => {
    if (screen !== 'game') return
    const timer = window.setInterval(() => {
      const result = persistGame(latestState.current)
      if (result.ok) setHasSave(true)
      else setSaveStatus(result.message)
    }, 30000)
    return () => window.clearInterval(timer)
  }, [screen])

  useEffect(() => {
    if (screen !== 'game') return
    const safePoint = `${state.phase}:${state.mode}:${state.currentEvent?.id ?? 'none'}`
    if (safePoint !== lastSafePoint.current) {
      lastSafePoint.current = safePoint
      const result = persistGame(state)
      if (result.ok) setHasSave(true)
      else setSaveStatus(result.message)
    }
  }, [screen, state.phase, state.mode, state.currentEvent])

  useEffect(() => {
    if (screen !== 'game') return
    const persistBeforeUnload = () => {
      const result = persistGame(latestState.current)
      if (!result.ok) setSaveStatus(result.message)
    }
    window.addEventListener('pagehide', persistBeforeUnload)
    return () => window.removeEventListener('pagehide', persistBeforeUnload)
  }, [screen])

  useEffect(() => {
    if (screen !== 'game') return
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const next = setPausedBy(latestState.current, 'visibility')
        latestState.current = next
        setState(next)
        const result = persistGame(next)
        if (result.ok) setHasSave(true)
        else setSaveStatus(result.message)
      } else if (latestState.current.pausedBy === 'visibility') {
        setSaveStatus('页面已恢复，按 Esc 继续。暂停期间不会推进时间。')
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [screen])

  useEffect(() => {
    if (screen !== 'game') return
    const down = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault()
      if (event.key.toLowerCase() === 'e') setState(current => interact(current))
      if (event.key.toLowerCase() === 'j') setState(current => attack(current, 'melee'))
      if (event.key.toLowerCase() === 'k') setState(current => attack(current, 'ranged'))
      if (event.key === 'Escape') setState(current => togglePause(current))
      setKeys(current => new Set(current).add(event.key.toLowerCase()))
    }
    const up = (event: KeyboardEvent) => setKeys(current => { const next = new Set(current); next.delete(event.key.toLowerCase()); return next })
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [screen])

  useEffect(() => {
    if (screen !== 'game') return
    let frame = 0
    let last = performance.now()
    let accumulated = 0
    const tick = (now: number) => {
      const delta = Math.min(80, now - last)
      last = now
      accumulated += delta
      if (accumulated >= 80) {
        const stepDelta = accumulated
        accumulated = 0
        const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
        const y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0)
        setState(current => {
          const moved = x || y ? movePlayer(current, { x, y }, stepDelta, keys.has('shift')) : current
          return stepSimulation(moved, stepDelta)
        })
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [keys, screen])

  const snapshot = useMemo(() => createWorldSnapshot(state), [state])

  if (screen === 'title') return <TitleScreen hasSave={hasSave} status={saveStatus} onNew={startNewGame} onContinue={continueGame} settings={settings} onSettings={updateSettings} />

  const nearby = snapshot.interactions[0]
  return <main className={`three-game-shell ${settings.highContrast ? 'high-contrast' : ''}`}>
    <section className={`three-viewport ${settings.showWorldLabels ? '' : 'labels-hidden'}`}>
      <Canvas
        shadows
        dpr={[1, 1.25]}
        camera={{ position: [0, 15, 14], fov: 42 }}
        fallback={<div className="three-webgl-fallback">3D 场景暂时无法加载，请刷新页面重试。</div>}
      >
        <color attach="background" args={['#0b171d']} />
        <fog attach="fog" args={['#0b171d', 22, 44]} />
        <ambientLight intensity={0.75} color="#d5e1d2" />
        <directionalLight castShadow position={[-8, 16, 4]} intensity={2.2} color="#f7d7a0" shadow-mapSize={[1024, 1024]} />
        <hemisphereLight intensity={0.7} color="#d1e8df" groundColor="#203b43" />
        {snapshot.mode === 'district' ? <DistrictWorld snapshot={snapshot} /> : <LogisticsWorld snapshot={snapshot} />}
        <FollowCamera target={snapshot.player.point} />
        <Sparkles count={settings.reducedMotion ? 0 : 36} scale={[36, 8, 26]} size={1.6} speed={0.2} color="#d7e8dd" />
      </Canvas>
      <div className="three-vignette" />
      <div className="three-crosshair" />
      <div className="three-controls-hint">WASD 移动 · Shift 冲刺 · E 交互 · Esc 暂停</div>
      <TouchControls onDirection={setDirectionHeld} onInteract={() => setState(current => interact(current))} onMelee={() => setState(current => attack(current, 'melee'))} onRanged={() => setState(current => attack(current, 'ranged'))} />
      {state.paused && state.player.alive && <div className="three-pause">已暂停 · {state.pausedBy === 'visibility' ? '页面恢复后按 Esc 继续' : '按 Esc 继续'}</div>}
      {state.currentEvent && <EventPanel state={state} onChoose={handleEventChoice} />}
      {!state.player.alive && <DefeatPanel onLoad={continueGame} onRetreat={handleRetreat} />}
    </section>
    <aside className="three-hud">
      <header><div className="three-brand"><span>✦</span> LAST LIGHT</div><div className="hud-actions"><span className="three-build">{state.phase}</span><button onClick={saveCurrentGame}>存档</button><button onClick={() => setShowSettings(true)}>设置</button><button onClick={exitToTitle}>标题</button></div></header>
      <section className="objective-card"><span className="hud-kicker">当前目标</span><strong>{state.objective}</strong><small>{formatGameTime(state.clock)}</small></section>
      <section className="meter-card"><Meter label="生命" value={state.player.health} color="#d87a6b" /><Meter label="体力" value={state.player.stamina} color="#e1ba73" /><Meter label="地堡威胁" value={state.settlement.threat} color="#c87866" /></section>
      <section className="pressure-card"><span className="hud-kicker">生存压力</span><strong>{formatPressure(state)}</strong><small>资源短缺、伤势和选择会改变下一步路线。</small></section>
      <section className="supplies-card"><span className="hud-kicker">补给</span><div><b>食物 {formatResource(state.resources.food)}</b><b>净水 {formatResource(state.resources.water)}</b><b>燃料 {formatResource(state.resources.fuel)}</b><b>药品 {formatResource(state.resources.medicine)}</b></div></section>
      <section className="nearby-card"><span className="hud-kicker">空间反馈</span>{nearby ? <><strong>{nearby.label}</strong><small>{nearby.detail}</small><button onClick={() => setState(current => interact(current, nearby.id))}>E · 互动</button></> : <><strong>城区安静</strong><small>靠近高亮建筑或居民，寻找下一步线索。</small></>}</section>
      <section className={`interaction-feedback ${state.eventLog[0]?.kind ?? 'info'}`} aria-live="polite">
        <span className="hud-kicker">最新反馈</span>
        <p>{state.eventLog[0]?.text ?? '等待下一条行动反馈。'}</p>
      </section>
      <section className="combat-card"><span className="hud-kicker">行动</span><div className="combat-actions"><button onClick={() => setState(current => attack(current, 'melee'))}>J · 近战</button><button onClick={() => setState(current => attack(current, 'ranged'))}>K · 射击</button></div></section>
      <div className="hud-status"><i />基础纵切片 · 程序化低模场景</div>
      {saveStatus && <div className="save-status" role="status">{saveStatus}</div>}
    </aside>
    {showSettings && <SettingsPanel settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />}
  </main>
}

function TitleScreen({ hasSave, status, onNew, onContinue, settings, onSettings }: { hasSave: boolean; status: string; onNew: () => void; onContinue: () => void; settings: GameSettings; onSettings: (settings: GameSettings) => void }) {
  return <main className={`title-screen ${settings.highContrast ? 'high-contrast' : ''}`}><div className="title-panel"><span className="title-mark">✦</span><p className="title-eyebrow">A WEB 3D SURVIVAL STORY</p><h1>LAST LIGHT</h1><p className="title-copy">雪停之前，确认这片城区还有谁活着。</p><div className="title-actions">{hasSave && <button className="primary" onClick={onContinue}>继续游玩</button>}<button onClick={onNew}>开始新游戏</button><button onClick={() => onSettings({ ...settings, reducedMotion: !settings.reducedMotion })}>减少动效：{settings.reducedMotion ? '开' : '关'}</button></div>{status && <div className="save-status" role="status">{status}</div>}{hasSave && <small>已有存档会在保存时自动更新</small>}<div className="title-note">WASD 移动 · E 互动 · J 近战 · K 射击 · Esc 暂停</div></div></main>
}

function SettingsPanel({ settings, onChange, onClose }: { settings: GameSettings; onChange: (settings: GameSettings) => void; onClose: () => void }) {
  return <div className="settings-backdrop"><section className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title"><h2 id="settings-title">设置</h2><label><input type="checkbox" checked={settings.reducedMotion} onChange={event => onChange({ ...settings, reducedMotion: event.target.checked })} /> 减少动效</label><label><input type="checkbox" checked={settings.highContrast} onChange={event => onChange({ ...settings, highContrast: event.target.checked })} /> 高对比度界面</label><label><input type="checkbox" checked={settings.showWorldLabels} onChange={event => onChange({ ...settings, showWorldLabels: event.target.checked })} /> 显示场景标签</label><button className="settings-close" onClick={onClose}>关闭</button></section></div>
}

function EventPanel({ state, onChoose }: { state: GameState; onChoose: (choiceId: ChoiceId) => void }) {
  const event = state.currentEvent
  if (!event) return null
  return <div className="event-backdrop"><section className="event-panel" role="dialog" aria-modal="true" aria-labelledby="event-title"><span className="hud-kicker">事件 · {event.speaker ?? '城区记录'}</span><h2 id="event-title">{event.title}</h2><p>{event.body}</p><div className="event-choices">{event.choices.map(choice => <button key={choice.id} disabled={choice.disabled} onClick={() => onChoose(choice.id)}><strong>{choice.label}</strong><small>{choice.detail}</small></button>)}</div></section></div>
}

function DefeatPanel({ onLoad, onRetreat }: { onLoad: () => void; onRetreat: () => void }) {
  return <div className="event-backdrop"><section className="event-panel" role="dialog" aria-modal="true" aria-labelledby="defeat-title"><span className="hud-kicker">远征失败</span><h2 id="defeat-title">主角失去行动能力</h2><p>你可以读取最近存档继续，或者结束本次远征，让队伍撤回地堡安全点。</p><div className="event-choices"><button onClick={onLoad}><strong>读取存档</strong><small>读取主存档或有效备份</small></button><button onClick={onRetreat}><strong>结束远征</strong><small>撤回地堡；本次远征携带物资丢失</small></button></div></section></div>
}

function DistrictWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[52, 34]} /><meshStandardMaterial color="#7e9a91" roughness={0.95} /></mesh>
    <mesh position={[0, -0.02, -8.25]} receiveShadow><boxGeometry args={[36.8, 0.04, 1.9]} /><meshStandardMaterial color="#27434a" roughness={1} /></mesh>
    {districtMap.roads.map(road => <Road key={road.id} points={road.points} width={road.width} tone={road.tone} />)}
    {districtMap.lots.map(lot => <mesh key={lot.id} position={projectDistrictPoint({ x: lot.x + lot.width / 2, y: lot.y + lot.height / 2 }, 0.03)} receiveShadow><boxGeometry args={[lot.width * 0.022, 0.06, lot.height * 0.022]} /><meshStandardMaterial color={lot.kind === 'park' || lot.kind === 'courtyard' ? '#78977d' : '#718783'} roughness={1} /></mesh>)}
    {districtMap.props.map(prop => <Prop key={prop.id} {...prop} />)}
    {snapshot.buildings.map(building => <Building key={building.id} {...building} />)}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} />)}
    <Player point={snapshot.player.point} />
  </group>
}

function LogisticsWorld({ snapshot }: { snapshot: WorldSnapshot }) {
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[52, 34]} /><meshStandardMaterial color="#657b76" roughness={1} /></mesh>
    {logisticsMap.roads.map(road => <Road key={road.id} points={road.points} width={road.width} tone={road.tone} mode="logistics" />)}
    <mesh position={[0, 0.02, -7.4]} receiveShadow><boxGeometry args={[8, 0.08, 1.2]} /><meshStandardMaterial color="#4a5c5d" roughness={1} /></mesh>
    {snapshot.buildings.map(building => <Building key={building.id} {...building} />)}
    {snapshot.actors.map(actor => <Actor key={actor.id} {...actor} />)}
    <Player point={snapshot.player.point} />
  </group>
}

function Road({ points, width, tone, mode = 'district' }: { points: Vec2[]; width: number; tone: string; mode?: GameState['mode'] }) {
  const start = points[0]; const end = points[points.length - 1]
  const a = projectMapPoint(start, mode, 0.04); const b = projectMapPoint(end, mode, 0.04)
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]); const angle = Math.atan2(b[2] - a[2], b[0] - a[0])
  return <mesh position={[(a[0] + b[0]) / 2, 0.04, (a[2] + b[2]) / 2]} rotation-y={-angle} receiveShadow><boxGeometry args={[length, 0.05, width * 0.022]} /><meshStandardMaterial color={tone === 'arterial' ? '#40565a' : tone === 'service' ? '#64736e' : '#53696c'} roughness={1} /></mesh>
}

function Building({ point, name, kind, highlighted }: WorldSnapshot['buildings'][number]) {
  const color = colorByKind[kind] ?? '#83938d'
  return <group position={point}>
    <mesh castShadow receiveShadow position={[0, 0.8, 0]}><boxGeometry args={[kind === 'factory' ? 2.5 : 1.9, 1.6, kind === 'hospital' ? 1.8 : 1.55]} /><meshStandardMaterial color={color} roughness={0.78} /></mesh>
    <mesh castShadow position={[0, 1.7, 0]} rotation-y={Math.PI / 4}><coneGeometry args={[kind === 'factory' ? 1.8 : 1.45, 0.7, 4]} /><meshStandardMaterial color="#46585c" roughness={0.9} /></mesh>
    <mesh position={[0, 0.62, kind === 'hospital' ? 0.92 : 0.8]}><boxGeometry args={[0.42, 0.55, 0.04]} /><meshStandardMaterial color={highlighted ? '#f3cf80' : '#233d45'} emissive={highlighted ? '#9a6327' : '#000000'} emissiveIntensity={highlighted ? 1.5 : 0} /></mesh>
    <Html position={[0, 2.3, 0]} center distanceFactor={12}><div className={`world-label ${highlighted ? 'active' : ''}`}>{highlighted ? '◉ ' : ''}{name}</div></Html>
  </group>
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
function Player({ point }: { point: readonly [number, number, number] }) { return <group position={point}><AssetCharacter id="protagonist" fallbackColor="#d2a06a" loadAsset /><pointLight color="#efbd73" intensity={1.3} distance={3} /></group> }
function Actor({ point, name, id }: WorldSnapshot['actors'][number]) { const assetId: CharacterAssetId = id === 'eve' ? 'eve' : id === 'sela' ? 'sera' : id === 'lin_zhixia' ? 'lin-zhixia' : id === 'xu_xingyao' ? 'xu-xingyao' : id.includes('martha') ? 'wounded-survivor-female' : 'wounded-survivor-male'; return <group position={point}><AssetCharacter id={assetId} /><Html position={[0, 1.8, 0]} center distanceFactor={13}><div className="world-label actor-label">{name}</div></Html></group> }
function Prop({ x, y, kind }: { x: number; y: number; kind: string }) { const point = projectDistrictPoint({ x, y }, 0.2); if (kind === 'tree') return <group position={point}><mesh castShadow position={[0, 0.8, 0]}><cylinderGeometry args={[0.11, 0.16, 1.4, 7]} /><meshStandardMaterial color="#5b4940" /></mesh><mesh castShadow position={[0, 1.7, 0]}><coneGeometry args={[0.75, 1.8, 8]} /><meshStandardMaterial color="#436e60" /></mesh></group>; return <mesh position={point}><boxGeometry args={[0.35, 0.4, 0.35]} /><meshStandardMaterial color={kind === 'lamp' ? '#d9b66e' : '#7c8e85'} /></mesh> }

function FollowCamera({ target }: { target: readonly [number, number, number] }) { const { camera } = useThree(); const current = useRef<[number, number, number]>([...target]); useFrame((_, delta) => { current.current[0] += (target[0] - current.current[0]) * Math.min(1, delta * 5); current.current[2] += (target[2] - current.current[2]) * Math.min(1, delta * 5); camera.position.set(current.current[0], 11, current.current[2] + 10); camera.lookAt(current.current[0], -0.2, current.current[2]); }); return null }
function Meter({ label, value, color }: { label: string; value: number; color: string }) { return <div className="meter"><span>{label}<b>{Math.round(value)}</b></span><i><em style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></i></div> }
function DirectionButton({ label, ariaLabel, keyName, onDirection }: { label: string; ariaLabel: string; keyName: MoveKey; onDirection: (key: MoveKey, active: boolean) => void }) { return <button type="button" aria-label={ariaLabel} style={{ touchAction: 'none' }} onPointerDown={event => { event.currentTarget.setPointerCapture?.(event.pointerId); onDirection(keyName, true) }} onPointerUp={() => onDirection(keyName, false)} onPointerCancel={() => onDirection(keyName, false)} onLostPointerCapture={() => onDirection(keyName, false)}>{label}</button> }
function TouchControls({ onDirection, onInteract, onMelee, onRanged }: { onDirection: (key: MoveKey, active: boolean) => void; onInteract: () => void; onMelee: () => void; onRanged: () => void }) { return <div className="touch-controls"><div className="touch-pad"><DirectionButton label="▲" ariaLabel="向上移动" keyName="arrowup" onDirection={onDirection} /><div><DirectionButton label="◀" ariaLabel="向左移动" keyName="arrowleft" onDirection={onDirection} /><DirectionButton label="▶" ariaLabel="向右移动" keyName="arrowright" onDirection={onDirection} /></div><DirectionButton label="▼" ariaLabel="向下移动" keyName="arrowdown" onDirection={onDirection} /></div><div className="touch-actions"><button className="touch-interact" aria-label="互动" onClick={onInteract}>E</button><button aria-label="近战攻击" onClick={onMelee}>J</button><button aria-label="远程攻击" onClick={onRanged}>K</button></div></div> }
