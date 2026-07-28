import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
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
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/projects/:id/edit" element={<ProtectedRoute><SceneBuilder /></ProtectedRoute>} />
      <Route path="/projects/:id/analytics" element={<ProtectedRoute><AnalyticsDashboard /></ProtectedRoute>} />
      <Route path="/p/:shareSlug" element={<Viewer />} />
      <Route path="/p/:shareSlug/present" element={<PresentationMode />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
