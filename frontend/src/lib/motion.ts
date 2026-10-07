export type MotionPreference = 'full' | 'reduced'

export interface MotionSettings {
  preference: MotionPreference
  shouldAnimate: boolean
  entranceDuration: number
  interactiveDuration: number
}

export const ANIMATION_EASING = {
  entrance: 'cubic-bezier(0.16, 1, 0.3, 1)',
  exit: 'cubic-bezier(0.7, 0, 0.84, 0)',
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  linear: 'linear',
} as const

export const GSAP_MOTION = {
  ease: 'power2.out',
  easeExpo: 'expo.out',
  easeSplineSegment: 'power2.inOut',
  scrub: 1.5,
  idleRotationSpeed: 0.06, // rad/s (spec: 0.04-0.08 rad/s)
  minDurationMs: 400,
  maxDurationMs: 1200,
  dprCap: 1.5,
} as const

export const MOTION_DURATION = {
  instant: 0,
  fast: 140,
  normal: 240,
  slow: 440,
  page: 500,
} as const

export function getMotionSettings(reducedMotion: boolean): MotionSettings {
  return {
    preference: reducedMotion ? 'reduced' : 'full',
    shouldAnimate: !reducedMotion,
    entranceDuration: reducedMotion ? MOTION_DURATION.instant : MOTION_DURATION.slow,
    interactiveDuration: reducedMotion ? MOTION_DURATION.instant : MOTION_DURATION.fast,
  }
}

export function clampFrameDelta(delta: number, maximum = 0.05): number {
  return Math.min(Math.max(delta, 0), maximum)
}

export function getPreferredDevicePixelRatio(maximum = 1.5): number {
  if (typeof window === 'undefined') return 1
  return Math.min(window.devicePixelRatio || 1, maximum)
}
