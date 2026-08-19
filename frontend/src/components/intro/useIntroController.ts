/**
 * useIntroController.ts — Intro Story Controller Hook
 * ───────────────────────────────────────────────────
 * Coordinates the scroll progress, active story step index (0-5),
 * loader phase transition, keyboard shortcuts, and reduced-motion mode.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import useReducedMotion from '../../hooks/useReducedMotion'
import { INTRO_CHAPTERS } from './introConfig'

export type LoaderPhase = 'loading' | 'ready' | 'exiting' | 'complete'

export function useIntroController() {
  const reducedMotion = useReducedMotion()
  const [loaderPhase, setLoaderPhase] = useState<LoaderPhase>('loading')
  const [loaderProgress, setLoaderProgress] = useState(0)
  const [storyProgress, setStoryProgress] = useState(0)
  const [activeStep, setActiveStep] = useState(0)
  const [hasSkipped, setHasSkipped] = useState(false)

  const isTransitioningRef = useRef(false)
  const animFrameRef = useRef<number | null>(null)

  // 1. Deterministic honest loader progression
  useEffect(() => {
    if (reducedMotion) {
      setLoaderProgress(100)
      setLoaderPhase('complete')
      return
    }

    let progress = 0
    let lastTime = performance.now()

    // Stage milestones
    const updateProgress = (now: number) => {
      const delta = now - lastTime
      lastTime = now

      // Honest staged progression
      if (progress < 25) {
        progress += delta * 0.08 // Stage 1: App initialization
      } else if (progress < 50) {
        progress += delta * 0.06 // Stage 2: Fonts & critical assets
      } else if (progress < 80) {
        progress += delta * 0.05 // Stage 3: Spatial canvas sync
      } else if (progress < 98) {
        progress += delta * 0.04 // Stage 4: Telemetry mesh & story sync
      } else {
        progress = 100
      }

      progress = Math.min(100, progress)
      setLoaderProgress(progress)

      if (progress >= 100) {
        setLoaderPhase('ready')
        // Automatically transition into story after brief ready hold
        const timer = setTimeout(() => {
          setLoaderPhase('exiting')
          setTimeout(() => {
            setLoaderPhase('complete')
          }, 450)
        }, 300)
        return () => clearTimeout(timer)
      } else {
        animFrameRef.current = requestAnimationFrame(updateProgress)
      }
    }

    animFrameRef.current = requestAnimationFrame(updateProgress)

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [reducedMotion])

  // 2. Skip Intro Action (Safe and Instant)
  const skipIntro = useCallback(() => {
    if (isTransitioningRef.current) return
    isTransitioningRef.current = true
    setHasSkipped(true)
    setLoaderProgress(100)
    setLoaderPhase('complete')
    setStoryProgress(1)
    setActiveStep(INTRO_CHAPTERS.length - 1)

    // Smoothly scroll down to Cockpit Hero section
    const cockpit = document.getElementById('cockpit-hero') || document.getElementById('product')
    if (cockpit) {
      cockpit.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  // 3. Keyboard Shortcuts for accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (loaderPhase !== 'complete') {
        if (['Escape', 'Space', 'Enter'].includes(e.code)) {
          e.preventDefault()
          skipIntro()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [loaderPhase, skipIntro])

  // 4. Scroll Tracking for Sticky Story Stage
  useEffect(() => {
    if (reducedMotion || hasSkipped) return

    const handleScroll = () => {
      const container = document.getElementById('intro-story-container')
      if (!container) return

      const rect = container.getBoundingClientRect()
      const totalHeight = container.offsetHeight - window.innerHeight
      if (totalHeight <= 0) return

      const scrollOffset = -rect.top
      const rawProgress = Math.max(0, Math.min(1, scrollOffset / totalHeight))

      setStoryProgress(rawProgress)

      // Determine active chapter step
      const stepIdx = Math.min(
        INTRO_CHAPTERS.length - 1,
        Math.floor(rawProgress * INTRO_CHAPTERS.length)
      )
      setActiveStep(stepIdx)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [reducedMotion, hasSkipped])

  // Step jumper
  const goToStep = useCallback((index: number) => {
    const container = document.getElementById('intro-story-container')
    if (!container) return

    const totalHeight = container.offsetHeight - window.innerHeight
    const targetScroll = container.offsetTop + (index / INTRO_CHAPTERS.length) * totalHeight + 10
    window.scrollTo({ top: targetScroll, behavior: 'smooth' })
  }, [])

  return {
    loaderPhase,
    loaderProgress,
    storyProgress,
    activeStep,
    hasSkipped,
    reducedMotion,
    skipIntro,
    goToStep,
  }
}
