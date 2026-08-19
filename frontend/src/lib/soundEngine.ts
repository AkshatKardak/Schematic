/**
 * soundEngine.ts — Web Audio API sci-fi synthesizer & sound effects
 * Zero external audio files required. 100% deterministic, instant latency.
 */

type SoundListener = (muted: boolean) => void
const listeners: Set<SoundListener> = new Set()

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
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

// Sound muted state persisted in localStorage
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
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(800, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.04)

    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 0.04)
  } catch {
    // Ignore audio playback failures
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
