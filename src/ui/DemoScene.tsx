import { useEffect, useReducer, useRef, useState } from 'react'
import {
  attack,
  chooseEvent,
  formatGameTime,
  getKnownExits,
  getNearbyInteractions,
  getReachableInteractions,
  getValidChoices,
  getVisibleThreats,
  initialDemoState,
  interact,
  loadDemo,
  moveActor,
  movePlayer,
  observeCharacter,
  resetDemo,
  resourceLabel,
  saveDemo,
  setActorController,
  stepSimulation,
  togglePause,
  type DemoState,
  type BuildingState,
  type ControllerKind,
  type ResourceId,
  type Vec2,
} from '../domain/demo'
import { districtMap } from '../domain/district-map'
import './DemoScene.css'

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

type Action =
  | { type: 'tick'; deltaMs: number }
  | { type: 'move'; direction: Vec2; deltaMs: number; sprint?: boolean; crouch?: boolean }
  | { type: 'interact'; targetId?: string }
  | { type: 'attack'; mode: 'melee' | 'ranged' }
  | { type: 'choice'; choiceId: string }
  | { type: 'pause' }
  | { type: 'controller'; characterId: string; controller: ControllerKind }
  | { type: 'reset' }
  | { type: 'load'; state: DemoState }

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case 'tick': return stepSimulation(state, action.deltaMs)
    case 'move': return movePlayer(state, action.direction, action.deltaMs, action.sprint, action.crouch)
    case 'interact': return interact(state, action.targetId)
    case 'attack': return attack(state, action.mode)
    case 'choice': return chooseEvent(state, action.choiceId)
    case 'pause': return togglePause(state)
    case 'controller': return setActorController(state, action.characterId, action.controller)
    case 'reset': return resetDemo()
    case 'load': return action.state
    default: return state
  }
}

const resourceOrder: ResourceId[] = ['food', 'water', 'fuel', 'power', 'medicine', 'materials', 'ammunition']
let characterSprites: HTMLImageElement | null = null
let buildingSprites: HTMLImageElement | null = null

function getCharacterSprites() {
  if (typeof window === 'undefined') return null
  if (!characterSprites) {
    characterSprites = new Image()
    characterSprites.src = '/topdown-character-sprites.png'
  }
  return characterSprites
}

function getBuildingSprites() {
  if (typeof window === 'undefined') return null
  if (!buildingSprites) { buildingSprites = new Image(); buildingSprites.src = '/topdown-building-sprites.png' }
  return buildingSprites
}

