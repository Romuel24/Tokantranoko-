import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { ensureDefaults } from './db'
import { Capacitor } from '@capacitor/core'


async function cleanupOldDevServiceWorkers() {
  if (import.meta.env.PROD) return
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((registration) => registration.unregister()))
    } catch (error) {
      console.warn('Nettoyage des anciens service workers impossible :', error)
    }
  }
  if ('caches' in window) {
    try {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key.startsWith('tokantranoko-')).map((key) => caches.delete(key)))
    } catch (error) {
      console.warn('Nettoyage des anciens caches impossible :', error)
    }
  }
}

function registerServiceWorker() {
  if (!import.meta.env.PROD || Capacitor.isNativePlatform() || !('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('Service worker non enregistré :', error)
    })
  })
}

async function startApp() {
  const rootElement = document.getElementById('root')
  if (!rootElement) throw new Error('Élément #root introuvable.')

  try {
    await cleanupOldDevServiceWorkers()
    await ensureDefaults()
  } catch (error) {
    console.error('Initialisation de la base impossible :', error)
    rootElement.innerHTML = '<main style="font-family:system-ui;padding:24px"><h1>Tokantranoko</h1><p>Impossible d’ouvrir la base locale. Fermez puis rouvrez l’application. Si le problème continue, vérifiez que le stockage du navigateur n’est pas bloqué.</p></main>'
    return
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  )

  registerServiceWorker()
}

void startApp()
