import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/lora/cyrillic-400.css'
import '@fontsource/lora/cyrillic-600.css'
import '@fontsource/lora/latin-400.css'
import '@fontsource/lora/latin-600.css'
import './index.css'
import App from './App.tsx'
import { applyZoom } from './lib/zoom'

applyZoom()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