export function DemoScene() {
  const [state, dispatch] = useReducer(reducer, initialDemoState)
  const stateRef = useRef(state)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const keysRef = useRef<Set<string>>(new Set())
  const [showLog, setShowLog] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  stateRef.current = state

  useEffect(() => {
    const onBeforeInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as BeforeInstallPromptEvent) }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  const installApp = async () => { if (installPrompt) { await installPrompt.prompt(); setInstallPrompt(null) } }

  useEffect(() => {
    let frame = 0
    let previous = performance.now()
    const loop = (now: number) => {
      const delta = Math.min(now - previous, 100)
      previous = now
      const keys = keysRef.current
      const direction = { x: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), y: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0) }
      if (direction.x || direction.y) dispatch({ type: 'move', direction, deltaMs: delta, sprint: keys.has('shift'), crouch: keys.has('control') })
      dispatch({ type: 'tick', deltaMs: delta })
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'control'].includes(key)) {
        event.preventDefault(); keysRef.current.add(key)
      }
      if (event.repeat) return
      if (key === 'e') dispatch({ type: 'interact' })
      if (key === ' ') { event.preventDefault(); dispatch({ type: 'attack', mode: 'melee' }) }
      if (key === 'f') dispatch({ type: 'attack', mode: 'ranged' })
      if (key === 'escape') dispatch({ type: 'pause' })
      if (key === 'l') setShowLog(value => !value)
      if (key === 'h') setShowHelp(value => !value)
    }
    const up = (event: KeyboardEvent) => keysRef.current.delete(event.key.toLowerCase())
    const visibility = () => { if (document.hidden && !stateRef.current.paused) dispatch({ type: 'pause' }) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    document.addEventListener('visibilitychange', visibility)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.removeEventListener('visibilitychange', visibility) }
  }, [])

  useEffect(() => {
    const bridge = {
      observe: (characterId?: string) => observeState(stateRef.current, characterId),
      act: async (action: AgentAction) => executeAgentAction(action, dispatch, stateRef),
      getReachableInteractions: () => getReachableInteractions(stateRef.current),
      getValidChoices: () => getValidChoices(stateRef.current),
      getAvailablePartyCommands: () => ['follow', 'hold', 'protect', 'focus-fire', 'retreat'],
      getKnownExits: () => getKnownExits(stateRef.current),
      getVisibleThreats: () => getVisibleThreats(stateRef.current),
      takeControl: (characterId: string) => { dispatch({ type: 'controller', characterId, controller: 'agent' }); return { ok: true, characterId } },
      releaseControl: (characterId: string) => { dispatch({ type: 'controller', characterId, controller: 'npc-ai' }); return { ok: true, characterId } },
      saveCheckpoint: () => { saveDemo(stateRef.current); return { ok: true } },
      loadCheckpoint: () => { const saved = loadDemo(); if (saved) dispatch({ type: 'load', state: saved }); return { ok: !!saved } },
      exportReplay: () => JSON.stringify({ version: '0.1.0', state: stateRef.current, log: stateRef.current.eventLog }, null, 2),
    }
    window.lastLightAgent = bridge
    return () => { delete window.lastLightAgent }
  }, [])

  useEffect(() => { drawDemo(canvasRef.current, state) }, [state])

  const interactions = getNearbyInteractions(state)
  const activeCharacterCount = state.settlement.population
  const overCapacity = Math.max(0, state.settlement.population - state.settlement.capacity)

  return <main className="demo-shell">
    <section className="demo-stage">
      <canvas ref={canvasRef} className="demo-canvas" width={900} height={640} aria-label="雪停之前 2D 实时玩法 Demo 地图" />
      <div className="stage-topline"><span className="pixel-mark">✦</span><span>LAST LIGHT / 2D PLAYTEST</span><span className="stage-location">{state.mode === 'district' ? '郊区住宅小区' : '东部公路与物流区'}</span></div>
      <div className="objective-chip"><span>当前目标</span><strong>{state.objective}</strong></div>
      {interactions[0] && <button className={`scene-interaction-prompt ${interactions[0].type}`} onClick={() => dispatch({ type: 'interact', targetId: interactions[0].id })}><span className="prompt-key">E</span><span><b>{interactions[0].label}</b><small>{interactions[0].detail}</small></span></button>}
      <div className="control-hint">WASD 移动 · E 交互 · 空格 近战 · F 射击 · Shift 冲刺 · Esc 暂停</div>
      <VirtualControls onMove={direction => dispatch({ type: 'move', direction, deltaMs: 110 })} onInteract={() => dispatch({ type: 'interact' })} onMelee={() => dispatch({ type: 'attack', mode: 'melee' })} onRanged={() => dispatch({ type: 'attack', mode: 'ranged' })} />
      {state.paused && <div className="pause-badge">已暂停 · Esc 继续</div>}
      {state.player.health <= 0 && <div className="downed-badge">主角失去行动能力 · 请读档或重置 Demo</div>}
      {state.currentEvent && <EventOverlay state={state} onChoice={choiceId => dispatch({ type: 'choice', choiceId })} />}
    </section>
    <aside className="demo-sidebar">
      <header className="demo-header"><div className="demo-brand"><span>✦</span> LAST LIGHT</div><div className="demo-header-actions">{installPrompt && <button className="install-button" onClick={installApp}>安装应用</button>}<div className="demo-version">PLAYTEST 0.1</div></div></header>
      <section className="time-block"><div><span className="section-kicker">WORLD CLOCK</span><strong>{formatGameTime(state.clock)}</strong></div><div className={`weather ${state.clock.minuteOfDay >= 1320 || state.clock.minuteOfDay < 360 ? 'night' : ''}`}>{state.clock.minuteOfDay >= 1320 || state.clock.minuteOfDay < 360 ? '夜间 · 风雪' : '白天 · 低温'}</div></section>
      <section className="resource-grid">{resourceOrder.map(id => <ResourceCard key={id} id={id} value={state.resources[id]} />)}</section>
      <section className={`population-card ${overCapacity ? 'over' : ''}`}><div><span>人口</span><strong>{activeCharacterCount} / {state.settlement.capacity}</strong></div><div className="pop-status">{overCapacity ? `超容 ${overCapacity} · 每日额外消耗` : state.settlement.population === state.settlement.capacity ? '容量已满' : '容量可用'}</div></section>
      <section className="stats-row"><MiniStat label="士气" value={state.settlement.morale} /><MiniStat label="信任" value={state.settlement.trust} /><MiniStat label="安全" value={state.settlement.security} /><MiniStat label="威胁" value={state.settlement.threat} /></section>
      <section className="party-block"><div className="block-heading"><span>队伍</span><small>{state.mode === 'logistics' ? '远征中' : '地堡待命'}</small></div><div className="party-list"><CharacterRow character={state.player} /><CharacterRow character={state.characters.find(c => c.id === 'sela')} /><CharacterRow character={state.characters.find(c => c.id === 'eve' && c.joined)} /></div></section>
      <section className="interaction-block"><div className="block-heading"><span>附近交互</span><small>{interactions.length ? `${interactions.length} 个` : '无'}</small></div>{interactions.length ? interactions.slice(0, 4).map(item => <button key={item.id} className={`interaction-button ${item.type}`} onClick={() => dispatch({ type: 'interact', targetId: item.id })}><span>{item.type === 'enemy' ? '⚠' : item.type === 'character' ? '◉' : '▣'}</span><div><strong>{item.label}</strong><small>{item.detail}</small></div></button>) : <p className="empty-copy">靠近建筑、角色或敌人后，这里会出现可用行动。</p>}</section>
      <section className="action-row"><button onClick={() => dispatch({ type: 'attack', mode: 'melee' })}>近战</button><button onClick={() => dispatch({ type: 'attack', mode: 'ranged' })}>射击</button><button onClick={() => dispatch({ type: 'pause' })}>{state.paused ? '继续' : '暂停'}</button></section>
      <section className="tool-row"><button onClick={() => saveDemo(state)}>保存</button><button onClick={() => { const saved = loadDemo(); if (saved) dispatch({ type: 'load', state: saved }) }}>读档</button><button onClick={() => dispatch({ type: 'reset' })}>重置</button><button onClick={() => setShowHelp(value => !value)}>帮助</button><button onClick={() => setShowLog(value => !value)}>日志</button></section>
      {showHelp && <div className="help-panel"><strong>玩法提示</strong><p>靠近建筑按 E 交互。咖啡厅会给出求救信号，医院会触发伊芙事件，工厂可以修好房车。检查站开始远征，物流区可潜入、战斗、交涉或撤离。</p><p>资源、时间、伤势和 NPC 状态实时变化。打开普通面板不会暂停世界。</p></div>}
      {showLog && <div className="log-panel">{state.eventLog.slice(0, 8).map(entry => <div key={entry.id} className={`log-entry ${entry.kind}`}><time>{formatLogTime(entry.time)}</time><span>{entry.text}</span></div>)}</div>}
    </aside>
  </main>
}

