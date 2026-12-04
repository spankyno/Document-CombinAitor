import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

const stored = localStorage.getItem('document-combinaitor-storage')
if (stored) {
  try {
    const parsed = JSON.parse(stored)
    if (parsed?.state?.darkMode) document.documentElement.classList.add('dark')
  } catch {}
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Check for updates periodically
        setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000)
      })
      .catch(() => {})
  })
}
