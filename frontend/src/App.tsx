import { useAuth } from '@clerk/clerk-react'
import AuthTokenBridge from './components/AuthTokenBridge'
import { lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import Landing from './pages/Landing'
import CommandPalette from './components/CommandPalette'
import ToastContainer from './components/ToastContainer'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Examples = lazy(() => import('./pages/Examples'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Templates = lazy(() => import('./pages/Templates'))
const SceneBuilder = lazy(() => import('./pages/SceneBuilder'))
const AIGenerateWorkspace = lazy(() => import('./pages/AIGenerateWorkspace'))
const VersionTimelinePage = lazy(() => import('./pages/VersionTimelinePage'))
const SimulationLabPage = lazy(() => import('./pages/SimulationLabPage'))
const Viewer = lazy(() => import('./pages/Viewer'))
const PresentationMode = lazy(() => import('./pages/PresentationMode'))
const AnalyticsDashboard = lazy(() => import('./pages/AnalyticsDashboard'))

function ProtectedRoute({ children }: { children: ReactNode }) {
  try {
    const { isLoaded, isSignedIn } = useAuth()
    const fallbackToken = useAuthStore((s) => s.accessToken)
    if (!isLoaded) return <RouteFallback />
    if (!isSignedIn && !fallbackToken) return <Navigate to="/login" replace />
  } catch {
    const token = useAuthStore.getState().accessToken
    if (!token) return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function RouteFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-blueprint-ink px-6" role="status" aria-live="polite">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-chalk-line/65">Loading workspace…</p>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <AuthTokenBridge />
      <Routes>
      {/* Public marketing */}
      <Route path="/"           element={<Landing />} />
      <Route path="/templates"  element={<Templates />} />
      <Route path="/examples"   element={<Examples />} />

      {/* Auth */}
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected App Workspace Views */}
      <Route path="/dashboard"
        element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

      <Route path="/projects/:id/edit"
        element={<ProtectedRoute><SceneBuilder /></ProtectedRoute>} />

      <Route path="/projects/:id/builder"
        element={<ProtectedRoute><SceneBuilder /></ProtectedRoute>} />

      <Route path="/projects/:id/generate"
        element={<ProtectedRoute><AIGenerateWorkspace /></ProtectedRoute>} />

      <Route path="/projects/:id/versions"
        element={<ProtectedRoute><VersionTimelinePage /></ProtectedRoute>} />

      <Route path="/projects/:id/simulate"
        element={<ProtectedRoute><SimulationLabPage /></ProtectedRoute>} />

      <Route path="/projects/:id/analytics"
        element={<ProtectedRoute><AnalyticsDashboard /></ProtectedRoute>} />

      <Route path="/projects/:id/assets"
        element={<ProtectedRoute><SceneBuilder /></ProtectedRoute>} />

      <Route path="/projects/:id/settings"
        element={<ProtectedRoute><SceneBuilder /></ProtectedRoute>} />

      {/* Public viewer — no auth needed for share links */}
      <Route path="/p/:shareSlug"         element={<Viewer />} />
      <Route path="/p/:shareSlug/present" element={<PresentationMode />} />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <CommandPalette />
      <ToastContainer />
    </Suspense>
  )
}
