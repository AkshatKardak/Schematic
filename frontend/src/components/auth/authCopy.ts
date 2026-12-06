export type AuthVariant = 'login' | 'register'

export interface AuthCopySpec {
  eyebrow: string
  headline: string
  subline: string
  points: readonly [string, string, string]
  footer: string
}

export const AUTH_BRAND = {
  name: 'SCHEMATIC',
  tagline: 'Explain anything in 3D',
} as const

export const AUTH_COPY: Record<AuthVariant, AuthCopySpec> = {
  login: {
    eyebrow: 'Welcome back',
    headline: 'Your stories are right where you left them.',
    subline: 'Pick up your 3D explainers and keep building.',
    points: [
      'Everything saves on its own',
      'Share a link, no sign-up to watch',
      'Change anything by just typing',
    ],
    footer: 'Takes a few seconds.',
  },
  register: {
    eyebrow: 'Free to start',
    headline: 'Turn any idea into a 3D story.',
    subline: 'Type one sentence. Watch it come to life.',
    points: [
      'No design skills needed',
      'No credit card',
      'Share it with one link',
    ],
    footer: 'Your first story is ready in under a minute.',
  },
}
