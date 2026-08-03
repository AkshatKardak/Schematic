import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Templates from './pages/Templates'
import Examples from './pages/Examples'
import Pricing from './pages/Pricing'
import Dashboard from './pages/Dashboard'
import SceneBuilder from './pages/SceneBuilder'
import Viewer from './pages/Viewer'
import PresentationMode from './pages/PresentationMode'
import AnalyticsDashboard from './pages/AnalyticsDashboard'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.accessToken)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      {/* Public marketing */}
      <Route path="/"           element={<Landing />} />
      <Route path="/templates"  element={<Templates />} />
      <Route path="/examples"   element={<Examples />} />
      <Route path="/pricing"    element={<Pricing />} />

      {/* Auth */}
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected app */}
      <Route path="/dashboard"
        element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/projects/:id/edit"
        element={<ProtectedRoute><SceneBuilder /></ProtectedRoute>} />
      <Route path="/projects/:id/analytics"
        element={<ProtectedRoute><AnalyticsDashboard /></ProtectedRoute>} />

      {/* Public viewer — no auth needed for share links */}
      <Route path="/p/:shareSlug"         element={<Viewer />} />
      <Route path="/p/:shareSlug/present" element={<PresentationMode />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
