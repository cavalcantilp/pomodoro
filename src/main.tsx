import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { AppProvider } from './state/AppContext.tsx'
import { isNativeApp } from './lib/native.ts'
import './styles/global.css'

// Hors ligne sur le web. L'APK embarque déjà ses fichiers : un service worker y
// servirait encore les anciens après une mise à jour.
if (import.meta.env.PROD && !isNativeApp && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}

const container = document.getElementById('root')
if (!container) throw new Error('#root introuvable')

createRoot(container).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
