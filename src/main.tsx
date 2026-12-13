import { applyLanguage } from './i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { getRepository } from './db'
import './index.css'

applyLanguage()

const root = document.getElementById('root')
if (!root) throw new Error('Falta el elemento #root')

// Pide al navegador que no borre los datos cuando falte espacio.
void navigator.storage.persist().catch(() => false)

createRoot(root).render(
  <StrictMode>
    <App repo={getRepository()} />
  </StrictMode>,
)
