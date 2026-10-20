import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { billing } from '../lib/api'
import { FALLBACK_PLANS, type PlanTier } from '../lib/plans'

gsap.registerPlugin(ScrollTrigger)

function Check() {
  return <span className="font-mono text-xs text-brass font-bold">&check;</span>
}

function Cross() {
  return <span className="font-mono text-xs text-chalk-line/25">&mdash;</span>
}

export default function Pricing() {
  const [annual, setAnnual] = useState(false)
  const [plans, setPlans] = useState<PlanTier[]>(FALLBACK_PLANS)
  const [loading, setLoading] = useState(true)
  const headerRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let mounted = true
    billing.getPlans()
      .then((data) => {
        if (mounted && data?.plans && Array.isArray(data.plans) && data.plans.length > 0) {
          setPlans(data.plans)
        }
      })
      .catch((err) => {
        console.warn('Fallback to local plans:', err)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    if (headerRef.current) {
      gsap.fromTo(
        headerRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }
      )
    }
    if (tableRef.current) {
      gsap.fromTo(
        tableRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.2 }
      )
    }

    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-blueprint-ink text-chalk-line">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-sm px-6 md:px-12 py-4">
        <Link
          to="/"
          className="font-mono text-xs uppercase tracking-[0.2em] text-chalk-line/70 hover:text-chalk-line flex items-center gap-2"
        >
          <span className="text-brass font-bold">&larr; BACK TO</span>
          <span>SCHEMATIC</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="font-mono text-xs uppercase tracking-widest text-chalk-line/60 hover:text-chalk-line"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-sm border border-brass/50 bg-brass/10 px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 py-16 md:py-24">
        {/* Hero Header */}
        <div ref={headerRef} className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-brass mb-4 border border-brass/20 bg-brass/5 px-3 py-1 rounded-sm">
            <span>&bull;</span> INDIA-FIRST INR BILLING &bull; ZERO HIDDEN COSTS
          </div>
          <h1 className="font-display font-bold text-3xl md:text-5xl uppercase tracking-tight text-chalk-line mb-4">
            Engineered For Software Architects.
          </h1>
          <p className="font-display text-sm md:text-base text-chalk-line/70 max-w-2xl mx-auto mb-8">
            Turn decaying static architecture diagrams into interactive 3D spatial explainers. Upgrade, downgrade, or cancel at any moment.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="inline-flex items-center gap-1 rounded-sm border border-chalk-line/20 bg-[#091726] p-1.5">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-sm font-mono text-xs uppercase tracking-wider transition-all ${
                !annual
                  ? 'bg-brass text-blueprint-ink font-bold shadow-sm'
                  : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-sm font-mono text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                annual
                  ? 'bg-brass text-blueprint-ink font-bold shadow-sm'
                  : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              <span>Annual</span>
              <span className={`text-[10px] px-1 py-0.5 rounded-sm uppercase tracking-widest font-mono font-bold ${
                annual ? 'bg-blueprint-ink text-brass' : 'bg-signal-cyan/20 text-signal-cyan'
              }`}>
                2 Mos Free
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {plans.filter(p => p.code !== 'enterprise').map((plan) => {
            const isSolo = plan.code === 'solo'
            const isFree = plan.code === 'free'
            const price = isFree
              ? '₹0'
              : annual
              ? `₹${plan.annual_price_inr.toLocaleString('en-IN')}`
              : `₹${plan.price_inr.toLocaleString('en-IN')}`

            const periodText = isFree
              ? 'Forever Free'
              : annual
              ? '/ year'
              : '/ month'

            return (
              <div
                key={plan.code}
                className={`relative flex flex-col justify-between p-6 rounded-sm bg-[#0C1E30] transition-all border ${
                  isSolo
                    ? 'border-brass shadow-xl shadow-brass/5 ring-1 ring-brass/40'
                    : 'border-chalk-line/20 hover:border-chalk-line/40'
                }`}
              >
                {isSolo && (
                  <div className="absolute -top-3 left-6 bg-brass text-blueprint-ink font-mono text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-sm shadow-md">
                    MOST POPULAR // AFFORDABLE
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/50">
                      TIER // {plan.code}
                    </span>
                    {plan.recommended && (
                      <span className="font-mono text-[10px] text-brass uppercase font-bold tracking-wider">
                        ★ RECOMMENDED
                      </span>
                    )}
                  </div>

                  <h2 className="font-display font-bold text-2xl uppercase text-chalk-line tracking-wide">
                    {plan.name}
                  </h2>
                  <p className="font-mono text-[11px] text-chalk-line/60 min-h-[32px] mt-1">
                    {plan.tagline}
                  </p>

                  <div className="mt-6 mb-6 pb-6 border-b border-chalk-line/15">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl md:text-4xl font-bold text-chalk-line tracking-tight">
                        {price}
                      </span>
                      <span className="font-mono text-xs text-chalk-line/50">
                        {periodText}
                      </span>
                    </div>
                    {annual && !isFree && (
                      <div className="font-mono text-[10px] text-signal-cyan mt-1">
                        ~₹{Math.round(plan.annual_price_inr / 12)}/mo billed annually
                      </div>
                    )}
                  </div>

                  <ul className="space-y-2.5 mb-8">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 font-display text-xs text-chalk-line/85">
                        <span className="text-brass font-mono text-sm leading-none mt-0.5">&bull;</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <Link
                    to={`/register?plan=${plan.code}&interval=${annual ? 'year' : 'month'}`}
                    className={`block w-full py-2.5 px-4 text-center font-mono text-xs font-bold uppercase tracking-widest rounded-sm transition-all ${
                      isSolo
                        ? 'bg-brass text-blueprint-ink hover:bg-brass/90 shadow-md'
                        : isFree
                        ? 'bg-chalk-line/10 text-chalk-line hover:bg-chalk-line/20 border border-chalk-line/25'
                        : 'bg-blueprint-ink text-chalk-line hover:bg-chalk-line/10 border border-chalk-line/30'
                    }`}
                  >
                    {isFree ? 'Start Free' : `Upgrade to ${plan.name}`}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>

        {/* Enterprise Full-Width Callout */}
        <div className="p-8 rounded-sm bg-[#091726] border border-chalk-line/20 flex flex-col md:flex-row items-center justify-between gap-6 mb-20">
          <div>
            <div className="font-mono text-[10px] text-signal-cyan uppercase tracking-widest font-bold mb-1">
              SOVEREIGN CLOUD &bull; AIR-GAPPED &bull; DEDICATED
            </div>
            <h3 className="font-display font-bold text-xl md:text-2xl uppercase text-chalk-line">
              Enterprise & Custom Infrastructure
            </h3>
            <p className="font-display text-xs md:text-sm text-chalk-line/70 mt-1 max-w-2xl">
              Custom VPC deployment, air-gapped security, SSO SAML/OIDC integration, 99.99% uptime SLAs, and dedicated technical architecture reviews.
            </p>
          </div>
          <Link
            to="/register?plan=enterprise"
            className="whitespace-nowrap px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest rounded-sm bg-chalk-line/10 text-chalk-line hover:bg-chalk-line/20 border border-chalk-line/30 transition-colors"
          >
            Contact Enterprise Sales &rarr;
          </Link>
        </div>

        {/* Full Feature Specification Matrix */}
        <div ref={tableRef} className="overflow-x-auto">
          <div className="mb-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
              COMPREHENSIVE SPECIFICATION MATRIX
            </h3>
          </div>
          <table className="w-full text-left font-mono text-xs border-collapse border border-chalk-line/20">
            <thead>
              <tr className="bg-[#091726] border-b border-chalk-line/20 text-chalk-line/70">
                <th className="p-3.5 font-bold uppercase">Specification</th>
                <th className="p-3.5 font-bold uppercase text-center">Free</th>
                <th className="p-3.5 font-bold uppercase text-center text-brass bg-brass/5 border-x border-brass/20">
                  Solo (Recommended)
                </th>
                <th className="p-3.5 font-bold uppercase text-center">Pro</th>
                <th className="p-3.5 font-bold uppercase text-center">Team</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chalk-line/15 text-chalk-line/80">
              <tr>
                <td className="p-3 font-sans text-xs">Monthly Price (INR)</td>
                <td className="p-3 text-center">₹0</td>
                <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20">₹299</td>
                <td className="p-3 text-center">₹699</td>
                <td className="p-3 text-center">₹1,499</td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">Maximum Projects</td>
                <td className="p-3 text-center">2</td>
                <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20">10</td>
                <td className="p-3 text-center text-signal-cyan">Unlimited</td>
                <td className="p-3 text-center text-signal-cyan">Unlimited</td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">Scenes per Project</td>
                <td className="p-3 text-center">3</td>
                <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20 text-signal-cyan">Unlimited</td>
                <td className="p-3 text-center text-signal-cyan">Unlimited</td>
                <td className="p-3 text-center text-signal-cyan">Unlimited</td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">Monthly AI Generations</td>
                <td className="p-3 text-center">10</td>
                <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20">100</td>
                <td className="p-3 text-center">500</td>
                <td className="p-3 text-center">1,000</td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">PDF &amp; PowerPoint (PPTX) Vector Export</td>
                <td className="p-3 text-center"><Cross /></td>
                <td className="p-3 text-center bg-brass/5 border-x border-brass/20"><Check /></td>
                <td className="p-3 text-center"><Check /></td>
                <td className="p-3 text-center"><Check /></td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">"Made with Schematic" Watermark Removal</td>
                <td className="p-3 text-center"><Cross /></td>
                <td className="p-3 text-center bg-brass/5 border-x border-brass/20"><Check /></td>
                <td className="p-3 text-center"><Check /></td>
                <td className="p-3 text-center"><Check /></td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">1200x630 OpenGraph Preview Generation</td>
                <td className="p-3 text-center"><Cross /></td>
                <td className="p-3 text-center bg-brass/5 border-x border-brass/20"><Cross /></td>
                <td className="p-3 text-center font-bold text-signal-cyan"><Check /></td>
                <td className="p-3 text-center font-bold text-signal-cyan"><Check /></td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">Narration Audio &amp; Presenter Notes</td>
                <td className="p-3 text-center"><Cross /></td>
                <td className="p-3 text-center bg-brass/5 border-x border-brass/20"><Cross /></td>
                <td className="p-3 text-center font-bold text-signal-cyan"><Check /></td>
                <td className="p-3 text-center font-bold text-signal-cyan"><Check /></td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">Developer API Keys (sk_...)</td>
                <td className="p-3 text-center"><Cross /></td>
                <td className="p-3 text-center bg-brass/5 border-x border-brass/20"><Cross /></td>
                <td className="p-3 text-center font-bold text-signal-cyan"><Check /></td>
                <td className="p-3 text-center font-bold text-signal-cyan"><Check /></td>
              </tr>
              <tr>
                <td className="p-3 font-sans text-xs">Team Seats &amp; Collaboration</td>
                <td className="p-3 text-center">1 seat</td>
                <td className="p-3 text-center bg-brass/5 border-x border-brass/20">1 seat</td>
                <td className="p-3 text-center">1 seat</td>
                <td className="p-3 text-center font-bold text-signal-cyan">5 seats</td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
