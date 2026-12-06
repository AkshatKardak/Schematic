import { Link } from 'react-router-dom'
import { AUTH_BRAND, AUTH_COPY, type AuthVariant } from './authCopy'

export default function AuthFallback({
  variant,
  compact = false,
}: {
  variant: AuthVariant
  compact?: boolean
}) {
  const copy = AUTH_COPY[variant]

  if (compact) {
    return (
      <div className="relative overflow-hidden border-b border-chalk-line/15 bg-gradient-to-br from-[#0E2238] via-[#091726] to-[#050C16] px-6 py-5">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(201,214,227,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(201,214,227,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              className="font-heading text-lg font-extrabold tracking-widest text-brass uppercase"
            >
              {AUTH_BRAND.name}
            </Link>
            <span className="font-mono text-[11px] uppercase tracking-wider text-signal-cyan">
              {copy.eyebrow}
            </span>
          </div>
          <h1 className="mt-2 font-display text-xl font-bold leading-snug text-blueprint-paper">
            {copy.headline}
          </h1>
        </div>
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-gradient-to-br from-[#0E2238] via-[#081524] to-[#050C16]"
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(201,214,227,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(201,214,227,0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div className="absolute -left-20 top-1/4 h-72 w-72 rounded-full bg-brass/10 blur-3xl" />
      <div className="absolute right-10 bottom-1/4 h-72 w-72 rounded-full bg-signal-cyan/10 blur-3xl" />
    </div>
  )
}
