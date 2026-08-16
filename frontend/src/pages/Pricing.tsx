import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import SpatialCard from '../components/SpatialCard'

gsap.registerPlugin(ScrollTrigger)

const PLANS = [
  {
    id: 'starter',
    label: '01 // ENTRY',
    name: 'Starter',
    price: { monthly: 0, annual: 0 },
    tagline: 'For developers exploring 3D schematic storytelling.',
    cta: 'Start Free',
    ctaHref: '/register',
    featured: false,
    features: [
      '3 published explainers',
      'Linear topology template',
      'Direct shareable link',
      'Basic analytics (view counter)',
      'Schematic watermark tag',
    ],
    missing: [
      'Custom domain embed',
      'All 4 3D flow topologies',
      'Stage media & asset uploads',
      'Presenter mode & controls',
      'REST API access',
    ],
  },
  {
    id: 'pro',
    label: '02 // POPULAR',
    name: 'Pro Engine',
    price: { monthly: 29, annual: 23 },
    tagline: 'For product teams shipping weekly interactive demos.',
    cta: 'Start 14-Day Trial',
    ctaHref: '/register?plan=pro',
    featured: true,
    features: [
      'Unlimited 3D explainers',
      'All 4 flow topologies (Hub, Grid, Branch)',
      'Custom domain embed & iframe',
      'Stage asset uploads (images & icons)',
      'Full analytics — stage drop-off funnel',
      'Presenter mode & speaker notes',
      'Markdown-to-scene compiler',
      'Watermark removal',
    ],
    missing: [
      'REST API access',
      '24/7 Priority support',
    ],
  },
  {
    id: 'team',
    label: '03 // SCALE',
    name: 'Team / Enterprise',
    price: { monthly: 79, annual: 63 },
    tagline: 'For engineering and product teams moving fast together.',
    cta: 'Request Enterprise Access',
    ctaHref: '/register?plan=team',
    featured: false,
    features: [
      'Everything in Pro Engine',
      'Up to 10 team seats',
      'REST API access & webhooks',
      'Priority 24h technical support',
      'Custom icon & CAD asset library',
      'SSO & SAML authentication',
    ],
    missing: [],
  },
]

const FEATURE_MATRIX = [
  { feature: 'Published Explainers',       starter: '3',   pro: 'Unlimited',  team: 'Unlimited'  },
  { feature: '3D Topologies',              starter: '1',   pro: 'All 4',       team: 'All 4'       },
  { feature: 'Shareable Direct Link',      starter: true,  pro: true,          team: true          },
  { feature: 'Custom Domain Embed',        starter: false, pro: true,          team: true          },
  { feature: 'View Count Analytics',       starter: true,  pro: true,          team: true          },
  { feature: 'Stage Drop-off Funnel',      starter: false, pro: true,          team: true          },
  { feature: 'Presentation Control Mode',  starter: false, pro: true,          team: true          },
  { feature: 'Media & Icon Uploads',       starter: false, pro: true,          team: true          },
  { feature: 'Markdown Spec Compiler',     starter: false, pro: true,          team: true          },
  { feature: 'REST API Access',            starter: false, pro: false,         team: true          },
  { feature: 'Team Seats',                 starter: '1',   pro: '1',           team: '10 Seats'    },
  { feature: 'Watermark Removal',          starter: false, pro: true,          team: true          },
  { feature: 'Priority Engineering Support',starter: false, pro: false,        team: true          },
]

function Check() {
  return <span className="font-mono text-xs text-brass font-bold">✓</span>
}
function Cross() {
  return <span className="font-mono text-xs text-chalk-line/20">—</span>
}

