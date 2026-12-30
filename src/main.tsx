import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import './estilo.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './instalar'

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
