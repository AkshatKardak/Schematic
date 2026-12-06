import React, { Component, Suspense, lazy, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import AuthFallback from './auth/AuthFallback'
import { AUTH_BRAND, AUTH_COPY, type AuthVariant } from './auth/authCopy'
import useReducedMotion from '../hooks/useReducedMotion'

const LazyAuthScene = lazy(() => import('./auth/AuthScene'))

interface ErrorBoundaryState {
  hasError: boolean
}

class AuthSceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

export default function AuthLeftPanel({ type }: { type: AuthVariant }) {
  const copy = AUTH_COPY[type]
  const reducedMotion = useReducedMotion()
  const pointerRef = useRef({ x: 0, y: 0 })
  const copyRootRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    pointerRef.current.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2
  }

  useEffect(() => {
    const root = copyRootRef.current
    if (!root || reducedMotion) return

    const ctx = gsap.context(() => {
      gsap.from('[data-auth-stagger]', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
    }, root)

    return () => {
      ctx.revert()
    }
  }, [type, reducedMotion])

  return (
    <>
      {/* Mobile compact banner above the Clerk form (no R3F mount) */}
      <div className="lg:hidden w-full">
        <AuthFallback variant={type} compact />
      </div>

      {/* Desktop 3D viewport & bottom-left copy column */}
      <div
        onMouseMove={handleMouseMove}
        className="hidden lg:flex lg:w-1/2 relative flex-col justify-between overflow-hidden bg-blueprint-ink border-r border-chalk-line/15 select-none"
      >
        <AuthSceneErrorBoundary fallback={<AuthFallback variant={type} />}>
          <Suspense fallback={<AuthFallback variant={type} />}>
            <LazyAuthScene variant={type} pointerRef={pointerRef} />
          </Suspense>
        </AuthSceneErrorBoundary>

        {/* Dark bottom-left gradient scrim for >= 4.5:1 text contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#050C16]/95 via-[#050C16]/55 to-transparent"
        />

        {/* Brand header */}
        <div className="relative z-20 p-8 flex items-center justify-between">
          <Link to="/" className="flex flex-col gap-0.5 group">
            <span className="font-heading font-extrabold text-brass text-2xl tracking-widest uppercase group-hover:text-brass/90 transition-colors">
              {AUTH_BRAND.name}
            </span>
            <span className="font-mono text-[11px] text-chalk-line/70 tracking-wider">
              {AUTH_BRAND.tagline}
            </span>
          </Link>
        </div>

        {/* Bottom-left plain-English copy */}
        <div ref={copyRootRef} className="relative z-20 p-8 pb-10 max-w-lg space-y-4">
          <p
            data-auth-stagger
            className="font-mono text-[11px] uppercase tracking-widest text-signal-cyan font-semibold"
          >
            {copy.eyebrow}
          </p>

          <h1
            data-auth-stagger
            className="font-display text-3xl xl:text-4xl font-bold leading-tight text-blueprint-paper"
          >
            {copy.headline}
          </h1>

          <p
            data-auth-stagger
            className="font-body text-base text-chalk-line/90 leading-relaxed"
          >
            {copy.subline}
          </p>

          <ul data-auth-stagger className="space-y-2 pt-1">
            {copy.points.map((point) => (
              <li
                key={point}
                className="flex items-center gap-2.5 font-body text-sm text-chalk-line/85"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brass shrink-0" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <p data-auth-stagger className="font-body text-sm text-chalk-line/65 pt-2">
            {copy.footer}
          </p>
        </div>
      </div>
    </>
  )
}
