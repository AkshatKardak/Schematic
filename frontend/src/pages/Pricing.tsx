import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const PLANS = [
  {
    id: 'starter',
    label: '01',
    name: 'Starter',
    price: { monthly: 0, annual: 0 },
    tagline: 'For individuals exploring the platform.',
    cta: 'Start free',
    ctaHref: '/register',
    featured: false,
    features: [
      '3 published explainers',
      '1 flow template (Linear)',
      'Shareable link',
      'Basic analytics (view count)',
      'Schematic watermark',
    ],
    missing: [
      'Custom domain embed',
      'All 4 templates',
      'Stage media uploads',
      'Presentation mode',
      'API access',
    ],
  },
  {
    id: 'pro',
    label: '02',
    name: 'Pro',
    price: { monthly: 29, annual: 23 },
    tagline: 'For startups that ship product demos every week.',
    cta: 'Start 14-day trial',
    ctaHref: '/register?plan=pro',
    featured: true,
    features: [
      'Unlimited explainers',
      'All 4 flow templates',
      'Custom domain embed',
      'Stage media uploads (images)',
      'Full analytics — drop-off funnel',
      'Presentation mode',
      'Markdown-to-scene compiler',
      'No watermark',
    ],
    missing: [
      'API access',
      'Priority support',
    ],
  },
  {
    id: 'team',
    label: '03',
    name: 'Team',
    price: { monthly: 79, annual: 63 },
    tagline: 'For engineering and marketing teams moving fast together.',
    cta: 'Contact us',
    ctaHref: 'mailto:akshat@schematic.so',
    featured: false,
    features: [
      'Everything in Pro',
      'Up to 10 team members',
      'REST API access',
      'Priority support (24 h)',
      'Video export (coming soon)',
      'Custom icon library',
      'SSO / SAML (roadmap)',
    ],
    missing: [],
  },
]

const FEATURE_MATRIX = [
  { feature: 'Published explainers',       starter: '3',   pro: 'Unlimited',  team: 'Unlimited'  },
  { feature: 'Flow templates',             starter: '1',   pro: 'All 4',       team: 'All 4'       },
  { feature: 'Shareable link',             starter: true,  pro: true,          team: true          },
  { feature: 'Embed (custom domain)',      starter: false, pro: true,          team: true          },
  { feature: 'Analytics — view count',     starter: true,  pro: true,          team: true          },
  { feature: 'Analytics — drop-off funnel',starter: false, pro: true,          team: true          },
  { feature: 'Presentation mode',          starter: false, pro: true,          team: true          },
  { feature: 'Media uploads per stage',    starter: false, pro: true,          team: true          },
  { feature: 'Markdown compiler',          starter: false, pro: true,          team: true          },
  { feature: 'API access',                 starter: false, pro: false,         team: true          },
  { feature: 'Team members',               starter: '1',   pro: '1',           team: '10'          },
  { feature: 'Watermark',                  starter: true,  pro: false,         team: false         },
  { feature: 'Priority support',           starter: false, pro: false,         team: true          },
]

function Check() {
  return <span className="text-brass font-mono text-sm">✓</span>
}
function Cross() {
  return <span className="text-chalk-line/25 font-mono text-sm">—</span>
}

