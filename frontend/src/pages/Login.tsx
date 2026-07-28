// Login Page — split layout per DESIGN_SPEC.md
import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    // TODO: wire up auth
    await new Promise((r) => setTimeout(r, 1200))
    setLoading(false)
    setError('Invalid credentials. Please try again.')
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — animated environment (placeholder) */}
      <div className="hidden md:flex md:w-2/5 lg:w-1/2 relative bg-blueprint-ink items-center justify-center overflow-hidden animate-slide-in-left">
        {/* SVG wireframe ambient */}
        <svg
          className="absolute inset-0 w-full h-full opacity-20"
          viewBox="0 0 400 600"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {[...Array(6)].map((_, i) => {
            const cx = [80, 200, 320, 100, 300, 200][i]
            const cy = [100, 80, 120, 300, 320, 480][i]
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="8" stroke="#C9D6E3" strokeWidth="1" />
                {i > 0 && (
                  <line
                    x1={[80, 200, 320, 100, 300][i - 1]}
                    y1={[100, 80, 120, 300, 320][i - 1]}
                    x2={cx} y2={cy}
                    stroke="#A67C3D" strokeWidth="0.75" strokeDasharray="4 4"
                  />
                )}
              </g>
            )
          })}
        </svg>
        {/* Logo watermark */}
        <div className="relative z-10 text-center opacity-20">
          <p className="font-display font-bold text-blueprint-paper text-4xl uppercase tracking-widest">SCH</p>
          <p className="font-display font-bold text-blueprint-paper text-4xl uppercase tracking-widest">EMATIC</p>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 bg-blueprint-paper flex flex-col justify-center px-8 md:px-16 lg:px-24 animate-slide-in-right">
        <div className="max-w-sm w-full mx-auto">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-0.5 mb-12">
            <span className="font-display font-bold text-brass        text-base tracking-tight">SCH</span>
            <span className="font-display font-bold text-graphite-text text-base tracking-tight">EMATIC</span>
          </Link>

          <h1 className="font-display font-bold text-graphite-text text-2xl uppercase tracking-tight mb-2">
            Sign in
          </h1>
          <p className="font-body text-graphite-muted text-sm mb-10">
            Sign in to your workspace
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-8" noValidate>
            <div>
              <label htmlFor="email" className="label-mono text-graphite-muted block mb-2">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-schematic-light"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="label-mono text-graphite-muted block mb-2">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-schematic-light"
                placeholder="••••••••"
              />
            </div>

            {/* Error */}
            {error && (
              <p className="font-mono text-xs text-signal-cyan" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-brass w-full justify-center mt-2 disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign In →'}
            </button>
          </form>

          <div className="flex flex-col gap-2 mt-8">
            <Link to="/forgot-password" className="font-body text-sm text-graphite-muted hover:text-graphite-text transition-colors duration-200">
              Forgot password?
            </Link>
            <p className="font-body text-sm text-graphite-muted">
              Don't have an account?{' '}
              <Link to="/register" className="text-brass hover:text-polished-brass transition-colors duration-200">
                Create one →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
