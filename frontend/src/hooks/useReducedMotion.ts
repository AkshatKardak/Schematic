import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function getReducedMotionPreference(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches
}

export default function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(getReducedMotionPreference)

  useEffect(() => {
    const mediaQuery = window.matchMedia(QUERY)
    const updatePreference = () => setReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  return reducedMotion
}
