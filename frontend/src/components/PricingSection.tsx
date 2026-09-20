import { useState } from 'react'
import { Link } from 'react-router-dom'
import SpatialCard from './SpatialCard'

export default function PricingSection() {
  const [annual, setAnnual] = useState(false)

  const plans = [
    {
      name: 'BUILDER',
      price: '₹0',
      period: 'Free Forever',
      description: 'Ideal for early-stage founders & solo developers creating single product explainers.',
      cta: 'Get Started Free',
      path: '/register',
      featured: false,
      features: [
        '1 Active 3D Schematic Scene',
        'Linear Pipeline Template',
        'Standard 3D Camera Controls',
        '720p Resolution Player Embed',
        'Community Support',
      ],
    },
    {
      name: 'PRO ARCHITECT',
      price: annual ? '₹1,599' : '₹1,999',
      period: annual ? 'per month, billed annually (save 20%)' : 'per month, billed monthly',
      description: 'Built for scaling startups, product managers, and engineering teams presenting to clients.',
      cta: 'Start 14-Day Free Trial',
      path: '/register?plan=pro',
      featured: true,
      features: [
        'Unlimited 3D Schematic Scenes',
        'All 4 Topologies (Linear, Hub-Spoke, Grid, Branching)',
        'Faceted Brass Packet Animation Tuning',
        'Custom Brand Colors & Material Themes',
        'Markdown-to-Scene AST Compiler',
        'Full HD 1080p Embeds & Presentation Mode',
        'Stage Drop-Off Analytics & Funnels',
        'Priority Technical Support',
      ],
    },
    {
      name: 'ENTERPRISE',
      price: 'CUSTOM',
      period: 'Custom SLA & Dedicated Infrastructure',
      description: 'For enterprise organizations requiring custom 3D topologies, SSO, and dedicated hosting.',
      cta: 'Contact Sales Architects',
      path: '/register?plan=enterprise',
      featured: false,
      features: [
        'Everything in Pro Architect',
        'Custom Non-Standard 3D Topologies',
        'SAML / Okta Single Sign-On (SSO)',
        'Dedicated Global Asset Storage & Custom CDN',
        'Custom CNAME Domain Embeds',
        'SOC2 Type II Compliance & SLA',
        'Dedicated Solutions Architect',
      ],
    },
  ]

  return (
    <section id="pricing" className="relative z-20 py-28 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/10 text-blueprint-paper">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3">
            TRANSPARENT PRICING TIERS
          </p>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line mb-4">
            Start Building Your 3D Explainer Today.
          </h2>
          <p className="font-body text-sm text-chalk-line/60">
            Transparent pricing in Indian Rupees. Upgrade, downgrade, or cancel your subscription at any time.
          </p>

          {/* Billing Toggle */}
          <div className="mt-8 inline-flex items-center gap-4 rounded-full border border-chalk-line/20 bg-blueprint-ink/80 p-1.5 backdrop-blur-md">
            <button
              onClick={() => setAnnual(false)}
              className={`px-5 py-2 rounded-full font-mono text-xs uppercase tracking-widest transition-[color,background-color,border-color,opacity,transform] ${
                !annual ? 'bg-brass text-blueprint-ink font-bold' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-5 py-2 rounded-full font-mono text-xs uppercase tracking-widest transition-[color,background-color,border-color,opacity,transform] ${
                annual ? 'bg-brass text-blueprint-ink font-bold' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Annual (20% Discount)
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-20">
          {plans.map((plan) => (
            <SpatialCard
              key={plan.name}
              className={`rounded border p-8 flex flex-col justify-between relative bg-blueprint-ink/60 ${
                plan.featured
                  ? 'border-brass bg-brass/5 shadow-2xl ring-1 ring-brass/50'
                  : 'border-chalk-line/15 hover:border-chalk-line/40'
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brass text-blueprint-ink font-mono text-[9px] font-bold uppercase tracking-widest px-4 py-1 rounded">
                  MOST POPULAR ARCHITECT CHOICE
                </div>
              )}

              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60 block mb-2">
                  {plan.name}
                </span>

                <div className="mb-4">
                  <span className="font-heading text-4xl md:text-5xl font-bold text-chalk-line">{plan.price}</span>
                  <p className="font-mono text-[10px] text-chalk-line/50 mt-1 uppercase tracking-widest">{plan.period}</p>
                </div>

                <p className="font-body text-xs text-chalk-line/70 mb-6 leading-relaxed">{plan.description}</p>

                {/* Features List */}
                <div className="border-t border-chalk-line/10 pt-6 space-y-3 mb-8">
                  {plan.features.map((feat) => (
                    <div key={feat} className="flex items-start gap-2.5 font-mono text-xs text-chalk-line/80">
                      <span className="text-brass font-bold">✓</span>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                to={plan.path}
                className={`w-full text-center py-3 rounded font-mono text-xs uppercase tracking-widest font-bold transition-[color,background-color,border-color,opacity,transform] ${
                  plan.featured
                    ? 'bg-brass text-blueprint-ink hover:bg-polished-brass'
                    : 'border border-chalk-line/30 text-chalk-line hover:border-brass hover:text-brass'
                }`}
              >
                {plan.cta} →
              </Link>
            </SpatialCard>
          ))}
        </div>
      </div>
    </section>
  )
}
