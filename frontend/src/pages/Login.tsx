import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { gsap } from 'gsap'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'

// ─── Schema ──────────────────────────────────────────────────────────────────
const schema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})
type FormValues = z.infer<typeof schema>

// ─── Schematic animation nodes ───────────────────────────────────────────────
const NODES = [
  { cx: 120, cy: 80  }, { cx: 280, cy: 40  }, { cx: 420, cy: 100 },
  { cx: 200, cy: 180 }, { cx: 360, cy: 200 }, { cx: 80,  cy: 200 },
]
const EDGES = [[0,1],[1,2],[0,3],[3,4],[2,4],[3,5]]

export default function Login() {
  const navigate = useNavigate()
  const setTokens = useAuthStore(s => s.setTokens)
  const setUser   = useAuthStore(s => s.setUser)

  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const svgRef      = useRef<SVGSVGElement>(null)
  const formPanelRef= useRef<HTMLDivElement>(null)
  const edgeRefs    = useRef<(SVGLineElement | null)[]>([])
  const nodeRefs    = useRef<(SVGCircleElement | null)[]>([])
  const packetRef   = useRef<SVGCircleElement | null>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  // ── Entrance animation ──────────────────────────────────────────────────
  useEffect(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

    // Form panel slides in
    if (formPanelRef.current) {
      tl.fromTo(formPanelRef.current,
        { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.7 }, 0)
    }

    // Draw connector lines one by one
    EDGES.forEach((_, i) => {
      const el = edgeRefs.current[i]
      if (!el) return
      const len = 200
      gsap.set(el, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 })
      tl.to(el, { strokeDashoffset: 0, duration: 0.4, ease: 'power2.out' }, 0.2 + i * 0.1)
    })

    // Pop nodes
    NODES.forEach((_, i) => {
      const el = nodeRefs.current[i]
      if (!el) return
      gsap.set(el, { scale: 0, transformOrigin: 'center', opacity: 0 })
      tl.to(el, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)' }, 0.3 + i * 0.08)
    })

    // Idle packet loop
    if (packetRef.current) {
      gsap.set(packetRef.current, { opacity: 1 })
      const path = EDGES.map(([a]) => NODES[a])
        .concat([NODES[EDGES[EDGES.length-1][1]]])
        .map(n => `${n.cx},${n.cy}`).join(' ')
      gsap.to(packetRef.current, {
        motionPath: { path: `M ${path}`, autoRotate: false },
        duration: 4, ease: 'power1.inOut',
        repeat: -1, yoyo: true, delay: 1.2,
      })
    }
  }, [])

  // ── Submit ──────────────────────────────────────────────────────────────
  const onSubmit = async (data: FormValues) => {
    setServerError('')
    setLoading(true)
    try {
      const res = await api.post<{ access_token: string; refresh_token: string }>(
        '/auth/login', data,
      )
      setTokens(res.access_token, res.refresh_token)
      const me = await api.get<{ id: string; email: string; name: string }>('/auth/me')
      setUser(me)
      // Brass flash on success
      if (formPanelRef.current) {
        gsap.to(formPanelRef.current, {
          boxShadow: '0 0 0 2px #B08D57', duration: 0.3,
          onComplete: () => navigate('/dashboard'),
        })
      } else {
        navigate('/dashboard')
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-blueprint-ink flex">

      {/* ── Left panel: animated schematic ──────────────────────────── */}
      <div className="hidden lg:flex flex-1 relative items-center justify-center overflow-hidden border-r border-chalk-line/10">
        {/* Grid background */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(201,214,227,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(201,214,227,0.05) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Corner tick marks */}
        {['top-8 left-8', 'top-8 right-8', 'bottom-8 left-8', 'bottom-8 right-8'].map(pos => (
          <div key={pos} className={`absolute ${pos}`}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M 0 10 L 0 0 L 10 0" stroke="#B08D57" strokeWidth="1.5" opacity="0.5" />
            </svg>
          </div>
        ))}

        {/* Product copy */}
        <div className="relative z-10 px-12 text-center max-w-sm">
          <p className="section-label mb-4">Welcome back</p>
          <h2 className="font-display font-bold text-blueprint-paper text-3xl uppercase tracking-tight mb-4">
            Your flows are waiting.
          </h2>
          <p className="body-dark text-sm">
            Scroll-driven 3D explainers for every product story.
            Build in minutes, share with one link.
          </p>
        </div>

        {/* Animated SVG */}
        <svg
          ref={svgRef}
          viewBox="0 0 500 260"
          className="absolute bottom-12 left-1/2 -translate-x-1/2 w-4/5 opacity-70"
          style={{ overflow: 'visible' }}
        >
          {EDGES.map(([a, b], i) => (
            <line
              key={i}
              ref={el => { edgeRefs.current[i] = el }}
              x1={NODES[a].cx} y1={NODES[a].cy}
              x2={NODES[b].cx} y2={NODES[b].cy}
              stroke="#C9D6E3" strokeWidth="1.5" opacity="0"
            />
          ))}
          {NODES.map((n, i) => (
            <circle
              key={i}
              ref={el => { nodeRefs.current[i] = el }}
              cx={n.cx} cy={n.cy} r="9"
              fill="#0E2238" stroke="#B08D57" strokeWidth="1.5"
              opacity="0"
            />
          ))}
          <circle ref={packetRef} r="5" fill="#B08D57" opacity="0" />
        </svg>

        {/* Coordinate watermark */}
        <p className="absolute bottom-4 right-6 label-mono opacity-30">AUTH / 01.IDENTIFY</p>
      </div>

      {/* ── Right panel: form ────────────────────────────────────────── */}
      <div className="flex-1 lg:max-w-lg flex items-center justify-center px-8 py-16">
        <div ref={formPanelRef} className="w-full max-w-sm opacity-0">

          {/* Logo */}
          <Link to="/" className="inline-block mb-10">
            <span className="font-display font-bold text-brass text-2xl tracking-widest uppercase">
              SCHEMATIC
            </span>
          </Link>

          <p className="label-mono mb-2">Authentication / 01</p>
          <h1 className="font-display font-bold text-blueprint-paper text-3xl uppercase tracking-tight mb-1">
            Sign in
          </h1>
          <p className="body-dark text-sm mb-10">
            Don't have an account?{' '}
            <Link to="/register" className="text-brass hover:text-polished-brass transition-colors underline underline-offset-4">
              Create one free
            </Link>
          </p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-8">

            {/* Email */}
            <div>
              <label className="label-mono block mb-2">Email address</label>
              <input
                type="email"
                className="input-schematic"
                placeholder="you@company.com"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && (
                <p className="font-mono text-xs text-oxide-red mt-2">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="label-mono">Password</label>
                <a href="#" className="font-mono text-xs text-chalk-line/40 hover:text-chalk-line transition-colors">
                  Forgot?
                </a>
              </div>
              <input
                type="password"
                className="input-schematic"
                placeholder="••••••••"
                autoComplete="current-password"
                {...register('password')}
              />
              {errors.password && (
                <p className="font-mono text-xs text-oxide-red mt-2">{errors.password.message}</p>
              )}
            </div>

            {/* Server error */}
            {serverError && (
              <p className="font-mono text-xs text-oxide-red border border-oxide-red/30 rounded-sm px-3 py-2">
                {serverError}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-brass w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 border border-blueprint-ink/40 border-t-blueprint-ink rounded-full animate-spin" />
                  Authenticating…
                </span>
              ) : 'Sign in →'}
            </button>
          </form>

          {/* Coordinate tag */}
          <p className="label-mono mt-12 opacity-30">SCHEMATIC / BUILD 2026</p>
        </div>
      </div>
    </div>
  )
}