export default function Pricing() {
  const [annual, setAnnual] = useState(true)
  const headerRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const tableRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (headerRef.current) {
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: headerRef.current, start: 'top 85%' } })
    }
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      gsap.fromTo(el,
        { opacity: 0, y: 48 },
        { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', delay: i * 0.15,
          scrollTrigger: { trigger: el, start: 'top 90%' } }
      )
    })
    if (tableRef.current) {
      gsap.fromTo(tableRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: tableRef.current, start: 'top 85%' } })
    }
    return () => { ScrollTrigger.getAll().forEach(t => t.kill()) }
  }, [])

  return (
    <main className="min-h-screen bg-blueprint-ink">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-sm">
        <Link to="/" className="font-display font-bold text-brass text-xl tracking-widest uppercase">SCHEMATIC</Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">Templates</Link>
          <Link to="/examples" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">Examples</Link>
          <Link to="/pricing" className="font-mono text-xs text-brass uppercase tracking-widest">Pricing</Link>
          <Link to="/login" className="btn-ghost !py-2 !px-4 !text-xs">Login</Link>
          <Link to="/register" className="btn-brass !py-2 !px-4 !text-xs">Get started</Link>
        </div>
      </nav>

      <div className="pt-28 pb-24 px-6 md:px-12 max-w-6xl mx-auto">
        {/* Header */}
        <div ref={headerRef} className="mb-16 text-center opacity-0">
          <p className="section-label mb-4">Pricing</p>
          <h1 className="heading-display mb-6">Pay for what you ship.</h1>
          <p className="body-dark max-w-md mx-auto mb-10">
            No per-seat nonsense, no hidden storage fees.
            Start free and upgrade when you need more templates or analytics.
          </p>
          {/* Toggle */}
          <div className="inline-flex items-center gap-4 border border-chalk-line/20 rounded-sm p-1">
            <button
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 font-mono text-xs uppercase tracking-widest rounded-sm transition-all duration-200 ${
                !annual ? 'bg-brass text-blueprint-ink' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 font-mono text-xs uppercase tracking-widest rounded-sm transition-all duration-200 flex items-center gap-2 ${
                annual ? 'bg-brass text-blueprint-ink' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Annual
              <span className="text-[10px] opacity-75">save 20%</span>
            </button>
          </div>
        </div>

        {/* Plan cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-24">
          {PLANS.map((plan, i) => (
            <div
              key={plan.id}
              ref={el => { cardRefs.current[i] = el }}
              className={`pricing-card opacity-0 relative ${
                plan.featured ? 'featured' : ''
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-brass text-blueprint-ink font-mono text-xs uppercase tracking-widest px-3 py-1 rounded-sm">
                    Most popular
                  </span>
                </div>
              )}

              <div>
                <span className="label-mono block mb-2">{plan.label}</span>
                <h2 className="font-display font-bold text-blueprint-paper text-2xl uppercase tracking-tight mb-2">
                  {plan.name}
                </h2>
                <p className="body-dark text-sm mb-6">{plan.tagline}</p>

                {/* Price */}
                <div className="mb-6 pb-6 border-b border-chalk-line/15">
                  {plan.price.monthly === 0 ? (
                    <span className="font-display font-bold text-brass text-4xl">Free</span>
                  ) : (
                    <div className="flex items-end gap-2">
                      <span className="font-display font-bold text-brass text-4xl">
                        ${annual ? plan.price.annual : plan.price.monthly}
                      </span>
                      <span className="font-mono text-xs text-chalk-line/40 mb-1.5">/mo</span>
                    </div>
                  )}
                  {plan.price.monthly > 0 && annual && (
                    <p className="font-mono text-xs text-chalk-line/40 mt-1">
                      Billed annually — ${plan.price.annual * 12}/yr
                    </p>
                  )}
                </div>
              </div>

              {/* Features */}
              <ul className="flex flex-col gap-2.5 flex-1 mb-8">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-3 font-body text-sm text-chalk-line/80">
                    <Check />
                    <span>{f}</span>
                  </li>
                ))}
                {plan.missing.map(f => (
                  <li key={f} className="flex items-start gap-3 font-body text-sm text-chalk-line/30">
                    <Cross />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                to={plan.ctaHref}
                className={plan.featured ? 'btn-brass w-full justify-center' : 'btn-ghost w-full justify-center'}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* Feature matrix */}
        <div ref={tableRef} className="opacity-0">
          <p className="section-label mb-6">Full feature comparison</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-chalk-line/15">
                  <th className="text-left font-mono text-xs text-chalk-line/40 uppercase tracking-widest pb-4 pr-8">Feature</th>
                  {PLANS.map(p => (
                    <th key={p.id} className={`font-display font-bold uppercase text-sm pb-4 px-4 text-center ${
                      p.featured ? 'text-brass' : 'text-chalk-line/60'
                    }`}>{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_MATRIX.map((row, i) => (
                  <tr key={i} className="border-b border-chalk-line/8 hover:bg-chalk-line/3 transition-colors">
                    <td className="font-body text-sm text-chalk-line/70 py-3 pr-8">{row.feature}</td>
                    {(['starter', 'pro', 'team'] as const).map(plan => (
                      <td key={plan} className="text-center py-3 px-4">
                        {typeof row[plan] === 'boolean' ? (
                          row[plan] ? <Check /> : <Cross />
                        ) : (
                          <span className="font-mono text-xs text-chalk-line/70">{row[plan]}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ nudge */}
        <div className="mt-20 text-center">
          <p className="body-dark text-sm">
            Questions?{' '}
            <a href="mailto:akshat@schematic.so" className="text-brass hover:text-polished-brass transition-colors underline underline-offset-4">
              Email us directly
            </a>
            {' '}— we reply within a business day.
          </p>
        </div>
      </div>
    </main>
  )
}
