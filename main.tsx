import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import AuthGateway from './AuthGateway'
import AuthPage from './AuthPage'
import './styles.css'

const path = window.location.pathname.replace(/\/$/, '') || '/'
const page = path === '/auth'
  ? <AuthGateway />
  : path === '/login'
    ? <AuthPage initialMode="login" />
    : path === '/register'
      ? <AuthPage initialMode="register" />
      : <App />

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {page}
  </StrictMode>,
)
