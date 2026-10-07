import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function PricingSection() {
  const [annual, setAnnual] = useState(false)

  const plans = [
    {
      id: 'starter',
      name: 'BUILDER',
      price: '₹0',
      period: 'Free Forever',
      description: 'For developers exploring 3D schematic storytelling.',
      cta: 'Get Started Free',
      path: '/register',
      pro: false,
      features: [
        '1 Active 3D Schematic Scene',
        'Linear Pipeline Template',
        'Standard 3D Camera Controls',
        '720p Resolution Player Embed',
        'Community Support',
      ],
    },
    {
      id: 'pro',
      name: 'PRO ARCHITECT',
      price: annual ? '₹1,599' : '₹1,999',
      period: annual ? 'per month, billed annually' : 'per month, billed monthly',
      description: 'For product managers and engineering teams presenting to stakeholders.',
      cta: 'Start 14-Day Free Trial',
      path: '/register?plan=pro',
      pro: true, // Pro differentiated by 1px brass border ONLY
      features: [
        'Unlimited 3D Schematic Scenes',
        'All 8 Flow Topologies',
        'Faceted Brass Packet Animation Tuning',
        'Custom Brand Colors & Material Themes',
        'Markdown-to-Scene AST Compiler',
        'Full HD 1080p Embeds & Presenter Mode',
        'Stage Drop-Off Analytics',
        'Priority Technical Support',
      ],
    },
    {
      id: 'enterprise',
      name: 'ENTERPRISE',
      price: 'CUSTOM',
      period: 'Custom SLA & Infrastructure',
      description: 'For organizations requiring custom topologies, SSO, and dedicated hosting.',
      cta: 'Contact Sales',
      path: '/register?plan=enterprise',
      pro: false,
      features: [
        'Everything in Pro Architect',
        'Custom 3D Topologies',
        'SAML / Okta Single Sign-On (SSO)',
        'Dedicated Asset Storage & CDN',
        'Custom Domain Embeds',
        'SOC2 Compliance & SLA',
        'Dedicated Solutions Architect',
      ],
    },
  ]

  return (
    <section id="pricing" className="relative z-20 py-24 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/20 text-blueprint-paper">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-2">
            TRANSPARENT PRICING TIERS
          </p>
          <h2 className="font-display font-bold text-2xl md:text-4xl uppercase tracking-tight text-chalk-line mb-3">
            Predictable Architectural Pricing.
          </h2>
          <p className="font-display text-xs md:text-sm text-chalk-line/70">
            Transparent pricing in Indian Rupees. Upgrade, downgrade, or cancel at any time.
          </p>

          {/* Billing Toggle (no backdrop blur) */}
          <div className="mt-6 inline-flex items-center gap-2 rounded-sm border border-chalk-line/20 bg-blueprint-ink p-1">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-sm font-mono text-xs uppercase tracking-widest transition-colors ${
                !annual ? 'bg-brass text-blueprint-ink font-bold' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-sm font-mono text-xs uppercase tracking-widest transition-colors ${
                annual ? 'bg-brass text-blueprint-ink font-bold' : 'text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              Annual (20% Off)
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid: No filled cards. Pro differentiated by 1px brass border ONLY. */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-sm p-6 sm:p-8 flex flex-col justify-between bg-blueprint-ink transition-colors ${
                plan.pro
                  ? 'border border-brass'
                  : 'border border-chalk-line/25'
              }`}
            >
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60 block mb-2">
                  {plan.name}
                </span>

                <div className="mb-4">
                  <span className="font-display text-3xl sm:text-4xl font-bold text-chalk-line">{plan.price}</span>
                  <p className="font-mono text-[10px] text-chalk-line/50 mt-1 uppercase tracking-widest">{plan.period}</p>
                </div>

                <p className="font-display text-xs text-chalk-line/70 mb-6 leading-relaxed">{plan.description}</p>

                {/* Features List */}
                <div className="border-t border-chalk-line/10 pt-5 space-y-2.5 mb-8">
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
                className={`w-full text-center py-2.5 rounded-sm font-mono text-xs uppercase tracking-widest font-bold transition-colors ${
                  plan.pro
                    ? 'btn-brass justify-center'
                    : 'border border-chalk-line/30 text-chalk-line hover:border-brass hover:text-brass'
                }`}
              >
                {plan.cta} →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
