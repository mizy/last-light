import React from 'react'
import { createRoot } from 'react-dom/client'
import { DemoScene } from './ui/DemoScene'
import './styles.css'

createRoot(document.getElementById('root')!).render(<React.StrictMode><DemoScene /></React.StrictMode>)
