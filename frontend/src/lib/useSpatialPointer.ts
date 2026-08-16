import { useEffect, useRef, useState } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'

export interface SpatialPointer {
  x: number
  y: number
  rotateX: number
  rotateY: number
  px: number
  py: number
}

const RESTING_POINTER: SpatialPointer = {
  x: 0,
  y: 0,
  rotateX: 0,
  rotateY: 0,
  px: 0,
  py: 0,
}

function toSpatialPointer(clientX: number, clientY: number, sensitivity: number): SpatialPointer {
  const x = Math.max(-1, Math.min(1, ((clientX / window.innerWidth) * 2 - 1) * sensitivity))
  const y = Math.max(-1, Math.min(1, ((clientY / window.innerHeight) * 2 - 1) * sensitivity))

  return {
    x,
    y,
    rotateX: -y * 8,
    rotateY: x * 8,
    px: x * 16,
    py: y * 16,
  }
}

/** Pointer-driven decoration with no perpetual RAF loop. */
export function useSpatialPointer(sensitivity = 1.0): SpatialPointer {
  const reducedMotion = useReducedMotion()
  const [pointer, setPointer] = useState<SpatialPointer>(RESTING_POINTER)
  const frameRef = useRef<number | null>(null)
  const latestPosition = useRef({ clientX: 0, clientY: 0 })

  useEffect(() => {
    if (reducedMotion) return

    const commitPointer = () => {
      frameRef.current = null
      const { clientX, clientY } = latestPosition.current
      setPointer(toSpatialPointer(clientX, clientY, sensitivity))
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      latestPosition.current = { clientX: event.clientX, clientY: event.clientY }
      if (frameRef.current === null) frameRef.current = requestAnimationFrame(commitPointer)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }, [reducedMotion, sensitivity])

  return reducedMotion ? RESTING_POINTER : pointer
}
