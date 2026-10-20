export interface PlanLimits {
  max_workspaces: number
  max_projects: number
  max_scenes_per_project: number
  monthly_ai_generations: number
  exports_allowed: boolean
  badge_removed: boolean
  og_image_generation: boolean
  narration_and_notes: boolean
  max_seats: number
  api_access: boolean
  collaboration: boolean
  analytics_history_days: number
  support_tier: string
}

export interface PlanTier {
  code: string
  name: string
  tagline: string
  price_inr: number
  annual_price_inr: number
  currency: string
  interval: string
  recommended: boolean
  features: string[]
  limits: PlanLimits
}

export const FALLBACK_PLANS: PlanTier[] = [
  {
    code: 'free',
    name: 'Free',
    tagline: 'Exploratory Architecture CAD',
    price_inr: 0,
    annual_price_inr: 0,
    currency: 'INR',
    interval: 'month',
    recommended: false,
    features: [
      '1 workspace',
      'Up to 2 projects',
      'Up to 3 scenes per project',
      '10 AI generations / month',
      'Interactive public viewer (with "Made with Schematic" badge)',
      'Community Discord support',
    ],
    limits: {
      max_workspaces: 1,
      max_projects: 2,
      max_scenes_per_project: 3,
      monthly_ai_generations: 10,
      exports_allowed: false,
      badge_removed: false,
      og_image_generation: false,
      narration_and_notes: false,
      max_seats: 1,
      api_access: false,
      collaboration: false,
      analytics_history_days: 0,
      support_tier: 'community',
    },
  },
  {
    code: 'solo',
    name: 'Solo',
    tagline: 'The Affordable Professional Plan',
    price_inr: 299,
    annual_price_inr: 2499,
    currency: 'INR',
    interval: 'month',
    recommended: true,
    features: [
      '1 workspace',
      'Up to 10 projects',
      'Unlimited scenes',
      '100 AI generations / month',
      '"Made with Schematic" badge removed',
      'Custom shareable public links',
      'High-fidelity PDF & PPTX vector exports',
      '30-day analytics history',
      'Direct email support',
    ],
    limits: {
      max_workspaces: 1,
      max_projects: 10,
      max_scenes_per_project: -1,
      monthly_ai_generations: 100,
      exports_allowed: true,
      badge_removed: true,
      og_image_generation: false,
      narration_and_notes: false,
      max_seats: 1,
      api_access: false,
      collaboration: false,
      analytics_history_days: 30,
      support_tier: 'email',
    },
  },
  {
    code: 'pro',
    name: 'Pro',
    tagline: 'Full Architectural Mastery & Automation',
    price_inr: 699,
    annual_price_inr: 5999,
    currency: 'INR',
    interval: 'month',
    recommended: false,
    features: [
      '1 workspace',
      'Unlimited projects & scenes',
      '500 AI generations / month',
      'Priority AI queue & rapid synthesis',
      'Full analytics history & heatmaps',
      'Automated 1200x630 OpenGraph blueprint previews',
      'Stage narration audio & private presenter notes',
      'Developer API keys (sk_...) & programmatic export',
      'Priority email & chat support',
    ],
    limits: {
      max_workspaces: 1,
      max_projects: -1,
      max_scenes_per_project: -1,
      monthly_ai_generations: 500,
      exports_allowed: true,
      badge_removed: true,
      og_image_generation: true,
      narration_and_notes: true,
      max_seats: 1,
      api_access: true,
      collaboration: false,
      analytics_history_days: -1,
      support_tier: 'priority',
    },
  },
  {
    code: 'team',
    name: 'Team',
    tagline: 'Real-time Collaboration for Engineering Teams',
    price_inr: 1499,
    annual_price_inr: 12999,
    currency: 'INR',
    interval: 'month',
    recommended: false,
    features: [
      'Everything in Pro',
      '5 team member seats included',
      'Shared workspace with RBAC (Owner, Editor, Viewer)',
      'Real-time multiplayer cursor & node presence',
      'Immutable audit logs & version diffs',
      'Dedicated Slack / Discord channel support',
    ],
    limits: {
      max_workspaces: 5,
      max_projects: -1,
      max_scenes_per_project: -1,
      monthly_ai_generations: 1000,
      exports_allowed: true,
      badge_removed: true,
      og_image_generation: true,
      narration_and_notes: true,
      max_seats: 5,
      api_access: true,
      collaboration: true,
      analytics_history_days: -1,
      support_tier: 'dedicated',
    },
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    tagline: 'Sovereign Deployment, SSO & Enterprise Governance',
    price_inr: 0,
    annual_price_inr: 0,
    currency: 'INR',
    interval: 'custom',
    recommended: false,
    features: [
      'Unlimited workspaces & seats',
      'SAML / OIDC Single Sign-On',
      'On-premise / VPC air-gapped deployment',
      'Custom SLA & 99.99% uptime guarantee',
      'Custom AI model fine-tuning & local LLM adapters',
      'Dedicated solutions architect',
    ],
    limits: {
      max_workspaces: -1,
      max_projects: -1,
      max_scenes_per_project: -1,
      monthly_ai_generations: -1,
      exports_allowed: true,
      badge_removed: true,
      og_image_generation: true,
      narration_and_notes: true,
      max_seats: -1,
      api_access: true,
      collaboration: true,
      analytics_history_days: -1,
      support_tier: 'sla',
    },
  },
]
