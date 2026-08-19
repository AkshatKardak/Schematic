/**
 * IntroStory.tsx — Master Sticky Intro Story Experience
 * ─────────────────────────────────────────────────────
 * Orchestrates the scroll-pinned visual stage, 3D living graph,
 * narrative overlays, and step transitions after the loader.
 */

import { memo, useCallback } from 'react'
import { INTRO_CHAPTERS } from './introConfig'
import { useIntroController } from './useIntroController'
import IntroScene from './IntroScene'
import IntroNarrative from './IntroNarrative'
import IntroProgress from './IntroProgress'
import CanvasErrorBoundary from '../CanvasErrorBoundary'

const TOTAL_STORY_PAGES = 4.5

export default memo(function IntroStory() {
  const {
    activeStep,
    storyProgress,
    reducedMotion,
    skipIntro,
    goToStep,
  } = useIntroController()

  const handleNext = useCallback(() => {
    if (activeStep < INTRO_CHAPTERS.length - 1) {
      goToStep(activeStep + 1)
    } else {
      const target = document.getElementById('cockpit-hero') || document.getElementById('product')
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }, [activeStep, goToStep])

  const handlePrev = useCallback(() => {
    if (activeStep > 0) {
      goToStep(activeStep - 1)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [activeStep, goToStep])

  return (
    <section
      id="intro-story-container"
      className="relative w-full bg-blueprint-ink"
      style={{
        minHeight: reducedMotion ? 'auto' : `${TOTAL_STORY_PAGES * 100}vh`,
      }}
      aria-label="Schematic Product Story"
    >
      {/* ─── Pinned Sticky Stage Viewport ─── */}
      <div
        className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between"
        style={{ height: '100svh' }}
      >
        {/* 1. Persistent 3D / Fallback Living Graph Canvas */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <CanvasErrorBoundary
            fallback={
              <div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">
                System topology preview active
              </div>
            }
          >
            <IntroScene activeStep={activeStep} storyProgress={storyProgress} />
          </CanvasErrorBoundary>
        </div>

        {/* 2. Top Header Stepper & Controls */}
        <IntroProgress
          activeStep={activeStep}
          storyProgress={storyProgress}
          onGoToStep={goToStep}
          onSkip={skipIntro}
        />

        {/* 3. Center Narrative Overlays & Interactive Action Cards */}
        <main className="relative z-20 my-auto flex items-center justify-center min-h-0 shrink py-2">
          <IntroNarrative
            activeStep={activeStep}
            onNext={handleNext}
            onPrev={handlePrev}
          />
        </main>
      </div>
    </section>
  )
})
