/**
 * IntroProgress.tsx — Story Stepper Tabs, Sound Toggle & Skip Controls
 * ─────────────────────────────────────────────────────────────────────
 */

import { memo, useState, useEffect } from 'react'
import { INTRO_CHAPTERS } from './introConfig'
import { isSoundMuted, toggleSound, subscribeToSound, playUiClick } from '../../lib/soundEngine'

interface IntroProgressProps {
  activeStep: number
  storyProgress: number
  onGoToStep: (index: number) => void
  onSkip: () => void
}

export default memo(function IntroProgress({
  activeStep,
  storyProgress,
  onGoToStep,
  onSkip,
}: IntroProgressProps) {
  const [muted, setMuted] = useState(isSoundMuted())

  useEffect(() => {
    return subscribeToSound((m) => setMuted(m))
  }, [])

  const handleSoundToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleSound()
  }

  const handleStepClick = (index: number) => {
    playUiClick()
    onGoToStep(index)
  }

  return (
    <>
      {/* ─── Top Control Bar: Sound Lock + Stepper Tabs + Skip CTA ─── */}
      <header className="w-full flex items-center justify-between pointer-events-auto pt-16 px-4 sm:px-8 md:px-12 shrink-0 z-30">
        <div className="flex items-center gap-3">
          {/* Sound Mute Toggle */}
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-label={muted ? 'Enable sound' : 'Mute sound'}
            className="flex items-center gap-2 rounded border border-chalk-line/15 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-brass hover:border-brass/40 backdrop-blur-md transition-colors"
          >
            <div className="flex h-3 w-3.5 items-center justify-between">
              <div
                className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`}
                style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.9)' }}
              />
              <div
                className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`}
                style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.5)' }}
              />
              <div
                className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`}
                style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(1.0)' }}
              />
            </div>
            <span className="hidden sm:inline">Sound: {muted ? 'locked' : 'live'}</span>
          </button>

          {/* Active Story Step Badge */}
          <div className="flex items-center gap-1.5 rounded border border-chalk-line/15 bg-blueprint-ink/80 px-3 py-1 backdrop-blur-md font-mono text-[10px] uppercase tracking-widest">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
            <span className="text-brass font-bold">SYSTEM STORY</span>
            <span className="text-chalk-line/40">·</span>
            <span className="text-chalk-line/70">
              {String(activeStep + 1).padStart(2, '0')} / {String(INTRO_CHAPTERS.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Stepper Tabs for Desktop */}
        <div className="hidden lg:flex items-center gap-1 rounded border border-chalk-line/15 bg-blueprint-ink/80 p-0.5 backdrop-blur-md">
          {INTRO_CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              onClick={() => handleStepClick(idx)}
              className={`rounded px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-all ${
                activeStep === idx
                  ? 'bg-brass text-blueprint-ink font-bold shadow'
                  : 'text-chalk-line/60 hover:text-chalk-line hover:bg-chalk-line/5'
              }`}
            >
              {ch.stepNumber} {ch.id}
            </button>
          ))}
        </div>

        {/* Skip Intro Button */}
        <button
          type="button"
          onClick={onSkip}
          className="rounded border border-chalk-line/20 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/60 hover:text-brass hover:border-brass/40 backdrop-blur-md transition-colors"
        >
          Skip intro ↗
        </button>
      </header>

      {/* ─── Bottom Scroll Progress Guidance ─── */}
      <footer className="w-full flex flex-col items-center gap-1.5 pointer-events-auto pb-4 shrink-0 z-30">
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-chalk-line/60">
          <svg className="h-3.5 w-3.5 animate-bounce text-brass" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="2" width="14" height="20" rx="7" />
            <line x1="12" y1="6" x2="12" y2="10" />
          </svg>
          <span>SCROLL TO ADVANCE PRODUCT STORY</span>
        </div>

        <div className="h-1 w-48 sm:w-72 rounded-full bg-chalk-line/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brass via-signal-cyan to-olive-success transition-all duration-150"
            style={{ width: `${Math.max(8, storyProgress * 100)}%` }}
          />
        </div>
      </footer>
    </>
  )
})
