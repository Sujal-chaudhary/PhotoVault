// base.css provides the dark theme tokens and reset; gallery.css styles the app
import './assets/base.css'
import './styles/gallery.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './context/AuthContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* AuthProvider sits above App so App itself can call useAuth() */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
)
