import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const GameScene = lazy(() => import('./ui/GameScene').then(module => ({ default: module.GameScene })))

createRoot(document.getElementById('root')!).render(<React.StrictMode><Suspense fallback={<main className="app-loading" role="status">正在点亮 Last Light…</main>}><GameScene /></Suspense></React.StrictMode>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
    .catch(error => console.warn('离线缓存注册失败', error))
}
