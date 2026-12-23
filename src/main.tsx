import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const GameScene = lazy(() => import('./ui/GameScene').then(module => ({ default: module.GameScene })))

createRoot(document.getElementById('root')!).render(<React.StrictMode><Suspense fallback={<main className="app-loading" role="status">正在点亮 Last Light…</main>}><GameScene /></Suspense></React.StrictMode>)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(() => navigator.serviceWorker.ready).then(registration => {
      const urls = performance.getEntriesByType('resource').map(entry => new URL(entry.name, window.location.href).href).filter(url => url.startsWith(window.location.origin))
      registration.active?.postMessage({ type: 'CACHE_RESOURCES', urls })
    }).catch(() => undefined)
  })
}
