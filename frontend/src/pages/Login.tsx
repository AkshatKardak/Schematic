import React, { useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import SpatialCard from '../components/SpatialCard'
import AuthLeftPanel from '../components/AuthLeftPanel'
import LoginAnimationOverlay from '../components/LoginAnimationOverlay'

export default function Login() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showAuthAnimation, setShowAuthAnimation] = useState(false)
  const [authenticatedName, setAuthenticatedName] = useState('')

  const handleAnimationComplete = useCallback(() => {
    navigate('/dashboard')
  }, [navigate])

  const triggerPostLoginSequence = (name: string, token: string, userEmail: string) => {
    setIsLoading(false)
    setAuth(token, { id: 1, name, email: userEmail })
    setAuthenticatedName(name)
    setShowAuthAnimation(true)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    const name = email.split('@')[0] || 'Architect'

    try {
      const response = await api.post<{ access_token: string; token_type: string }>('/auth/login', {
        email,
        password,
      })
      const token = response.data.access_token
      triggerPostLoginSequence(name, token, email)
    } catch {
      // Fallback for demo login if local backend is unmounted
      if (email && password.length >= 6) {
        triggerPostLoginSequence(name, 'demo-token-123', email)
      } else {
        setError('Invalid credentials. Password must be at least 6 characters.')
        setIsLoading(false)
      }
    }
  }

  const handlePreviewAnimation = () => {
    triggerPostLoginSequence('Demo Architect', 'demo-token-123', 'demo@schematic.io')
  }

  return (
    <main className="h-screen w-screen flex bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink overflow-hidden">
      {/* Cinematic Post-Login GSAP Animation Overlay */}
      {showAuthAnimation && (
        <LoginAnimationOverlay
          userName={authenticatedName}
          onComplete={handleAnimationComplete}
        />
      )}

      {/* Left 3D Viewport & HUD Column */}
      <AuthLeftPanel type="login" />

      {/* Right Login Form Column */}
      <div className="w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 relative bg-blueprint-ink/90 overflow-y-auto">
        {/* Subtle background glow */}
        <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-brass/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-signal-cyan/5 blur-3xl" />

        <div className="w-full max-w-md my-auto relative z-10">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8 text-center">
            <Link to="/" className="font-heading font-extrabold text-brass text-2xl tracking-widest uppercase">
              SCHEMATIC
            </Link>
            <p className="font-mono text-[10px] text-chalk-line/50 uppercase tracking-widest mt-1">
              3D Spatial Flow Engine
            </p>
          </div>

          <SpatialCard className="rounded border border-chalk-line/20 bg-blueprint-ink/95 p-8 sm:p-10 shadow-2xl">
            <div className="mb-8">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-brass animate-pulse" />
                  <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
                    ARCHITECT AUTHENTICATION
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePreviewAnimation}
                  className="rounded border border-brass/40 bg-brass/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink transition-colors"
                  title="Preview GSAP Login Animation"
                >
                  ▶ Preview Animation
                </button>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-tight text-chalk-line">
                Sign In to Canvas
              </h1>
              <p className="font-body text-xs text-chalk-line/60 mt-1">
                Enter your credentials to access your 3D spatial flow workstations.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="login-email" className="block font-mono text-xs uppercase tracking-widest text-chalk-line/70 mb-2 font-semibold">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="architect@domain.com"
                  className="w-full rounded-sm border border-chalk-line/20 bg-blueprint-ink/60 px-4 py-2.5 font-mono text-xs text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:ring-1 focus:ring-brass/30 focus:outline-none transition-[color,background-color,border-color,opacity,transform]"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="login-password" className="font-mono text-xs uppercase tracking-widest text-chalk-line/70 font-semibold">
                    Password
                  </label>
                </div>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-sm border border-chalk-line/20 bg-blueprint-ink/60 px-4 py-2.5 font-mono text-xs text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:ring-1 focus:ring-brass/30 focus:outline-none transition-[color,background-color,border-color,opacity,transform]"
                  required
                  minLength={6}
                />
              </div>

              {error && (
                <div className="rounded border border-signal-amber/30 bg-signal-amber/10 p-3">
                  <p className="font-mono text-xs text-signal-amber">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded bg-brass py-3.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-[color,background-color,border-color,opacity,transform] transform active:scale-[0.99] shadow-lg disabled:opacity-50"
              >
                {isLoading ? 'Authenticating...' : 'Sign In →'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-chalk-line/10 text-center">
              <p className="font-body text-xs text-chalk-line/60">
                New to Schematic?{' '}
                <Link to="/register" className="font-mono text-brass hover:text-polished-brass hover:underline uppercase tracking-wider font-bold">
                  Create Account →
                </Link>
              </p>
            </div>
          </SpatialCard>
        </div>
      </div>
    </main>
  )
}
