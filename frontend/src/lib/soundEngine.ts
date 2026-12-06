/**
 * soundEngine.ts — Web Audio API sci-fi synthesizer & sound effects
 * Zero external audio files required. 100% deterministic, instant latency.
 */

type SoundListener = (muted: boolean) => void
const listeners: Set<SoundListener> = new Set()

const MASTER_VOLUME = 0.35
let audioCtx: AudioContext | null = null
let hasUserGesture = false
let explicitlyEnabled = false
let gestureListenerAttached = false

function attachGestureGate(): void {
  if (typeof window === 'undefined' || gestureListenerAttached) return
  gestureListenerAttached = true
  const onGesture = () => {
    hasUserGesture = true
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
  }
  window.addEventListener('pointerdown', onGesture, { passive: true })
  window.addEventListener('keydown', onGesture, { passive: true })
  window.addEventListener('touchstart', onGesture, { passive: true })
}

attachGestureGate()

function isReducedMotionBlocked(): boolean {
  if (explicitlyEnabled || typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !hasUserGesture) return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

// Sound muted state persisted in localStorage (muted by default)
let isMuted = true
try {
  const stored = localStorage.getItem('schematic-sound-muted')
  if (stored !== null) {
    isMuted = stored === '1'
  }
} catch {
  isMuted = true
}

export function isSoundMuted(): boolean {
  return isMuted
}

export function setSoundMuted(muted: boolean): void {
  isMuted = muted
  if (!muted) {
    hasUserGesture = true
    explicitlyEnabled = true
  }
  try {
    localStorage.setItem('schematic-sound-muted', muted ? '1' : '0')
  } catch {
    // Ignore localStorage errors
  }
  listeners.forEach((fn) => fn(muted))
  if (!muted) {
    getAudioContext()
    playUnlockChime()
  }
}

export function toggleSound(): boolean {
  setSoundMuted(!isMuted)
  return isMuted
}

export function subscribeToSound(fn: SoundListener): () => void {
  listeners.add(fn)
  fn(isMuted)
  return () => listeners.delete(fn)
}

/** Play short UI click / tick sound */
export function playUiClick(): void {
  if (isMuted || isReducedMotionBlocked()) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(800, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.04)

    gain.gain.setValueAtTime(0.08 * MASTER_VOLUME, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 0.04)
  } catch {
    // Ignore audio playback failures
  }
}

/** Soft click + camera whoosh on chapter change */
export function playChapterChangeSound(): void {
  if (isMuted || isReducedMotionBlocked()) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(260, now)
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14)
    gain.gain.setValueAtTime(0.09 * MASTER_VOLUME, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.16)
  } catch {
    // Ignore audio errors
  }
}

/** Semantic tone keyed to chapter/failure action (pays, fails, recovers) */
export function playActionTone(action: string): void {
  if (isMuted || isReducedMotionBlocked()) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    if (action === 'pays') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(880, now)
      osc.frequency.setValueAtTime(1318.5, now + 0.06)
      gain.gain.setValueAtTime(0.11 * MASTER_VOLUME, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.2)
    } else if (action === 'fails') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(300, now)
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.24)
      gain.gain.setValueAtTime(0.12 * MASTER_VOLUME, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (action === 'recovers') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.setValueAtTime(659.25, now + 0.07)
      gain.gain.setValueAtTime(0.1 * MASTER_VOLUME, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.24)
    }
  } catch {
    // Ignore audio errors
  }
}

/** Step resolution tick in checklist */
export function playStepTick(stepIndex = 0): void {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const baseFreq = 440 + stepIndex * 110
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, ctx.currentTime + 0.08)

    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 0.08)
  } catch {
    // Ignore audio errors
  }
}

/** Sound unlock confirmation chime */
export function playUnlockChime(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const chord = [523.25, 659.25, 783.99, 1046.5] // C Major arpeggio
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.04)

      gain.gain.setValueAtTime(0.08, now + idx * 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.25)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now + idx * 0.04)
      osc.stop(now + idx * 0.04 + 0.25)
    })
  } catch {
    // Ignore
  }
}

/** Sub-bass boot / launch warp sound */
export function playWarpLaunchSound(): void {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime

    // Low sub rumble
    const subOsc = ctx.createOscillator()
    const subGain = ctx.createGain()
    subOsc.type = 'sawtooth'
    subOsc.frequency.setValueAtTime(120, now)
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.5)

    subGain.gain.setValueAtTime(0.15, now)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5)

    subOsc.connect(subGain)
    subGain.connect(ctx.destination)
    subOsc.start(now)
    subOsc.stop(now + 0.5)

    // High sweep
    const sweepOsc = ctx.createOscillator()
    const sweepGain = ctx.createGain()
    sweepOsc.type = 'sine'
    sweepOsc.frequency.setValueAtTime(300, now)
    sweepOsc.frequency.exponentialRampToValueAtTime(1400, now + 0.4)

    sweepGain.gain.setValueAtTime(0.1, now)
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)

    sweepOsc.connect(sweepGain)
    sweepGain.connect(ctx.destination)
    sweepOsc.start(now)
    sweepOsc.stop(now + 0.45)
  } catch {
    // Ignore
  }
}

/** Post-Login Authorization Success Sequence */
export function playLoginSuccessSound(): void {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const notes = [440, 554.37, 659.25, 880, 1108.73] // A Major arpeggio + octave

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.08)

      gain.gain.setValueAtTime(0.12, now + idx * 0.08)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now + idx * 0.08)
      osc.stop(now + idx * 0.08 + 0.4)
    })
  } catch {
    // Ignore
  }
}
