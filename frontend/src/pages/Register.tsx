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
  name:            z.string().min(2, 'Name must be at least 2 characters'),
  email:           z.string().email('Enter a valid email'),
  password:        z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})
type FormValues = z.infer<typeof schema>

const STEPS = [
  { label: '01', name: 'Identity',  fields: ['name', 'email'] as const },
  { label: '02', name: 'Security',  fields: ['password', 'confirmPassword'] as const },
  { label: '03', name: 'Launch',    fields: [] as const },
]

// Blueprint nodes for the right-panel animation
const NODES = [
  { cx: 80,  cy: 60  }, { cx: 240, cy: 30  }, { cx: 400, cy: 80  },
  { cx: 160, cy: 160 }, { cx: 320, cy: 170 }, { cx: 80,  cy: 220 }, { cx: 420, cy: 200 },
]
const EDGES = [[0,1],[1,2],[0,3],[3,4],[2,4],[3,5],[4,6]]

export default function Register() {
  const navigate   = useNavigate()
  const setTokens  = useAuthStore(s => s.setTokens)
  const setUser    = useAuthStore(s => s.setUser)

  const [step, setStep]           = useState(0)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading]     = useState(false)

  const formPanelRef = useRef<HTMLDivElement>(null)
  const progressRefs = useRef<(HTMLDivElement | null)[]>([])
  const edgeRefs     = useRef<(SVGLineElement | null)[]>([])
  const nodeRefs     = useRef<(SVGCircleElement | null)[]>([])
  const packetRef    = useRef<SVGCircleElement | null>(null)

  const {
    register, handleSubmit, trigger, getValues,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: 'onBlur' })

  // ── Entrance animation ──────────────────────────────────────────────────
  useEffect(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
    if (formPanelRef.current) {
      tl.fromTo(formPanelRef.current,
        { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.7 }, 0)
    }
    EDGES.forEach((_, i) => {
      const el = edgeRefs.current[i]
      if (!el) return
      gsap.set(el, { strokeDasharray: 220, strokeDashoffset: 220, opacity: 1 })
      tl.to(el, { strokeDashoffset: 0, duration: 0.4 }, 0.2 + i * 0.09)
    })
    NODES.forEach((_, i) => {
      const el = nodeRefs.current[i]
      if (!el) return
      gsap.set(el, { scale: 0, transformOrigin: 'center', opacity: 0 })
      tl.to(el, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)' }, 0.3 + i * 0.07)
    })
    if (packetRef.current) {
      gsap.set(packetRef.current, { opacity: 1 })
      const pts = NODES.map(n => `${n.cx},${n.cy}`).join(' ')
      gsap.to(packetRef.current, {
        motionPath: { path: `M ${pts}`, autoRotate: false },
        duration: 5, ease: 'power1.inOut', repeat: -1, yoyo: true, delay: 1.5,
      })
    }
  }, [])

  // ── Animate progress bar on step change ────────────────────────────────
  useEffect(() => {
    progressRefs.current.forEach((el, i) => {
      if (!el) return
      gsap.to(el, {
        backgroundColor: i <= step ? '#B08D57' : 'rgba(201,214,227,0.2)',
        duration: 0.3, ease: 'power2.out',
      })
    })
  }, [step])

  // ── Step advance ────────────────────────────────────────────────────────
  const nextStep = async () => {
    const fieldsToValidate = STEPS[step].fields
    if (fieldsToValidate.length > 0) {
      const valid = await trigger(fieldsToValidate)
      if (!valid) return
    }
    setStep(s => Math.min(s + 1, STEPS.length - 1))
  }

  // ── Final submit ────────────────────────────────────────────────────────
  const onSubmit = async (_data: FormValues) => {
    setServerError('')
    setLoading(true)
    const { name, email, password } = getValues()
    try {
      await api.post('/auth/register', { name, email, password })
      const res = await api.post<{ access_token: string; refresh_token: string }>(
        '/auth/login', { email, password },
      )
      setTokens(res.access_token, res.refresh_token)
      const me = await api.get<{ id: string; email: string; name: string }>('/auth/me')
      setUser(me)
      if (formPanelRef.current) {
        gsap.to(formPanelRef.current, {
          boxShadow: '0 0 0 2px #B08D57', duration: 0.4,
          onComplete: () => navigate('/dashboard'),
        })
      } else navigate('/dashboard')
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Registration failed')
      setStep(0)
    } finally {
      setLoading(false)
    }
  }

  // ── Field visibility by step ────────────────────────────────────────────
  const visible = (field: string) =>
    STEPS[step].fields.includes(field as never) || step >= STEPS.findIndex(s => s.fields.includes(field as never))

  return (
    <div className="min-h-screen bg-blueprint-ink flex">

      {/* ── Left panel: animated schematic ──────────────────────────── */}
      <div className="hidden lg:flex flex-1 relative items-center justify-center overflow-hidden border-r border-chalk-line/10">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(201,214,227,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(201,214,227,0.05) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {['top-8 left-8','top-8 right-8','bottom-8 left-8','bottom-8 right-8'].map(pos => (
          <div key={pos} className={`absolute ${pos}`}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M 0 10 L 0 0 L 10 0" stroke="#B08D57" strokeWidth="1.5" opacity="0.5" />
            </svg>
          </div>
        ))}
        <div className="relative z-10 px-12 text-center max-w-sm">
          <p className="section-label mb-4">Create account</p>
          <h2 className="font-display font-bold text-blueprint-paper text-3xl uppercase tracking-tight mb-4">
            Three steps to your first explainer.
          </h2>
          <p className="body-dark text-sm">
            No credit card required. Your first three explainers are free, forever.
          </p>
        </div>
        <svg
          viewBox="0 0 500 270"
          className="absolute bottom-10 left-1/2 -translate-x-1/2 w-4/5 opacity-60"
          style={{ overflow: 'visible' }}
        >
          {EDGES.map(([a, b], i) => (
            <line key={i} ref={el => { edgeRefs.current[i] = el }}
              x1={NODES[a].cx} y1={NODES[a].cy}
              x2={NODES[b].cx} y2={NODES[b].cy}
              stroke="#C9D6E3" strokeWidth="1.5" opacity="0" />
          ))}
          {NODES.map((n, i) => (
            <circle key={i} ref={el => { nodeRefs.current[i] = el }}
              cx={n.cx} cy={n.cy} r="9"
              fill="#0E2238" stroke="#B08D57" strokeWidth="1.5" opacity="0" />
          ))}
          <circle ref={packetRef} r="5" fill="#B08D57" opacity="0" />
        </svg>
        <p className="absolute bottom-4 right-6 label-mono opacity-30">AUTH / 02.REGISTER</p>
      </div>

      {/* ── Right panel: step form ───────────────────────────────────── */}
      <div className="flex-1 lg:max-w-lg flex items-center justify-center px-8 py-16">
        <div ref={formPanelRef} className="w-full max-w-sm opacity-0">

          <Link to="/" className="inline-block mb-10">
            <span className="font-display font-bold text-brass text-2xl tracking-widest uppercase">SCHEMATIC</span>
          </Link>

          {/* Step progress indicator */}
          <div className="flex items-center gap-3 mb-8">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-1">
                  <div
                    ref={el => { progressRefs.current[i] = el }}
                    className="w-6 h-6 rounded-sm flex items-center justify-center transition-colors"
                    style={{ backgroundColor: i <= step ? '#B08D57' : 'rgba(201,214,227,0.15)' }}
                  >
                    <span className="font-mono text-xs text-blueprint-ink font-bold">{s.label}</span>
                  </div>
                  <span className="font-mono text-[10px] text-chalk-line/40 uppercase tracking-wider">{s.name}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="h-px w-8 bg-chalk-line/15 mb-4" />
                )}
              </div>
            ))}
          </div>

          <p className="label-mono mb-2">Step {STEPS[step].label} of 03</p>
          <h1 className="font-display font-bold text-blueprint-paper text-3xl uppercase tracking-tight mb-1">
            {STEPS[step].name}
          </h1>
          <p className="body-dark text-sm mb-10">
            {step === 0 && 'Tell us who you are.'}
            {step === 1 && 'Set a strong password.'}
            {step === 2 && 'You\'re all set — create your first explainer.'}
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-8"
          >
            {/* Step 0 — Identity */}
            {step === 0 && (
              <>
                <div>
                  <label className="label-mono block mb-2">Full name</label>
                  <input type="text" className="input-schematic"
                    placeholder="Akshat Kardak" autoComplete="name"
                    {...register('name')} />
                  {errors.name && (
                    <p className="font-mono text-xs text-oxide-red mt-2">{errors.name.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-mono block mb-2">Email address</label>
                  <input type="email" className="input-schematic"
                    placeholder="you@company.com" autoComplete="email"
                    {...register('email')} />
                  {errors.email && (
                    <p className="font-mono text-xs text-oxide-red mt-2">{errors.email.message}</p>
                  )}
                </div>
              </>
            )}

            {/* Step 1 — Security */}
            {step === 1 && (
              <>
                <div>
                  <label className="label-mono block mb-2">Password</label>
                  <input type="password" className="input-schematic"
                    placeholder="Min. 8 characters" autoComplete="new-password"
                    {...register('password')} />
                  {errors.password && (
                    <p className="font-mono text-xs text-oxide-red mt-2">{errors.password.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-mono block mb-2">Confirm password</label>
                  <input type="password" className="input-schematic"
                    placeholder="Repeat password" autoComplete="new-password"
                    {...register('confirmPassword')} />
                  {errors.confirmPassword && (
                    <p className="font-mono text-xs text-oxide-red mt-2">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </>
            )}

            {/* Step 2 — Launch */}
            {step === 2 && (
              <div className="border border-chalk-line/15 rounded-sm p-5">
                <p className="label-mono mb-3">Account summary</p>
                <div className="flex flex-col gap-2">
                  <p className="font-mono text-xs text-chalk-line/60">
                    <span className="text-chalk-line/30">NAME </span>{getValues('name')}
                  </p>
                  <p className="font-mono text-xs text-chalk-line/60">
                    <span className="text-chalk-line/30">EMAIL </span>{getValues('email')}
                  </p>
                  <p className="font-mono text-xs text-chalk-line/60">
                    <span className="text-chalk-line/30">PLAN </span>Starter (free)
                  </p>
                </div>
              </div>
            )}

            {serverError && (
              <p className="font-mono text-xs text-oxide-red border border-oxide-red/30 rounded-sm px-3 py-2">
                {serverError}
              </p>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center gap-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(s => s - 1)}
                  className="btn-ghost flex-1 justify-center !py-2.5"
                >
                  ← Back
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="btn-brass flex-1 justify-center"
                >
                  Continue →
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-brass flex-1 justify-center disabled:opacity-50"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-3 h-3 border border-blueprint-ink/40 border-t-blueprint-ink rounded-full animate-spin" />
                      Creating account…
                    </span>
                  ) : 'Launch Schematic →'}
                </button>
              )}
            </div>
          </form>

          <p className="body-dark text-xs mt-8">
            Already have an account?{' '}
            <Link to="/login" className="text-brass hover:text-polished-brass transition-colors underline underline-offset-4">
              Sign in
            </Link>
          </p>

          <p className="label-mono mt-10 opacity-30">SCHEMATIC / BUILD 2026</p>
        </div>
      </div>
    </div>
  )
}
