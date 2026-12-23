import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const GameScene = lazy(() => import('./ui/GameScene').then(module => ({ default: module.GameScene })))

// Keep the recovery UI in the initial chunk, including its styles.
class EntryBoundary extends React.Component<React.PropsWithChildren> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed) return this.props.children
    return <main className="app-loading" role="alert">
      <section className="entry-retry">
        <h1>雪停之前</h1>
        <p>游戏入口未能加载。请联网后重试。</p>
        <button onClick={()=>location.reload()}>重新载入</button>
      </section>
    </main>
  }
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <EntryBoundary>
      <Suspense fallback={<main className="app-loading" role="status">正在点亮 Last Light…</main>}>
        <GameScene />
      </Suspense>
    </EntryBoundary>
  </React.StrictMode>
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
    .catch(error => console.warn('离线缓存注册失败', error))
}
