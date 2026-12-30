import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Notice from './components/Notice.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { installCalculator } from './lib/calc.js'

installCalculator()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Notice />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
