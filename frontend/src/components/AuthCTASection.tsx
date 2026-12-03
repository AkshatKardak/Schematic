import { Link } from 'react-router-dom'
import SpatialCard from './SpatialCard'

export default function AuthCTASection() {
  return (
    <section
      id="auth-cta"
      aria-label="Start Building with Schematic"
      className="relative z-20 py-24 px-6 md:px-12 bg-transparent border-t border-chalk-line/15 text-blueprint-paper"
    >
      <div className="max-w-5xl mx-auto">
        <SpatialCard className="rounded-sm border border-brass/40 bg-blueprint-ink/80 backdrop-blur-md p-10 md:p-16 text-center shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-center gap-4 mb-4">
            <span className="w-12 h-px bg-brass/40" />
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold">
              GET STARTED
            </span>
            <span className="w-12 h-px bg-brass/40" />
          </div>

          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line mb-6 max-w-2xl mx-auto">
            Build your first 3D explainer in under 5 minutes.
          </h2>

          <p className="font-body text-sm text-chalk-line/70 max-w-xl mx-auto mb-10 leading-relaxed">
            No video editing software, 3D modeling experience, or complex timeline keyframing needed. Sign in or register your account to start building.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register"
              className="w-full sm:w-auto px-8 py-3.5 rounded bg-brass font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-[color,background-color,border-color,opacity,transform] shadow-lg"
            >
              Create Account →
            </Link>

            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-3.5 rounded border border-chalk-line/30 font-mono text-xs uppercase tracking-widest text-chalk-line hover:border-brass hover:text-brass transition-[color,background-color,border-color,opacity,transform]"
            >
              Sign In to Workstation
            </Link>
          </div>
        </SpatialCard>
      </div>
    </section>
  )
}