function ResourceCard({ id, value }: { id: ResourceId; value: number }) { return <div className="resource-card"><span className={`resource-icon art-icon art-${id}`} role="img" aria-label={resourceLabel(id)} /><div><small>{resourceLabel(id)}</small><strong>{Math.floor(value)}</strong></div></div> }
function MiniStat({ label, value }: { label: string; value: number }) { return <div className="mini-stat"><span>{label}</span><strong>{Math.round(value)}</strong></div> }
function CharacterRow({ character }: { character?: DemoState['characters'][number] }) { if (!character) return null; return <div className="character-row"><span className={`character-dot ${character.id}`} /> <div><strong>{character.name}</strong><small>{character.role}</small></div><b>{Math.max(0, Math.round(character.health))}</b></div> }
function EventOverlay({ state, onChoice }: { state: DemoState; onChoice: (id: string) => void }) { const event = state.currentEvent!; return <div className="event-overlay"><div className="event-card"><span className="event-speaker">{event.speaker ?? '世界事件'}</span><h2>{event.title}</h2><p>{event.body}</p><div className="event-choices">{event.choices.map(choice => <button key={choice.id} disabled={choice.disabled} onClick={() => onChoice(choice.id)}><strong>{choice.label}</strong><small>{choice.detail}</small></button>)}</div></div></div> }
function VirtualControls({ onMove, onInteract, onMelee, onRanged }: { onMove: (direction: Vec2) => void; onInteract: () => void; onMelee: () => void; onRanged: () => void }) {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const startMove = (direction: Vec2) => {
    onMove(direction)
    if (timer.current) clearInterval(timer.current)
    timer.current = setInterval(() => onMove(direction), 90)
  }
  const stopMove = () => { if (timer.current) { clearInterval(timer.current); timer.current = null } }
  const button = (label: string, direction: Vec2, className: string) => <button className={`virtual-button ${className}`} aria-label={label} onPointerDown={event => { event.preventDefault(); startMove(direction) }} onPointerUp={stopMove} onPointerCancel={stopMove} onPointerLeave={stopMove}>{label}</button>
  return <div className="virtual-controls" aria-label="触控操作"><div className="virtual-dpad">{button('向上', { x: 0, y: -1 }, 'up')}<div>{button('向左', { x: -1, y: 0 }, 'left')}{button('向下', { x: 0, y: 1 }, 'down')}{button('向右', { x: 1, y: 0 }, 'right')}</div></div><div className="virtual-actions"><button className="virtual-button interact" onClick={onInteract}>交互</button><button className="virtual-button ranged" onClick={onRanged}>射击</button><button className="virtual-button melee" onClick={onMelee}>近战</button></div></div>
}
function formatLogTime(time: number) { const day = Math.floor(time / 1440); const minute = ((time % 1440) + 1440) % 1440; return `D${day} ${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(Math.floor(minute % 60)).padStart(2, '0')}` }

function observeState(state: DemoState, characterId = 'player') { return { ...observeCharacter(state, characterId), player: state.player, party: state.party, visibleEntities: [...state.characters.filter(c => c.active), ...state.enemies], activeEvents: state.currentEvent ? [state.currentEvent] : [], knownMap: state.buildings, lastResults: state.eventLog.slice(0, 5) } }
type AgentAction = { characterId?: string; type: 'move' | 'sprint' | 'interact' | 'attack' | 'choose' | 'pause' | 'resume' | 'wait'; direction?: Vec2; durationMs?: number; mode?: 'melee' | 'ranged'; targetId?: string; choiceId?: string }
async function executeAgentAction(action: AgentAction, dispatch: React.Dispatch<Action>, stateRef: React.MutableRefObject<DemoState>) {
  const before = stateRef.current.clock.absoluteMinutes
  if (action.type === 'move' && action.direction) {
    if (action.characterId && action.characterId !== 'player') dispatch({ type: 'load', state: moveActor(stateRef.current, action.characterId, action.direction, action.durationMs ?? 100, false, false) })
    else dispatch({ type: 'move', direction: action.direction, deltaMs: action.durationMs ?? 100 })
  }
  else if (action.type === 'sprint' && action.direction) {
    if (action.characterId && action.characterId !== 'player') dispatch({ type: 'load', state: moveActor(stateRef.current, action.characterId, action.direction, action.durationMs ?? 100, true, false) })
    else dispatch({ type: 'move', direction: action.direction, deltaMs: action.durationMs ?? 100, sprint: true })
  }
  else if (action.type === 'interact') dispatch({ type: 'interact', targetId: action.targetId })
  else if (action.type === 'attack') dispatch({ type: 'attack', mode: action.mode === 'ranged' ? 'ranged' : 'melee' })
  else if (action.type === 'choose' && action.choiceId) dispatch({ type: 'choice', choiceId: action.choiceId })
  else if (action.type === 'pause' || action.type === 'resume') dispatch({ type: 'pause' })
  else if (action.type === 'wait') dispatch({ type: 'tick', deltaMs: Math.min(action.durationMs ?? 1000, 5000) })
  else return { accepted: false, rejectedReason: 'invalid-action', before }
  await new Promise(resolve => setTimeout(resolve, 0))
  const after = stateRef.current
  return { accepted: true, actionId: `${after.step}`, gameTimeBefore: before, gameTimeAfter: after.clock.absoluteMinutes, newObservation: observeState(after), messages: after.eventLog.slice(0, 1).map(x => x.text) }
}