export default function Pricing() {
  const [annual, setAnnual] = useState(true)
  const headerRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (headerRef.current) {
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }
      )
    }
    if (tableRef.current) {
      gsap.fromTo(tableRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.3 }
      )
    }
  }, [])

  return (
    <main className="min-h-screen bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink">
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-md">
        <Link to="/" className="font-heading font-bold text-brass text-xl tracking-widest uppercase">
          SCHEMATIC
        </Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">
            Topologies
          </Link>
          <Link to="/examples" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">
            Showcase
          </Link>
          <Link to="/pricing" className="font-mono text-xs text-brass uppercase tracking-widest font-bold">
            Pricing
          </Link>
          <Link to="/login" className="font-mono text-xs text-chalk-line/80 hover:text-chalk-line uppercase tracking-widest">
            Sign In
          </Link>
          <Link to="/register" className="rounded bg-brass px-4 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors">
            Get Started →
          </Link>
        </div>
      </nav>

      <div className="pt-32 pb-24 px-6 md:px-12 max-w-6xl mx-auto">
        {/* Header */}
        <div ref={headerRef} className="mb-16 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3">
            // TRANSPARENT PRICING
          </p>
          <h1 className="font-heading text-4xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line mb-6">
            Pay For What You Ship.
          </h1>
          <p className="font-body text-sm text-chalk-line/60 max-w-lg mx-auto mb-10">
            No per-seat tax, no surprise bandwidth limits. Start free and scale up as your product documentation grows.
          </p>

          {/* Billing Switch */}
          <div className="inline-flex items-center gap-2 border border-chalk-line/20 rounded p-1 bg-blueprint-ink/80 backdrop-blur-sm">
            <button
              onClick={() => setAnnual(false)}
              className={`px-5 py-2 font-mono text-xs uppercase tracking-widest rounded transition-[color,background-color,border-color,opacity,transform] ${
                !annual ? 'bg-brass text-blueprint-ink font-bold' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-5 py-2 font-mono text-xs uppercase tracking-widest rounded transition-[color,background-color,border-color,opacity,transform] flex items-center gap-2 ${
                annual ? 'bg-brass text-blueprint-ink font-bold' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Annual Billing
              <span className="rounded bg-blueprint-ink/30 px-2 py-0.5 text-[9px] uppercase tracking-wider">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Plan Cards with AR/VR 3D Spatial Tilt */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-24">
          {PLANS.map((plan) => (
            <SpatialCard
              key={plan.id}
              className={`rounded border p-8 flex flex-col justify-between ${
                plan.featured
                  ? 'border-brass bg-blueprint-ink/90 shadow-2xl shadow-brass/10'
                  : 'border-chalk-line/15 bg-blueprint-ink/50 hover:border-chalk-line/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-brass">{plan.label}</span>
                  {plan.featured && (
                    <span className="rounded bg-brass px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-blueprint-ink font-bold">
                      Recommended
                    </span>
                  )}
                </div>

                <h2 className="font-heading text-2xl font-bold uppercase tracking-tight text-chalk-line mb-2">
                  {plan.name}
                </h2>
                <p className="font-body text-xs text-chalk-line/60 mb-6">{plan.tagline}</p>

                {/* Price Display */}
                <div className="mb-6 pb-6 border-b border-chalk-line/10">
                  {plan.price.monthly === 0 ? (
                    <span className="font-heading font-bold text-brass text-4xl">Free</span>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="font-heading font-bold text-brass text-4xl">
                        ${annual ? plan.price.annual : plan.price.monthly}
                      </span>
                      <span className="font-mono text-xs text-chalk-line/40">/month</span>
                    </div>
                  )}
                  {plan.price.monthly > 0 && annual && (
                    <p className="font-mono text-[10px] text-chalk-line/40 mt-1">
                      Billed annually at ${plan.price.annual * 12}/year
                    </p>
                  )}
                </div>

                {/* Feature List */}
                <ul className="flex flex-col gap-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 font-body text-xs text-chalk-line/80">
                      <Check />
                      <span>{f}</span>
                    </li>
                  ))}
                  {plan.missing.map((f) => (
                    <li key={f} className="flex items-start gap-3 font-body text-xs text-chalk-line/30">
                      <Cross />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={plan.ctaHref}
                className={`w-full py-3 text-center font-mono text-xs uppercase tracking-widest rounded font-bold transition-[color,background-color,border-color,opacity,transform] ${
                  plan.featured
                    ? 'bg-brass text-blueprint-ink hover:bg-polished-brass'
                    : 'border border-chalk-line/20 text-chalk-line hover:border-brass hover:text-brass'
                }`}
              >
                {plan.cta} →
              </Link>
            </SpatialCard>
          ))}
        </div>

        {/* Feature Comparison Matrix */}
        <div ref={tableRef} className="rounded border border-chalk-line/15 bg-blueprint-ink/40 p-8 backdrop-blur-sm">
          <h3 className="font-heading text-xl font-bold uppercase tracking-tight text-chalk-line mb-6">
            Detailed Capability Matrix
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-chalk-line/15">
                  <th className="font-mono text-xs text-chalk-line/40 uppercase tracking-widest pb-4 pr-6">Engine Feature</th>
                  {PLANS.map((p) => (
                    <th
                      key={p.id}
                      className={`font-heading font-bold uppercase text-sm pb-4 px-4 text-center ${
                        p.featured ? 'text-brass' : 'text-chalk-line/70'
                      }`}
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_MATRIX.map((row, i) => (
                  <tr key={i} className="border-b border-chalk-line/10 hover:bg-chalk-line/5 transition-colors">
                    <td className="font-body text-xs text-chalk-line/80 py-3.5 pr-6">{row.feature}</td>
                    {(['starter', 'pro', 'team'] as const).map((planKey) => (
                      <td key={planKey} className="text-center py-3.5 px-4">
                        {typeof row[planKey] === 'boolean' ? (
                          row[planKey] ? <Check /> : <Cross />
                        ) : (
                          <span className="font-mono text-xs text-chalk-line/80 font-semibold">{row[planKey]}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Inquiry Nudge */}
        <div className="mt-16 text-center">
          <p className="font-body text-xs text-chalk-line/60">
            Have custom compliance, self-hosted deployment, or migration requirements?{' '}
            <a href="mailto:support@schematic.so" className="text-brass hover:underline underline-offset-4 font-mono">
              Contact our engineering team →
            </a>
          </p>
        </div>
      </div>
    </main>
  )
}
