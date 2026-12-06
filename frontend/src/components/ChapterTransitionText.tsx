/**
 * ChapterTransitionText.tsx — Phase E2 Chapter Transition
 * ────────────────────────────────────────────────────────
 * - 150ms focus pull / title animate-in
 * - Caption types out at ~40 chars/s (capped at <= 380ms total so no transition > 400ms)
 * - Instant under prefers-reduced-motion
 */

import { useEffect, useState } from 'react'

export function ChapterTransitionText({
  title,
  caption,
  isActive,
  reducedMotion,
  titleClassName = 'mb-2 font-display text-lg sm:text-xl font-bold',
  captionClassName = 'font-body text-sm leading-relaxed text-chalk-line',
}: {
  title: string
  caption: string
  isActive: boolean
  reducedMotion: boolean
  titleClassName?: string
  captionClassName?: string
}) {
  const [visibleChars, setVisibleChars] = useState(reducedMotion ? caption.length : 0)
  const [focusedIn, setFocusedIn] = useState(reducedMotion || !isActive)

  useEffect(() => {
    if (reducedMotion || !isActive) {
      setVisibleChars(caption.length)
      setFocusedIn(true)
      return
    }

    setFocusedIn(false)
    setVisibleChars(0)

    const focusTimer = window.setTimeout(() => setFocusedIn(true), 20)

    // ~40 chars/s, strictly bounded <= 380ms total transition
    const totalMs = Math.min(380, Math.max(120, Math.round((caption.length / 40) * 1000)))
    const steps = Math.max(1, Math.min(20, caption.length))
    const stepMs = totalMs / steps
    let step = 0

    const interval = window.setInterval(() => {
      step += 1
      const nextCount = Math.min(caption.length, Math.ceil((step / steps) * caption.length))
      setVisibleChars(nextCount)
      if (step >= steps) {
        window.clearInterval(interval)
      }
    }, stepMs)

    return () => {
      window.clearTimeout(focusTimer)
      window.clearInterval(interval)
    }
  }, [title, caption, isActive, reducedMotion])

  return (
    <div className={reducedMotion ? '' : `transition-all duration-150 ${focusedIn ? 'opacity-100 translate-y-0 scale-100' : 'opacity-70 translate-y-1 scale-[0.985]'}`}>
      <h2 className={titleClassName}>{title}</h2>
      <p className={captionClassName}>
        {isActive && !reducedMotion ? caption.slice(0, visibleChars) : caption}
      </p>
    </div>
  )
}