declare global { interface Window { lastLightAgent?: { observe: (characterId?: string) => unknown; act: (action: AgentAction) => Promise<unknown>; getReachableInteractions: () => unknown; getValidChoices: () => unknown; getAvailablePartyCommands: () => string[]; getKnownExits: () => unknown; getVisibleThreats: () => unknown; takeControl: (characterId: string) => unknown; releaseControl: (characterId: string) => unknown; saveCheckpoint: () => unknown; loadCheckpoint: () => unknown; exportReplay: () => string } } }

function drawDemo(canvas: HTMLCanvasElement | null, state: DemoState) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  const width = canvas.width; const height = canvas.height
  const world = state.mode === 'district' ? { width: 1672, height: 941 } : { width: 1600, height: 1050 }
  const camera = getCamera(state, width, height, world)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = state.mode === 'district' ? '#132a31' : '#1b2d31'; ctx.fillRect(0, 0, width, height)
  ctx.save(); ctx.scale(camera.zoom, camera.zoom); ctx.translate(-camera.x, -camera.y)
  if (state.mode === 'district') drawDistrict(ctx, state)
  else { drawGround(ctx, world.width, world.height, state.mode); drawLogistics(ctx, state) }
  drawInteractionMarkers(ctx, state)
  drawEntities(ctx, state)
  ctx.restore()
  drawWeather(ctx, state, camera, width, height)
}
function getCamera(state: DemoState, width: number, height: number, world: { width: number; height: number }) {
  const mobile = typeof window !== 'undefined' && window.innerWidth <= 700
  const zoom = mobile ? 0.78 : 0.86
  const viewWidth = width / zoom
  const viewHeight = height / zoom
  return { zoom, x: Math.max(0, Math.min(world.width - viewWidth, state.player.position.x - viewWidth / 2)), y: Math.max(0, Math.min(world.height - viewHeight, state.player.position.y - viewHeight / 2)) }
}
function px(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height)) }
function drawGround(ctx: CanvasRenderingContext2D, width: number, height: number, mode: DemoState['mode']) {
  const base = mode === 'district' ? '#163139' : '#1c3033'
  px(ctx, 0, 0, width, height, base)
  for (let y = 0; y < height; y += 32) for (let x = 0; x < width; x += 32) {
    const dark = ((x / 32 + y / 32) % 3 === 0)
    px(ctx, x, y, 31, 31, dark ? 'rgba(7,18,24,.10)' : 'rgba(185,219,201,.025)')
    if ((x * 7 + y * 3) % 11 === 0) px(ctx, x + 6, y + 18, 2, 2, 'rgba(218,236,218,.16)')
  }
  px(ctx, 0, 0, width, 2, 'rgba(180,217,202,.13)')
  px(ctx, 0, height - 2, width, 2, 'rgba(4,12,17,.42)')
}
function road(ctx: CanvasRenderingContext2D, points: Vec2[]) {
  ctx.lineCap = 'square'
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))
  ctx.strokeStyle = '#0d2027'; ctx.lineWidth = 64; ctx.stroke()
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))
  ctx.strokeStyle = '#2b4649'; ctx.lineWidth = 54; ctx.stroke()
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))
  ctx.strokeStyle = '#3f5d59'; ctx.lineWidth = 2; ctx.setLineDash([18, 16]); ctx.stroke(); ctx.setLineDash([])
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x - 2, p.y - 25) : ctx.moveTo(p.x - 2, p.y - 25))
  ctx.strokeStyle = 'rgba(206,229,211,.16)'; ctx.lineWidth = 3; ctx.stroke()
}
function drawDistrict(ctx: CanvasRenderingContext2D, state: DemoState) {
  drawDistrictTerrain(ctx)
  districtMap.roads.forEach(item => drawDistrictRoad(ctx, item.points, item.width, item.tone))
  districtMap.lots.forEach(lot => drawDistrictLot(ctx, lot))
  districtMap.props.forEach(prop => drawDistrictProp(ctx, prop))
  state.buildings.forEach(b => drawBuilding(ctx, b))
  drawDistrictLabels(ctx)
}

