import { Canvas } from '@react-three/fiber'
import { OrbitControls, Sky } from '@react-three/drei'
import { useState } from 'react'
import { initialSettlement, helpScout, prepareAid, type SettlementState } from '../domain/settlement'
import { CampKit } from '../assets/campKit'

export function SettlementScene() {
  const [state, setState] = useState<SettlementState>(initialSettlement)
  const joined = state.npcStatus === '已加入'
  return <main className="app-shell">
    <section className="scene-panel"><div className="scene-heading"><span className="eyebrow">DAY 04 · THE LONG NIGHT</span><h1>余烬营地</h1><p>风暴后的第四天，远处有人举起了白布。</p></div>
      <Canvas shadows camera={{ position: [8, 6, 9], fov: 42 }}><color attach="background" args={['#0d1920']} /><Sky sunPosition={[3, 4, -2]} turbidity={10} rayleigh={2} /><ambientLight intensity={0.6} /><directionalLight position={[4, 8, 2]} intensity={2} castShadow /><CampKit joined={joined} medicalReady={state.medicalReady} /><OrbitControls enablePan={false} minDistance={7} maxDistance={15} target={[0, .5, 0]} /></Canvas>
    </section>
    <aside className="command-panel"><div className="brand"><span className="brand-mark">✦</span><span>LAST LIGHT</span></div><div className="chapter"><span>章节一</span><strong>白布来客</strong></div>
      <div className="card"><div className="card-label">来客</div><h2>伊芙 · 旧水站队</h2><p>她带着两名伤员来到营地边缘。主角曾在暴雪里救过她，她愿意以契约和余生偿还这份恩情。</p><div className="status-row"><span className="status-dot" />{joined ? '已加入营地' : state.medicalReady ? '床位已准备，等待接纳' : '等待你的决定'}</div>{joined ? <button onClick={() => setState(initialSettlement)}>撤销演示状态</button> : <><button onClick={() => setState(s => prepareAid(s))}>{state.medicalReady ? '医疗床位已准备' : '准备医疗床位 · 物资 -4 / 药品 -1'}</button><button className="secondary-action" onClick={() => setState(s => helpScout(s))}>接纳她们进入营地</button></>}</div>
      <div className="metrics"><Metric label="物资" value={state.supplies} unit="箱" /><Metric label="药品" value={state.medicine} unit="份" /><Metric label="士气" value={state.morale} unit="%" /></div>
      <div className="hint"><span>契约关系</span><p>{state.relationship?.obligation ?? '加入前必须先产生可追溯的救援、协助、投靠或合并关系。'}</p></div>
    </aside>
  </main>
}
function Metric({ label, value, unit }: { label: string; value: number; unit: string }) { return <div><span>{label}</span><strong>{value}<small>{unit}</small></strong></div> }
