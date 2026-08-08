import { useEffect, useState, useRef } from 'react'

export interface SpatialPointer {
  x: number        // Normalized -1 to 1 (left to right)
  y: number        // Normalized -1 to 1 (top to bottom)
  rotateX: number  // Tilt degrees around X axis (-15 to 15)
  rotateY: number  // Tilt degrees around Y axis (-15 to 15)
  px: number       // Parallax pixel offset X (-30 to 30)
  py: number       // Parallax pixel offset Y (-30 to 30)
}

/**
 * Custom hook for smooth AR/VR spatial pointer movement tracking with inertia (lerp).
 * Returns real-time normalized pointer positions and calculated 3D tilt/parallax parameters.
 */
export function useSpatialPointer(sensitivity = 1.0): SpatialPointer {
  const [pointer, setPointer] = useState<SpatialPointer>({
    x: 0,
    y: 0,
    rotateX: 0,
    rotateY: 0,
    px: 0,
    py: 0,
  })

  const targetRef = useRef({ x: 0, y: 0 })
  const currentRef = useRef({ x: 0, y: 0 })
  const animFrameRef = useRef<number | null>(null)

  useEffect(() => {
    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      let clientX = 0
      let clientY = 0

      if ('touches' in e && e.touches.length > 0) {
        clientX = e.touches[0].clientX
        clientY = e.touches[0].clientY
      } else if ('clientX' in e) {
        clientX = e.clientX
        clientY = e.clientY
      } else {
        return
      }

      const normX = ((clientX / window.innerWidth) * 2 - 1) * sensitivity
      const normY = ((clientY / window.innerHeight) * 2 - 1) * sensitivity

      targetRef.current = {
        x: Math.max(-1, Math.min(1, normX)),
        y: Math.max(-1, Math.min(1, normY)),
      }
    }

    const updatePointer = () => {
      // Smooth lerp for liquid AR/VR feel
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.08
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.08

      const curX = currentRef.current.x
      const curY = currentRef.current.y

      setPointer({
        x: curX,
        y: curY,
        rotateX: -curY * 12,  // Mouse down -> tilt upper edge back
        rotateY: curX * 12,   // Mouse right -> tilt right edge forward
        px: curX * 24,
        py: curY * 24,
      })

      animFrameRef.current = requestAnimationFrame(updatePointer)
    }

    window.addEventListener('mousemove', handlePointerMove, { passive: true })
    window.addEventListener('touchmove', handlePointerMove, { passive: true })

    animFrameRef.current = requestAnimationFrame(updatePointer)

    return () => {
      window.removeEventListener('mousemove', handlePointerMove)
      window.removeEventListener('touchmove', handlePointerMove)
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current)
      }
    }
  }, [sensitivity])

  return pointer
}
