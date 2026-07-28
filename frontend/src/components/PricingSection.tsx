// Section 9 — Pricing
import { Link } from 'react-router-dom'

const PLANS = [
  {
    name: 'FREE',
    price: '$0',
    period: '',
    features: ['3 scenes', '1 user', 'Public share', 'Community support'],
    cta: 'Get Started',
    href: '/register',
    featured: false,
  },
  {
    name: 'PRO',
    price: '$29',
    period: '/mo',
    features: ['Unlimited scenes', '5 team members', 'Private share', 'Priority support'],
    cta: 'Start Trial',
    href: '/register',
    featured: true,
  },
  {
    name: 'ENTERPRISE',
    price: 'Custom',
    period: '',
    features: ['Unlimited everything', 'SSO / SAML', 'SLA guarantee', 'On-prem option'],
    cta: 'Contact Us',
    href: 'mailto:hello@schematic.so',
    featured: false,
  },
]

export default function PricingSection() {
  return (
    <section
      id="pricing"
      className="bg-blueprint-ink py-24 md:py-32 px-6 md:px-16 lg:px-32"
    >
      <p className="section-label mb-10">Pricing</p>
      <h2 className="heading-section mb-16">Simple, transparent plans.</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl">
        {PLANS.map((plan, i) => (
          <div
            key={plan.name}
            aria-label={`${plan.name} plan`}
            className={`pricing-card ${plan.featured ? 'featured' : ''}`}
            style={{ animationDelay: `${i * 150}ms` }}
          >
            {/* Plan name */}
            <p className="font-mono text-xs text-chalk-line/50 uppercase tracking-widest">
              {plan.name}
            </p>

            {/* Price */}
            <div className="flex items-baseline gap-1">
              <span className="font-display font-bold text-blueprint-paper text-4xl">
                {plan.price}
              </span>
              {plan.period && (
                <span className="font-mono text-chalk-line/50 text-sm">{plan.period}</span>
              )}
            </div>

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
