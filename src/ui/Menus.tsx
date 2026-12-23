import { controls } from './controls'
import type { GameSettings } from '../settings'
import { weather, type GameState, type ChoiceId } from '../domain'
export function SettingsPanel({ settings, onChange, onClose }: { settings: GameSettings; onChange: (settings: GameSettings) => void; onClose: () => void }) {
  return <div className="settings-backdrop"><section className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title"><h2 id="settings-title">设置</h2><label><input type="checkbox" checked={settings.reducedMotion} onChange={event => onChange({ ...settings, reducedMotion: event.target.checked })} /> 减少动效</label><label><input type="checkbox" checked={settings.highContrast} onChange={event => onChange({ ...settings, highContrast: event.target.checked })} /> 高对比度界面</label><label><input type="checkbox" checked={settings.showWorldLabels} onChange={event => onChange({ ...settings, showWorldLabels: event.target.checked })} /> 显示场景标签</label>
    <label>音量 <input type="range" min="0" max="100" step="5" value={settings.volume} onChange={e=>onChange({...settings,volume:e.target.valueAsNumber})} />
      <output>{settings.volume ? settings.volume+'%' : '静音'}</output></label>
    <label>画质 <select value={settings.quality} onChange={e=>onChange({...settings,quality:e.target.value as GameSettings['quality']})}>
      <option value="auto">自动适配</option><option value="low">省电</option><option value="high">精细</option>
    </select></label>
    <small>省电模式降低分辨率、飘雪密度和阴影开销。音量调至零可静音。</small>
    <button className="settings-close"  onClick={onClose}>关闭</button></section></div>
}

export function EventPanel({ state, onChoose, status, touch }: {
  state: GameState; onChoose: (choiceId: ChoiceId) => void; status:string; touch:boolean
}) {
  const event = state.currentEvent
  if (!event) return null
  return <div className="event-backdrop">
    <section className="event-panel" data-event={event.id} role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className="event-heading">
        <span className="hud-kicker">事件 · {event.speaker ?? '城区记录'}　{weather(state)}</span>
        {status && <span className="status" role="status">{status}</span>}
      </div>
      <h2 id="event-title">{event.title}</h2>
      {event.id==='slice.summary'?<div className="chapter-lines">
        {event.body.split('\n').map((line,i)=><div key={i}>{line}</div>)}
      </div>:<p>{controls(event.body,touch)}</p>}
      <div className="event-choices">{event.choices.map(choice =>
        <button key={choice.id} disabled={choice.disabled} onClick={() => onChoose(choice.id)}>
          <strong>{choice.label}</strong><small>{controls(choice.detail,touch)}</small>
        </button>)}</div>
    </section>
  </div>
}

export function DefeatPanel({ district, onLoad, onRetreat }: { district:boolean; onLoad: () => void; onRetreat: () => void }) {
  return <div className="event-backdrop"><section className="event-panel" role="dialog" aria-modal="true" aria-labelledby="defeat-title"><span className="hud-kicker">{district ? '街区遇险' : '远征失败'}</span><h2 id="defeat-title">主角失去行动能力</h2><p>读取最近存档，或撤回地堡安全点。</p><div className="event-choices"><button onClick={onLoad}><strong>读取存档</strong><small>读取主存档或有效备份</small></button><button onClick={onRetreat}><strong>{district ? '撤回地堡' : '结束远征'}</strong><small>{district ? '丢下背包，耗时 60 分钟' : '确认丢失随身物资和战利品 · 3 小时 · 负伤撤回地堡'}</small></button></div></section></div>
}
