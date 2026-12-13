import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import './index.css'
import CallPage from './pages/CallPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import OwnerOnly from './components/OwnerOnly.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CallPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<OwnerOnly><Dashboard /></OwnerOnly>} />
        {/* Any unknown address goes to the customer page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
