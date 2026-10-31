import { useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SignUp } from '@clerk/clerk-react'
import AuthLeftPanel from '../components/AuthLeftPanel'
import LoginAnimationOverlay from '../components/LoginAnimationOverlay'

const clerkAppearance = {
  variables: {
    colorPrimary: '#A67C3D',
    colorBackground: '#0E2238',
    colorText: '#F4F2EC',
    colorTextSecondary: '#C9D6E3',
    colorInputBackground: '#091726',
    colorInputText: '#F4F2EC',
    borderRadius: '2px',
    fontFamily: 'Space Grotesk, sans-serif',
  },
  elements: {
    card: 'border border-chalk-line/20 bg-blueprint-ink/95 shadow-2xl rounded-sm',
    headerTitle: 'font-heading text-2xl uppercase tracking-tight text-chalk-line font-bold',
    headerSubtitle: 'font-body text-xs text-chalk-line/60',
    formButtonPrimary: 'bg-brass text-blueprint-ink hover:bg-brass/90 font-mono text-xs uppercase tracking-widest font-bold',
    formFieldInput: 'border-chalk-line/20 bg-blueprint-ink/60 font-mono text-xs text-chalk-line focus:border-brass',
    footerActionLink: 'text-brass hover:text-brass/90 font-mono text-xs uppercase tracking-wider font-bold',
    identityPreviewText: 'text-chalk-line font-mono text-xs',
    identityPreviewEditButton: 'text-brass font-mono text-xs',
    socialButtonsBlockButton: 'border-chalk-line/20 text-chalk-line hover:border-brass transition-colors',
    dividerLine: 'bg-chalk-line/20',
    dividerText: 'text-chalk-line/40 font-mono text-xs',
  },
}

export default function Register() {
  const navigate = useNavigate()
  const [showAuthAnimation, setShowAuthAnimation] = useState(false)
  const [authenticatedName, setAuthenticatedName] = useState('Architect')

  const handleAnimationComplete = useCallback(() => {
    navigate('/dashboard')
  }, [navigate])

  const handlePreviewAnimation = () => {
    setAuthenticatedName('Demo Architect')
    setShowAuthAnimation(true)
  }

  return (
    <main className="h-screen w-screen flex bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink overflow-hidden">
      {/* Cinematic Post-Registration GSAP Animation Overlay */}
      {showAuthAnimation && (
        <LoginAnimationOverlay
          userName={authenticatedName}
          onComplete={handleAnimationComplete}
        />
      )}

      {/* Left 3D Viewport & HUD Column */}
      <AuthLeftPanel type="register" />

      {/* Right Register Form Column */}
      <div className="w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 relative bg-blueprint-ink/90 overflow-y-auto">
        {/* Subtle background glow */}
        <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-brass/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-signal-cyan/5 blur-3xl" />

        <div className="w-full max-w-md my-auto relative z-10 flex flex-col items-center">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8 text-center">
            <Link to="/" className="font-heading font-extrabold text-brass text-2xl tracking-widest uppercase">
              SCHEMATIC
            </Link>
            <p className="font-mono text-[10px] text-chalk-line/50 uppercase tracking-widest mt-1">
              3D Spatial Flow Engine
            </p>
          </div>

          <div className="w-full flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brass animate-pulse" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
                COMMISSION WORKSTATION
              </span>
            </div>
            <button
              type="button"
              onClick={handlePreviewAnimation}
              className="rounded border border-brass/40 bg-brass/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink transition-colors"
              title="Preview GSAP Registration Animation"
            >
              ▶ Preview Animation
            </button>
          </div>

          <div className="w-full flex justify-center">
            <SignUp
              routing="path"
              path="/register"
              signInUrl="/login"
              fallbackRedirectUrl="/dashboard"
              appearance={clerkAppearance}
            />
          </div>
        </div>
      </div>
    </main>
  )
}
