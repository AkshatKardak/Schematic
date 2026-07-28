import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})
type FormData = z.infer<typeof schema>

export default function Register() {
  const navigate = useNavigate()
  const { setTokens, setUser } = useAuthStore()
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    try {
      const res = await api.post<{ access_token: string; refresh_token: string }>('/auth/register', data)
      setTokens(res.access_token, res.refresh_token)
      const me = await api.get<{ id: string; email: string; name: string }>('/auth/me')
      setUser(me)
      navigate('/dashboard')
    } catch (err: any) {
      setError('root', { message: err.message ?? 'Registration failed' })
    }
  }

  return (
    <div className="min-h-screen bg-blueprint-paper flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="block font-display text-xl font-semibold mb-8">
          <span className="text-brass">SCH</span><span className="text-graphite-text">EMATIC</span>
        </Link>
        <h1 className="font-display text-2xl font-bold text-graphite-text mb-1">Create account</h1>
        <p className="font-body text-sm text-graphite-muted mb-8">
          Already have an account?{' '}
          <Link to="/login" className="text-brass hover:text-polished-brass underline">Sign in</Link>
        </p>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="font-mono text-xs uppercase tracking-widest text-graphite-muted block mb-1">Name</label>
            <input
              {...register('name')}
              type="text"
              autoComplete="name"
              className="w-full bg-white border border-steel-border rounded px-3 py-2 font-body text-sm text-graphite-text focus:outline-none focus:border-brass"
            />
            {errors.name && <p className="mt-1 font-body text-xs text-oxide-red">{errors.name.message}</p>}
          </div>
          <div>
            <label className="font-mono text-xs uppercase tracking-widest text-graphite-muted block mb-1">Email</label>
            <input
              {...register('email')}
              type="email"
              autoComplete="email"
              className="w-full bg-white border border-steel-border rounded px-3 py-2 font-body text-sm text-graphite-text focus:outline-none focus:border-brass"
            />
            {errors.email && <p className="mt-1 font-body text-xs text-oxide-red">{errors.email.message}</p>}
          </div>
          <div>
            <label className="font-mono text-xs uppercase tracking-widest text-graphite-muted block mb-1">Password</label>
            <input
              {...register('password')}
              type="password"
              autoComplete="new-password"
              className="w-full bg-white border border-steel-border rounded px-3 py-2 font-body text-sm text-graphite-text focus:outline-none focus:border-brass"
            />
            {errors.password && <p className="mt-1 font-body text-xs text-oxide-red">{errors.password.message}</p>}
          </div>
          {errors.root && (
            <p className="font-body text-xs text-oxide-red border border-oxide-red/30 bg-oxide-red/5 rounded px-3 py-2">
              {errors.root.message}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full font-mono text-xs uppercase tracking-widest py-2.5 bg-brass hover:bg-polished-brass disabled:opacity-50 text-blueprint-ink rounded transition-colors"
          >
            {isSubmitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
