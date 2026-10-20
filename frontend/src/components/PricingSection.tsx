import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { billing } from '../lib/api'
import { FALLBACK_PLANS, type PlanTier } from '../lib/plans'

export default function PricingSection() {
  const [annual, setAnnual] = useState(false)
  const [plans, setPlans] = useState<PlanTier[]>(FALLBACK_PLANS)
  const [loading, setLoading] = useState(true)
  const [showSpecs, setShowSpecs] = useState(false)

  useEffect(() => {
    let mounted = true
    billing.getPlans()
      .then((data) => {
        if (mounted && data?.plans && Array.isArray(data.plans) && data.plans.length > 0) {
          setPlans(data.plans)
        }
      })
      .catch((err) => {
        // Safe fallback to canonical tokens
        console.warn('Using local fallback plan matrix:', err)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  return (
    <section
      id="pricing"
      aria-label="Predictable Architectural Pricing"
      className="relative z-20 py-24 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/15 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="mb-14">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass font-bold whitespace-nowrap">
              ARCHITECTURAL PRICING // INDIA-FIRST INR
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
            <span className="font-mono text-[10px] text-chalk-line/40 uppercase tracking-widest hidden sm:inline">
              GST INVOICING READY
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-display font-bold text-3xl md:text-5xl uppercase tracking-tight text-chalk-line">
                Honest Tiers. Zero Diagram Rot.
              </h2>
              <p className="font-display text-sm md:text-base text-chalk-line/70 mt-2 max-w-2xl">
                Simple, transparent Indian Rupee pricing with instant UPI, Netbanking, and Credit Card checkout. Annual plans give ~2 months free.
              </p>
            </div>

            {/* Monthly / Annual Billing Toggle */}
            <div className="inline-flex items-center gap-1 rounded-sm border border-chalk-line/20 bg-[#091726] p-1.5 self-start md:self-auto">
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
                  -17%
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Plan Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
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
              ? 'per year (2 mos free)'
              : 'per month'

            return (
              <div
                key={plan.code}
                className={`relative flex flex-col justify-between p-6 rounded-sm bg-[#0C1E30] transition-all border ${
                  isSolo
                    ? 'border-brass shadow-lg shadow-brass/5 ring-1 ring-brass/30'
                    : 'border-chalk-line/20 hover:border-chalk-line/40'
                }`}
              >
                {isSolo && (
                  <div className="absolute -top-3 left-6 bg-brass text-blueprint-ink font-mono text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-sm shadow-sm">
                    MOST POPULAR // AFFORDABLE
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60">
                      TIER // {plan.code}
                    </span>
                    {plan.recommended && (
                      <span className="font-mono text-[10px] text-brass uppercase font-bold tracking-wider">
                        ★ RECOMMENDED
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-bold text-2xl uppercase text-chalk-line tracking-wide">
                    {plan.name}
                  </h3>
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
                        Equivalent to ~₹{Math.round(plan.annual_price_inr / 12)}/month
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
                    {isFree ? 'Start Free' : `Choose ${plan.name}`}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>

        {/* Enterprise Callout Banner */}
        <div className="p-8 rounded-sm bg-[#091726] border border-chalk-line/20 flex flex-col md:flex-row items-center justify-between gap-6 mb-20">
          <div>
            <div className="font-mono text-[10px] text-signal-cyan uppercase tracking-widest font-bold mb-1">
              SOVEREIGN CLOUD &bull; AIR-GAPPED &bull; DEDICATED
            </div>
            <h3 className="font-display font-bold text-xl md:text-2xl uppercase text-chalk-line">
              Enterprise & Custom Deployment
            </h3>
            <p className="font-display text-xs md:text-sm text-chalk-line/70 mt-1 max-w-2xl">
              Need on-premise VPC hosting, SAML SSO, 99.99% SLAs, or customized LLM topologies? Our engineering team provides direct integration.
            </p>
          </div>
          <Link
            to="/register?plan=enterprise"
            className="whitespace-nowrap px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest rounded-sm bg-chalk-line/10 text-chalk-line hover:bg-chalk-line/20 border border-chalk-line/30 transition-colors"
          >
            Contact Enterprise Sales &rarr;
          </Link>
        </div>

        {/* For More Info: Full Specification Matrix Toggle */}
        <div className="flex flex-col items-center justify-center my-8">
          <button
            type="button"
            onClick={() => setShowSpecs((prev) => !prev)}
            className="inline-flex items-center gap-3 px-6 py-3 font-mono text-xs uppercase tracking-widest font-bold rounded-sm border border-brass/50 bg-[#091726] text-brass hover:bg-brass hover:text-blueprint-ink transition-all duration-200 shadow-md cursor-pointer"
            aria-expanded={showSpecs}
          >
            <span>{showSpecs ? 'Hide Specification Matrix ↑' : 'For More Info: View Comprehensive Specification Matrix ↓'}</span>
          </button>
        </div>

        {/* Feature Comparison Table */}
        {showSpecs && (
          <div className="overflow-x-auto transition-all duration-300">
            <div className="mb-4">
              <h4 className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                COMPREHENSIVE SPECIFICATION MATRIX
              </h4>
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
                  <td className="p-3 font-sans text-xs">AI Architecture Generations / mo</td>
                  <td className="p-3 text-center">10</td>
                  <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20">100</td>
                  <td className="p-3 text-center">500</td>
                  <td className="p-3 text-center">1,000</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans text-xs">PDF &amp; PowerPoint (PPTX) Vector Export</td>
                  <td className="p-3 text-center text-chalk-line/40">&times;</td>
                  <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20">&check;</td>
                  <td className="p-3 text-center">&check;</td>
                  <td className="p-3 text-center">&check;</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans text-xs">&quot;Made with Schematic&quot; Badge Removed</td>
                  <td className="p-3 text-center text-chalk-line/40">&times;</td>
                  <td className="p-3 text-center font-bold text-brass bg-brass/5 border-x border-brass/20">&check;</td>
                  <td className="p-3 text-center">&check;</td>
                  <td className="p-3 text-center">&check;</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans text-xs">1200x630 OpenGraph Preview Generation</td>
                  <td className="p-3 text-center text-chalk-line/40">&times;</td>
                  <td className="p-3 text-center text-chalk-line/40 bg-brass/5 border-x border-brass/20">&times;</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">&check;</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">&check;</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans text-xs">Narration Audio &amp; Presenter Notes</td>
                  <td className="p-3 text-center text-chalk-line/40">&times;</td>
                  <td className="p-3 text-center text-chalk-line/40 bg-brass/5 border-x border-brass/20">&times;</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">&check;</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">&check;</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans text-xs">Developer API Keys (sk_...)</td>
                  <td className="p-3 text-center text-chalk-line/40">&times;</td>
                  <td className="p-3 text-center text-chalk-line/40 bg-brass/5 border-x border-brass/20">&times;</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">&check;</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">&check;</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans text-xs">Team Seats &amp; Workspace RBAC</td>
                  <td className="p-3 text-center">1 seat</td>
                  <td className="p-3 text-center bg-brass/5 border-x border-brass/20">1 seat</td>
                  <td className="p-3 text-center">1 seat</td>
                  <td className="p-3 text-center font-bold text-signal-cyan">5 seats</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
