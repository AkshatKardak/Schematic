import { useCallback, useEffect, useRef, useState } from 'react'

export interface IntersectionRevealOptions {
  threshold?: number
  rootMargin?: string
  once?: boolean
  disabled?: boolean
}

export interface IntersectionRevealResult<T extends HTMLElement> {
  getRef: (id: string) => (element: T | null) => void
  isRevealed: (id: string) => boolean
  revealedIds: ReadonlySet<string>
}

const DEFAULT_OPTIONS: Required<Omit<IntersectionRevealOptions, 'disabled'>> = {
  threshold: 0.12,
  rootMargin: '0px 0px -10% 0px',
  once: true,
}

/** One observer can reveal a whole section; entries are unobserved after their first reveal by default. */
export function useIntersectionReveal<T extends HTMLElement = HTMLElement>(
  options: IntersectionRevealOptions = {},
): IntersectionRevealResult<T> {
  const { threshold, rootMargin, once, disabled } = { ...DEFAULT_OPTIONS, ...options }
  const elementsRef = useRef(new Map<string, T>())
  const observerRef = useRef<IntersectionObserver | null>(null)
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (disabled || typeof IntersectionObserver === 'undefined') {
      setRevealedIds(new Set(elementsRef.current.keys()))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const newlyVisible: string[] = []
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const id = entry.target.getAttribute('data-reveal-id')
          if (!id) return
          newlyVisible.push(id)
          if (once) observer.unobserve(entry.target)
        })

        if (newlyVisible.length > 0) {
          setRevealedIds((current) => {
            const next = new Set(current)
            newlyVisible.forEach((id) => next.add(id))
            return next
          })
        }
      },
      { threshold, rootMargin },
    )

    observerRef.current = observer
    elementsRef.current.forEach((element) => observer.observe(element))
    return () => {
      observer.disconnect()
      observerRef.current = null
    }
  }, [disabled, once, rootMargin, threshold])

  const getRef = useCallback((id: string) => (element: T | null) => {
    const existing = elementsRef.current.get(id)
    if (existing && existing !== element) observerRef.current?.unobserve(existing)

    if (!element) {
      elementsRef.current.delete(id)
      return
    }

    element.setAttribute('data-reveal-id', id)
    elementsRef.current.set(id, element)
    observerRef.current?.observe(element)
  }, [])

  const isRevealed = useCallback((id: string) => revealedIds.has(id), [revealedIds])

  return { getRef, isRevealed, revealedIds }
}