function drawDistrictTerrain(ctx: CanvasRenderingContext2D) {
  const width = districtMap.width; const height = districtMap.height
  px(ctx, 0, 0, width, height, '#9eb5a8')
  for (let y = 0; y < height; y += 32) for (let x = 0; x < width; x += 32) {
    const tone = ((x / 32 + y / 32) % 4 === 0) ? '#a9beb0' : ((x / 32 + y / 32) % 3 === 0 ? '#95aca1' : '#a2b8aa')
    px(ctx, x, y, 30, 30, tone)
    if ((x * 7 + y * 5) % 13 === 0) px(ctx, x + 8, y + 10, 3, 3, '#d7e4d3')
  }
  ctx.fillStyle = '#304f58'; ctx.fillRect(districtMap.river.x, districtMap.river.y, districtMap.river.width, districtMap.river.height)
  ctx.fillStyle = '#416b70'; ctx.fillRect(18, 0, 84, districtMap.height)
  for (let y = 20; y < districtMap.height; y += 46) { px(ctx, 25 + (y % 31), y, 35, 2, '#78a7a2'); px(ctx, 70, y + 18, 28, 2, '#6a9894') }
  ctx.fillStyle = '#35545b'; ctx.fillRect(districtMap.lake.x, districtMap.lake.y, districtMap.lake.width, districtMap.lake.height)
  ctx.fillStyle = '#5e8d8c'; ctx.fillRect(districtMap.lake.x, districtMap.lake.y + 16, districtMap.lake.width, 4)
  drawMountainRidge(ctx)
}

function drawMountainRidge(ctx: CanvasRenderingContext2D) {
  ctx.save(); ctx.fillStyle = '#617b78'; ctx.beginPath(); ctx.moveTo(0, 0); districtMap.mountainRidge.forEach(point => ctx.lineTo(point.x, point.y)); ctx.lineTo(districtMap.width, 0); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#d7e3d5'; ctx.beginPath(); districtMap.mountainRidge.forEach(point => ctx.lineTo(point.x, point.y)); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.restore()
}

function drawDistrictRoad(ctx: CanvasRenderingContext2D, points: Vec2[], width: number, tone: 'arterial' | 'residential' | 'service') {
  const colors = { arterial: ['#273b42', '#52656a'], residential: ['#30474c', '#647873'], service: ['#40565b', '#7a8b7d'] }
  ctx.lineCap = 'square'; ctx.beginPath(); points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)); ctx.strokeStyle = colors[tone][0]; ctx.lineWidth = width + 12; ctx.stroke()
  ctx.beginPath(); points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)); ctx.strokeStyle = colors[tone][1]; ctx.lineWidth = width; ctx.stroke()
  ctx.beginPath(); points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)); ctx.strokeStyle = tone === 'arterial' ? '#d4b96d' : 'rgba(220,232,216,.5)'; ctx.lineWidth = tone === 'arterial' ? 2 : 1; ctx.setLineDash(tone === 'arterial' ? [18, 20] : [8, 12]); ctx.stroke(); ctx.setLineDash([])
}

function drawDistrictLot(ctx: CanvasRenderingContext2D, lot: { x: number; y: number; width: number; height: number; label: string; kind: 'apartment' | 'courtyard' | 'park' | 'utility' }) {
  const x = lot.x; const y = lot.y
  const fill = lot.kind === 'apartment' ? '#879c90' : lot.kind === 'courtyard' ? '#789681' : lot.kind === 'park' ? '#719078' : '#7d8d85'
  px(ctx, x, y, lot.width, lot.height, '#58736f'); px(ctx, x + 5, y + 5, lot.width - 10, lot.height - 10, fill)
  if (lot.kind === 'apartment') {
    if (drawBuildingSprite(ctx, 0, x + lot.width / 2, y + lot.height / 2, Math.min(lot.width - 24, 280), Math.min(lot.height + 30, 250))) return
    px(ctx, x + 16, y + 14, lot.width - 32, lot.height - 28, '#788a83'); px(ctx, x + 20, y + 18, lot.width - 40, 8, '#d6e1d0')
    for (let wx = x + 35; wx < x + lot.width - 25; wx += 36) for (let wy = y + 40; wy < y + lot.height - 20; wy += 30) { px(ctx, wx, wy, 13, 10, '#324b53'); px(ctx, wx + 2, wy + 2, 9, 6, (wx + wy) % 3 === 0 ? '#e5bd74' : '#93b6ad') }
    px(ctx, x + lot.width / 2 - 26, y + lot.height - 26, 52, 14, '#263b40'); px(ctx, x + lot.width / 2 - 18, y + lot.height - 19, 36, 7, '#e7b66e')
  } else if (lot.kind === 'courtyard' || lot.kind === 'park') {
    for (let pxX = x + 30; pxX < x + lot.width - 20; pxX += 44) for (let pxY = y + 30; pxY < y + lot.height - 20; pxY += 38) drawTree(ctx, pxX, pxY, (pxX + pxY) % 2 ? '#456c5c' : '#567c68')
    px(ctx, x + 18, y + 18, lot.width - 36, 3, '#b8cbb5'); px(ctx, x + 18, y + lot.height - 21, lot.width - 36, 3, '#b8cbb5')
  } else {
    px(ctx, x + 14, y + 14, lot.width - 28, lot.height - 28, '#84918a'); px(ctx, x + 20, y + lot.height / 2 - 14, lot.width - 40, 28, '#273e44')
  }
}

