import { describe, it, expect } from 'vitest'
import {
  getMotionSettings,
  clampFrameDelta,
  getPreferredDevicePixelRatio,
  MOTION_DURATION,
} from '../lib/motion'

describe('motion helpers', () => {
  it('returns instant durations and disables animation when reducedMotion is true', () => {
    const settings = getMotionSettings(true)
    expect(settings.preference).toBe('reduced')
    expect(settings.shouldAnimate).toBe(false)
    expect(settings.entranceDuration).toBe(MOTION_DURATION.instant)
    expect(settings.interactiveDuration).toBe(MOTION_DURATION.instant)
  })

  it('returns standard durations and enables animation when reducedMotion is false', () => {
    const settings = getMotionSettings(false)
    expect(settings.preference).toBe('full')
    expect(settings.shouldAnimate).toBe(true)
    expect(settings.entranceDuration).toBe(MOTION_DURATION.slow)
    expect(settings.interactiveDuration).toBe(MOTION_DURATION.fast)
  })

  it('clamps frame delta within [0, max] bounds', () => {
    expect(clampFrameDelta(-0.5)).toBe(0)
    expect(clampFrameDelta(0.02, 0.05)).toBe(0.02)
    expect(clampFrameDelta(0.12, 0.05)).toBe(0.05)
  })

  it('clamps device pixel ratio to maximum threshold of 1.5', () => {
    // In jsdom environment, window.devicePixelRatio defaults to 1
    const dpr = getPreferredDevicePixelRatio(1.5)
    expect(dpr).toBeLessThanOrEqual(1.5)
    expect(dpr).toBeGreaterThanOrEqual(1.0)
  })
})
