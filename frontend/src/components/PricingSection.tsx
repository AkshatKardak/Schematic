// PricingSection.tsx — standalone pricing section (used in non-HUD contexts)
// Prices in Indian Rupees.  Max ₹2,000/mo.
import { Link } from 'react-router-dom'

const PLANS = [
  {
    name:     'SOLO',
    price:    '₹0',
    period:   '',
    note:     'Free forever',
    features: [
      '3 scenes',
      'Linear template only',
      'Public share link',
      'Community support',
    ],
    cta:      'Get Started',
    href:     '/register',
    featured: false,
  },
  {
    name:     'STUDIO',
    price:    '₹999',
    period:   '/mo',
    note:     'Most popular for startups',
    features: [
      'Unlimited scenes',
      'All 4 flow templates',
      'Private share + embed',
      'Analytics dashboard',
      'Priority support',
    ],
    cta:      'Start Trial',
    href:     '/register',
    featured: true,
  },
  {
    name:     'TEAM',
    price:    '₹1,999',
    period:   '/mo',
    note:     'Up to 10 seats',
    features: [
      'Everything in Studio',
      '10 team members',
      'Presentation Mode',
      'Markdown-to-Scene compiler',
      'Custom branding',
    ],
    cta:      'Start Trial',
    href:     '/register',
    featured: false,
  },
]

export default function PricingSection() {
  return (
    <section
      id="pricing"
      className="bg-blueprint-ink py-24 md:py-32 px-6 md:px-16 lg:px-32"
    >
      {/* Label */}
      <p className="section-label mb-4">Pricing</p>

      {/* Heading */}
      <h2 className="heading-section mb-3">Simple plans. Indian prices.</h2>
      <p
        style={{
          fontFamily:    "'JetBrains Mono', monospace",
          fontSize:      '0.7rem',
          letterSpacing: '0.12em',
          color:         'rgba(201,214,227,0.35)',
          marginBottom:  '3.5rem',
        }}
      >
        All prices in Indian Rupees (INR) · Cancel any time · No hidden fees
      </p>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl">
        {PLANS.map((plan, i) => (
          <div
            key={plan.name}
            aria-label={`${plan.name} plan`}
            className={`pricing-card ${plan.featured ? 'featured' : ''}`}
            style={{ animationDelay: `${i * 150}ms` }}
          >
            {/* Most-popular ribbon */}
            {plan.featured && (
              <div
                style={{
                  position:      'absolute',
                  top:           -12,
                  left:          '50%',
                  transform:     'translateX(-50%)',
                  background:    '#B08D57',
                  padding:       '3px 14px',
                  fontFamily:    "'JetBrains Mono', monospace",
                  fontSize:      '0.45rem',
                  letterSpacing: '0.22em',
                  color:         '#0E2238',
                  fontWeight:    700,
                  whiteSpace:    'nowrap',
                }}
              >
                MOST POPULAR
              </div>
            )}

            {/* Plan name */}
            <p className="font-mono text-xs text-chalk-line/50 uppercase tracking-widest">
              {plan.name}
            </p>

            {/* Price + period */}
            <div className="flex items-baseline gap-1">
              <span className="font-display font-bold text-blueprint-paper"
                style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)' }}
              >
                {plan.price}
              </span>
              {plan.period && (
                <span className="font-mono text-chalk-line/50 text-sm">{plan.period}</span>
              )}
            </div>

            {/* Note */}
            <p
              style={{
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.52rem',
                letterSpacing: '0.08em',
                color:         'rgba(201,214,227,0.3)',
              }}
            >{plan.note}</p>

            {/* Divider */}
            <div className="h-px bg-chalk-line/15" />

            {/* Features */}
            <ul className="flex flex-col gap-2.5" role="list">
              {plan.features.map((f) => (
                <li key={f} className="font-mono text-xs text-chalk-line/60 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brass/60 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            {/* CTA */}
            <Link
              to={plan.href}
              className={plan.featured ? 'btn-brass justify-center' : 'btn-ghost justify-center'}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  )
}