function drawDistrictProp(ctx: CanvasRenderingContext2D, prop: { x: number; y: number; kind: 'tree' | 'lamp' | 'bench' | 'barrier' | 'snowbank' }) {
  if (prop.kind === 'tree') drawTree(ctx, prop.x, prop.y, '#4a7662')
  if (prop.kind === 'lamp') { px(ctx, prop.x - 2, prop.y - 16, 4, 24, '#25383b'); px(ctx, prop.x - 6, prop.y - 20, 12, 5, '#e4bd75'); px(ctx, prop.x - 4, prop.y - 18, 8, 2, '#fff0b0') }
  if (prop.kind === 'bench') { px(ctx, prop.x - 22, prop.y, 44, 4, '#684f43'); px(ctx, prop.x - 18, prop.y - 9, 36, 4, '#8a6951'); px(ctx, prop.x - 17, prop.y + 4, 4, 10, '#334349'); px(ctx, prop.x + 13, prop.y + 4, 4, 10, '#334349') }
  if (prop.kind === 'barrier') { px(ctx, prop.x - 24, prop.y, 48, 6, '#e7d5b0'); for (let x = prop.x - 20; x < prop.x + 20; x += 12) px(ctx, x, prop.y, 6, 6, '#d8785e'); px(ctx, prop.x - 20, prop.y + 6, 4, 10, '#5c6b68'); px(ctx, prop.x + 16, prop.y + 6, 4, 10, '#5c6b68') }
  if (prop.kind === 'snowbank') { ctx.fillStyle = '#d9e7df'; ctx.beginPath(); ctx.ellipse(prop.x, prop.y, 56, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#b8cec3'; ctx.beginPath(); ctx.ellipse(prop.x + 10, prop.y + 3, 38, 8, 0, 0, Math.PI * 2); ctx.fill() }
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = 'rgba(24,44,43,.32)'; ctx.beginPath(); ctx.ellipse(x, y + 10, 21, 8, 0, 0, Math.PI * 2); ctx.fill(); px(ctx, x - 3, y - 3, 6, 18, '#614c42'); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y - 10, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#dbe7da'; ctx.beginPath(); ctx.arc(x - 7, y - 17, 8, 0, Math.PI * 2); ctx.fill()
}

function drawDistrictLabels(ctx: CanvasRenderingContext2D) {
  drawSign(ctx, 775, 815, '地堡入口', '#f5c57f')
  drawSign(ctx, 1160, 420, '社区商业街', '#d8e4cf')
  drawSign(ctx, 1190, 220, '社区医院', '#d8e4cf')
  drawSign(ctx, 1370, 765, '维修厂', '#d8e4cf')
  drawSign(ctx, 1390, 55, '郊区环线 →', '#c3ddd1')
}

function drawInteractionMarkers(ctx: CanvasRenderingContext2D, state: DemoState) {
  state.buildings.forEach(building => {
    const close = Math.hypot(building.position.x - state.player.position.x, building.position.y - state.player.position.y) < 115
    const pulse = 1 + Math.sin(state.clock.absoluteMinutes * 3 + building.position.x) * .08
    ctx.save(); ctx.globalAlpha = close ? .9 : .36; ctx.strokeStyle = close ? '#f0c079' : '#c7dbc0'; ctx.lineWidth = close ? 2 : 1
    ctx.beginPath(); ctx.arc(building.position.x, building.position.y, (close ? 24 : 16) * pulse, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = close ? '#f0c079' : '#c7dbc0'; ctx.fillRect(building.position.x - 2, building.position.y - 2, 4, 4); ctx.restore()
  })
}
function drawLogistics(ctx: CanvasRenderingContext2D, state: DemoState) {
  road(ctx, [{ x: 110, y: 420 }, { x: 500, y: 420 }, { x: 900, y: 380 }, { x: 1200, y: 700 }, { x: 1400, y: 180 }])
  road(ctx, [{ x: 500, y: 420 }, { x: 500, y: 700 }])
  state.buildings.forEach(b => drawBuilding(ctx, b))
  drawSign(ctx, 38, 84, '东部公路与物流区', '#c2dfc3')
  drawSign(ctx, 42, 106, '城市环线外 · 风雪风险高', '#779b92')
}
function drawPlaza(ctx: CanvasRenderingContext2D, x: number, y: number, label: string) {
  px(ctx, x - 34, y - 34, 68, 68, '#203e42'); px(ctx, x - 30, y - 30, 60, 60, '#315254')
  px(ctx, x - 22, y - 22, 44, 44, '#2a494a'); px(ctx, x - 2, y - 23, 4, 46, '#436864'); px(ctx, x - 23, y - 2, 46, 4, '#436864')
  px(ctx, x - 5, y - 5, 10, 10, '#b77c4f'); px(ctx, x - 2, y - 8, 4, 3, '#e3bc74')
  drawSign(ctx, x - 22, y + 48, label, '#9ec4aa')
}
function drawSign(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color: string) { ctx.font = '11px monospace'; ctx.fillStyle = 'rgba(7,17,21,.68)'; const width = ctx.measureText(label).width + 10; ctx.fillRect(x - 5, y - 13, width, 17); ctx.fillStyle = color; ctx.fillText(label, x, y) }
function drawBuilding(ctx: CanvasRenderingContext2D, b: BuildingState) {
  const x = b.position.x; const y = b.position.y; const muted = b.looted ? '#27383a' : undefined
  const spriteByKind: Partial<Record<BuildingState['kind'], number>> = { bunker: 4, cafe: 2, gas: 5, factory: 3, hospital: 1, checkpoint: 5, supermarket: 5, logistics: 5, warehouse: 3, workshop: 3, raider_camp: 3, parking: 5, exit: 4 }
  const spriteIndex = spriteByKind[b.kind]
  if (spriteIndex !== undefined && drawBuildingSprite(ctx, spriteIndex, x, y, b.kind === 'bunker' || b.kind === 'hospital' ? 168 : 154, b.kind === 'bunker' ? 134 : 112)) {
    drawSign(ctx, x - 42, y + 72, b.name, b.looted ? '#718d84' : '#e9c078')
    return
  }
  if (b.kind === 'bunker') {
    px(ctx, x - 48, y - 25, 96, 50, '#0c1d23'); px(ctx, x - 42, y - 21, 84, 42, muted ?? '#754c3c'); px(ctx, x - 39, y - 18, 78, 34, muted ?? '#9a6046')
    px(ctx, x - 35, y - 22, 70, 5, '#d7e2d2'); px(ctx, x - 31, y - 25, 9, 4, '#b6c8be'); px(ctx, x + 4, y - 25, 13, 4, '#b6c8be')
    px(ctx, x - 9, y + 6, 18, 15, '#17272c'); px(ctx, x - 5, y + 10, 10, 11, '#a8bdad'); px(ctx, x + 24, y - 3, 5, 13, '#344b4b'); px(ctx, x + 25, y - 7, 3, 4, '#e1b36c')
    drawSign(ctx, x - 22, y + 42, b.name, '#edbd7c'); return
  }
  const palette: Record<BuildingState['kind'], { wall: string; roof: string; trim: string; light: string }> = {
    cafe: { wall: '#536866', roof: '#9aa99a', trim: '#d0dfcc', light: '#e4b878' },
    supermarket: { wall: '#4b6264', roof: '#8fa69a', trim: '#bdd5c4', light: '#d4ad6b' },
    gas: { wall: '#52635d', roof: '#d2aa70', trim: '#e8d2a2', light: '#e8bc6d' },
    factory: { wall: '#4a5d5d', roof: '#829b91', trim: '#a8c5b4', light: '#c6a16a' },
    hospital: { wall: '#53686a', roof: '#b8c9bd', trim: '#d5e3d2', light: '#e9bf73' },
    checkpoint: { wall: '#53656a', roof: '#8aa39a', trim: '#b8d0bf', light: '#d9ad67' },
    logistics: { wall: '#4a5b5e', roof: '#9b9f8d', trim: '#bfd0bd', light: '#dcae6d' },
    warehouse: { wall: '#465b5c', roof: '#758e83', trim: '#aec9b7', light: '#ce9d60' },
    workshop: { wall: '#4a5c5c', roof: '#7a9186', trim: '#aec7b4', light: '#d2a565' },
    raider_camp: { wall: '#5f4e4e', roof: '#826766', trim: '#c39a83', light: '#dc9d61' },
    parking: { wall: '#495b5b', roof: '#869c8d', trim: '#b9cdb7', light: '#d6a965' },
    exit: { wall: '#765348', roof: '#bd8060', trim: '#e2b282', light: '#e5b56e' },
    bunker: { wall: '#754c3c', roof: '#d7e2d2', trim: '#edbd7c', light: '#e4b878' },
  }
  const p = palette[b.kind]; const width = b.kind === 'exit' ? 78 : 68; const height = b.kind === 'exit' ? 48 : 44
  px(ctx, x - width / 2 - 4, y - height / 2 + 5, width + 8, height, '#102329'); px(ctx, x - width / 2, y - height / 2, width, height, muted ?? p.wall)
  px(ctx, x - width / 2 - 3, y - height / 2 - 5, width + 6, 7, p.roof); px(ctx, x - width / 2 + 3, y - height / 2 - 8, width - 10, 3, '#d0ddd0')
  px(ctx, x - width / 2 + 8, y - 5, 13, 11, p.trim); px(ctx, x + width / 2 - 21, y - 5, 13, 11, p.trim); px(ctx, x - 5, y + 7, 10, 13, '#182a2e'); px(ctx, x - 3, y + 9, 6, 10, p.light)
  if (b.kind === 'gas' || b.kind === 'checkpoint') { px(ctx, x + width / 2 + 5, y - 12, 4, 28, '#22373b'); px(ctx, x + width / 2 + 9, y - 12, 13, 7, p.light); px(ctx, x + width / 2 + 11, y - 10, 9, 3, '#f2d484') }
  if (b.kind === 'warehouse' || b.kind === 'workshop') { px(ctx, x - 24, y - 8, 48, 4, '#192d31'); px(ctx, x - 21, y - 4, 3, 19, '#1b2c30'); px(ctx, x - 3, y - 4, 3, 19, '#1b2c30'); px(ctx, x + 15, y - 4, 3, 19, '#1b2c30') }
  if (b.kind === 'raider_camp') { px(ctx, x - 31, y + 20, 6, 6, '#b56c52'); px(ctx, x - 22, y + 22, 4, 4, '#d39b64'); px(ctx, x + 22, y + 20, 5, 6, '#b56c52') }
  drawSign(ctx, x - width / 2, y + height / 2 + 19, b.name, b.looted ? '#718d84' : p.trim)
}

function drawBuildingSprite(ctx: CanvasRenderingContext2D, index: number, x: number, y: number, width: number, height: number) {
  const image = getBuildingSprites()
  if (!image?.complete || image.naturalWidth === 0) return false
  const cellWidth = image.naturalWidth / 3; const cellHeight = image.naturalHeight / 2
  ctx.drawImage(image, (index % 3) * cellWidth, Math.floor(index / 3) * cellHeight, cellWidth, cellHeight, x - width / 2, y - height / 2, width, height)
  return true
}
function drawEntities(ctx: CanvasRenderingContext2D, state: DemoState) {
  const chars = [state.player, ...state.characters.filter(c => c.active && c.id !== 'player')]
  chars.forEach(c => drawCharacter(ctx, c))
  state.enemies.forEach(e => drawEnemy(ctx, e))
}
function drawCharacter(ctx: CanvasRenderingContext2D, c: DemoState['player']) {
  const x = Math.round(c.position.x); const y = Math.round(c.position.y); const companion = c.id === 'player' || c.joined
  if (companion) { ctx.save(); ctx.strokeStyle = c.id === 'player' ? '#f2c276' : '#9ed5b7'; ctx.globalAlpha = .8; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 5, 27 + Math.sin(c.position.x + c.position.y) * 1.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore() }
  const spriteIndex: Record<string, number> = { player: 0, sela: 1, lin_zhixia: 2, xu_xingyao: 3, eve: 4, martha_cafe: 5 }
  if (!drawSprite(ctx, spriteIndex[c.id] ?? 5, x, y, 58)) drawFallbackCharacter(ctx, c, x, y)
  if (companion && c.id !== 'player') { px(ctx, x - 24, y - 45, 48, 12, 'rgba(10,25,27,.82)'); ctx.font = 'bold 9px monospace'; ctx.fillStyle = '#c6e7c9'; ctx.textAlign = 'center'; ctx.fillText(c.name, x, y - 36); ctx.textAlign = 'start' }
  if (c.health < c.maxHealth) { px(ctx, x - 18, y - 48, 36, 4, '#14252a'); px(ctx, x - 17, y - 47, 34 * Math.max(0, c.health) / c.maxHealth, 2, '#d76c5c') }
}
function drawEnemy(ctx: CanvasRenderingContext2D, e: DemoState['enemies'][number]) {
  const x = Math.round(e.position.x); const y = Math.round(e.position.y)
  ctx.save(); ctx.strokeStyle = '#d97868'; ctx.globalAlpha = .85; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 4, 25, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  if (!drawSprite(ctx, e.kind === '流寇' ? 6 : 7, x, y, e.kind === '辐甲兽' ? 72 : 58)) drawFallbackEnemy(ctx, e, x, y)
  px(ctx, x - 18, y - 48, 36, 4, '#14252a'); px(ctx, x - 17, y - 47, 34 * Math.max(0, e.health) / e.maxHealth, 2, '#e9c46e')
}

function drawSprite(ctx: CanvasRenderingContext2D, index: number, x: number, y: number, size: number) {
  const image = getCharacterSprites()
  if (!image?.complete || image.naturalWidth === 0) return false
  const cellWidth = image.naturalWidth / 4; const cellHeight = image.naturalHeight / 2
  ctx.drawImage(image, (index % 4) * cellWidth, Math.floor(index / 4) * cellHeight, cellWidth, cellHeight, x - size / 2, y - size / 2, size, size)
  return true
}

function drawFallbackCharacter(ctx: CanvasRenderingContext2D, c: DemoState['player'], x: number, y: number) { const coat = c.id === 'player' ? '#d99a5e' : '#bd6b5c'; px(ctx, x - 12, y + 10, 24, 6, 'rgba(4,13,16,.5)'); px(ctx, x - 10, y - 11, 20, 22, coat); px(ctx, x - 7, y - 24, 14, 12, '#d9a174'); px(ctx, x - 12, y - 27, 24, 5, '#26343a') }
function drawFallbackEnemy(ctx: CanvasRenderingContext2D, e: DemoState['enemies'][number], x: number, y: number) { px(ctx, x - 16, y - 10, 32, 24, e.kind === '流寇' ? '#713f45' : '#8f574e'); px(ctx, x - 9, y - 21, 18, 10, '#a55a55'); }
function drawWeather(ctx: CanvasRenderingContext2D, state: DemoState, camera: { x: number; y: number; zoom: number }, width: number, height: number) {
  const night = state.clock.minuteOfDay >= 1320 || state.clock.minuteOfDay < 360
  ctx.fillStyle = night ? 'rgba(5,11,22,.43)' : 'rgba(198,225,207,.035)'; ctx.fillRect(0, 0, width, height)
  if (night) { const x = (state.player.position.x - camera.x) * camera.zoom; const y = (state.player.position.y - camera.y) * camera.zoom; const gradient = ctx.createRadialGradient(x, y, 42 * camera.zoom, x, y, 190 * camera.zoom); gradient.addColorStop(0, 'rgba(250,213,135,.18)'); gradient.addColorStop(1, 'rgba(250,213,135,0)'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height) }
  for (let i = 0; i < 58; i++) { const x = (i * 137 + state.clock.absoluteMinutes * 1.7) % (width + 20); const y = (i * 71 + state.clock.absoluteMinutes * 2.3) % (height + 20); px(ctx, x, y, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 1 : 2, night ? 'rgba(210,231,224,.55)' : 'rgba(237,248,235,.55)') }
}
