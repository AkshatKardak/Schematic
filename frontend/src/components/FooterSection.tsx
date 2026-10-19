import { Link } from 'react-router-dom'

export default function FooterSection() {
  return (
    <footer id="footer" aria-label="Schematic Platform Footer" className="relative z-20 bg-blueprint-ink border-t border-chalk-line/20 text-chalk-line/70 pt-16 pb-12 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 mb-16">
          {/* Brand Info Column */}
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-1 mb-4">
              <span className="font-heading font-bold text-brass text-xl tracking-widest uppercase">SCH</span>
              <span className="font-heading font-bold text-chalk-line text-xl tracking-widest uppercase">EMATIC</span>
            </Link>

            <p className="font-body text-xs text-chalk-line/60 max-w-sm mb-6 leading-relaxed">
              Turn hard-to-explain product workflows into scroll-driven 3D explainers. Parameterized topologies, vector node rendering, and real-time telemetry analytics.
            </p>

            <div className="inline-flex items-center gap-2 rounded border border-olive-success/30 bg-olive-success/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-olive-success">
              <span className="w-2 h-2 rounded-full bg-olive-success animate-pulse" />
              <span>SYS 100% OPERATIONAL · ALL SYSTEMS OK</span>
            </div>
          </div>

          {/* Navigation Links Column */}
          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-brass mb-4">PLATFORM</h4>
            <ul className="space-y-2.5 font-mono text-xs">
              <li><a href="#product" className="hover:text-chalk-line transition-colors">Product Specs</a></li>
              <li><a href="#templates" className="hover:text-chalk-line transition-colors">3D Topologies</a></li>
              <li><a href="#examples" className="hover:text-chalk-line transition-colors">Showcase Flows</a></li>
              <li><a href="#pricing" className="hover:text-chalk-line transition-colors">Pricing Tiers</a></li>
            </ul>
          </div>

          {/* Account & Resources Column */}
          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-brass mb-4">WORKSTATION</h4>
            <ul className="space-y-2.5 font-mono text-xs">
              <li><Link to="/login" className="hover:text-chalk-line transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-chalk-line transition-colors">Create Account</Link></li>
              <li><Link to="/dashboard" className="hover:text-chalk-line transition-colors">Dashboard</Link></li>
            </ul>
          </div>

          {/* Github & Legal Column */}
          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-brass mb-4">REPOSITORY</h4>
            <ul className="space-y-2.5 font-mono text-xs">
              <li>
                <a
                  href="https://github.com/AkshatKardak/Schematic"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-chalk-line transition-colors"
                >
                  GitHub Repository →
                </a>
              </li>
              <li><span className="text-chalk-line/40">FastAPI Async Backend</span></li>
              <li><span className="text-chalk-line/40">React Three Fiber 3D</span></li>
            </ul>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="border-t border-chalk-line/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">
          <p>© {new Date().getFullYear()} Schematic Platform. Built by Akshat Kardak.</p>
          <p>Zero Emojis · 100% Deterministic 3D Motion</p>
        </div>
      </div>
    </footer>
  )
}
