import React from 'react'
import { createRoot } from 'react-dom/client'
import { DemoScene } from './ui/DemoScene'
import './styles.css'

createRoot(document.getElementById('root')!).render(<React.StrictMode><DemoScene /></React.StrictMode>)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(() => navigator.serviceWorker.ready).then(registration => {
      const urls = performance.getEntriesByType('resource').map(entry => new URL(entry.name, window.location.href).href).filter(url => url.startsWith(window.location.origin))
      registration.active?.postMessage({ type: 'CACHE_RESOURCES', urls })
    }).catch(() => undefined)
  })
}
