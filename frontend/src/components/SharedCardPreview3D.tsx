/**
 * SharedCardPreview3D.tsx — Phase D Dashboard Card 3D Thumbnails
 * ───────────────────────────────────────────────────────────────
 * Renders static SVG topology preview by default on each card.
 * On hover, a SINGLE shared offscreen WebGLRenderer renders live 3D
 * nodes + links and blits frames into the hovered card's 2D <canvas>.
 * Guarantees max 1 WebGL context across N cards, 0 allocations per frame,
 * and full renderer.dispose() on unmount.
 */

import { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'

interface SharedPreviewController {
  renderer: THREE.WebGLRenderer | null
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  group: THREE.Group
  nodeMeshes: THREE.Mesh[]
  rafId: number | null
  activeCanvas: HTMLCanvasElement | null
  activeSeed: number
}

function hashSeed(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function useSharedCardPreviewRenderer() {
  const ctrlRef = useRef<SharedPreviewController | null>(null)

  useEffect(() => {
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#071322')

    const camera = new THREE.PerspectiveCamera(42, 2, 0.1, 50)
    camera.position.set(0, 2.2, 5.2)
    camera.lookAt(0, 0, 0)

    const ambient = new THREE.AmbientLight('#ffffff', 0.85)
    const dir = new THREE.DirectionalLight('#4CB8C4', 1.4)
    dir.position.set(4, 6, 4)
    scene.add(ambient, dir)

    const group = new THREE.Group()
    scene.add(group)

    const geo = new THREE.OctahedronGeometry(0.42, 0)
    const matPrimary = new THREE.MeshStandardMaterial({ color: '#4CB8C4', emissive: '#164E63', emissiveIntensity: 0.7 })
    const matAccent = new THREE.MeshStandardMaterial({ color: '#A67C3D', emissive: '#78350F', emissiveIntensity: 0.6 })
    const nodeMeshes: THREE.Mesh[] = []

    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geo, i % 2 === 0 ? matPrimary : matAccent)
      m.position.set((i - 1.5) * 1.35, 0, (i % 2 === 0 ? 1 : -1) * 0.45)
      group.add(m)
      nodeMeshes.push(m)
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.025, 0, 0.45),
      new THREE.Vector3(-0.675, 0, -0.45),
      new THREE.Vector3(0.675, 0, 0.45),
      new THREE.Vector3(2.025, 0, -0.45),
    ])
    const lineMat = new THREE.LineBasicMaterial({ color: '#4CB8C4', transparent: true, opacity: 0.7 })
    const line = new THREE.Line(lineGeo, lineMat)
    group.add(line)

    let renderer: THREE.WebGLRenderer | null = null
    if (typeof WebGLRenderingContext !== 'undefined' && !/jsdom/i.test(navigator.userAgent || '')) {
      try {
        const offscreen = document.createElement('canvas')
        offscreen.width = 320
        offscreen.height = 160
        renderer = new THREE.WebGLRenderer({ canvas: offscreen, antialias: true, alpha: false, powerPreference: 'low-power' })
        renderer.setSize(320, 160, false)
      } catch {
        renderer = null
      }
    }

    const ctrl: SharedPreviewController = {
      renderer,
      scene,
      camera,
      group,
      nodeMeshes,
      rafId: null,
      activeCanvas: null,
      activeSeed: 0,
    }
    ctrlRef.current = ctrl

    return () => {
      if (ctrl.rafId !== null) cancelAnimationFrame(ctrl.rafId)
      geo.dispose()
      lineGeo.dispose()
      matPrimary.dispose()
      matAccent.dispose()
      lineMat.dispose()
      if (ctrl.renderer) {
        ctrl.renderer.dispose()
      }
      ctrlRef.current = null
    }
  }, [])

  const startHover = useCallback((targetCanvas: HTMLCanvasElement | null, projectId: string) => {
    const ctrl = ctrlRef.current
    if (!ctrl || !targetCanvas) return
    ctrl.activeCanvas = targetCanvas
    ctrl.activeSeed = hashSeed(projectId)

    const tick = (nowMs: number) => {
      const c = ctrlRef.current
      if (!c || c.activeCanvas !== targetCanvas) return
      const t = nowMs * 0.001
      c.group.rotation.y = t * 0.65 + (c.activeSeed % 7) * 0.3
      for (let i = 0; i < c.nodeMeshes.length; i++) {
        c.nodeMeshes[i].position.y = Math.sin(t * 2.2 + i + (c.activeSeed % 5)) * 0.16
        c.nodeMeshes[i].rotation.y = t * 1.1
      }
      if (c.renderer) {
        c.renderer.render(c.scene, c.camera)
        const ctx = targetCanvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(c.renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height)
        }
      }
      c.rafId = requestAnimationFrame(tick)
    }

    if (ctrl.rafId !== null) cancelAnimationFrame(ctrl.rafId)
    ctrl.rafId = requestAnimationFrame(tick)
  }, [])

  const stopHover = useCallback((targetCanvas?: HTMLCanvasElement | null) => {
    const ctrl = ctrlRef.current
    if (!ctrl) return
    if (targetCanvas && ctrl.activeCanvas !== targetCanvas) return
    ctrl.activeCanvas = null
    if (ctrl.rafId !== null) {
      cancelAnimationFrame(ctrl.rafId)
      ctrl.rafId = null
    }
  }, [])

  return { startHover, stopHover }
}

export function CardThumbnailPreview({
  projectId,
  isHovered,
  onHoverStart,
  onHoverEnd,
}: {
  projectId: string
  isHovered: boolean
  onHoverStart: (canvas: HTMLCanvasElement | null, projectId: string) => void
  onHoverEnd: (canvas?: HTMLCanvasElement | null) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (isHovered) {
      onHoverStart(canvasRef.current, projectId)
    } else {
      onHoverEnd(canvasRef.current)
    }
  }, [isHovered, projectId, onHoverStart, onHoverEnd])

  return (
    <div className="relative mb-4 h-24 w-full overflow-hidden rounded border border-chalk-line/10 bg-[#071322]">
      {/* Static vector preview shown by default */}
      <svg
        viewBox="0 0 320 120"
        className={`h-full w-full transition-opacity duration-200 ${isHovered ? 'opacity-0' : 'opacity-100'}`}
        aria-hidden="true"
        data-testid={`card-static-preview-${projectId}`}
      >
        <path d="M40 60 L120 38 L200 78 L280 56" stroke="#4CB8C4" strokeWidth="1.5" strokeOpacity="0.45" fill="none" />
        <circle cx="40" cy="60" r="8" fill="#4CB8C4" fillOpacity="0.75" />
        <rect x="112" y="30" width="16" height="16" rx="3" fill="#A67C3D" fillOpacity="0.85" />
        <circle cx="200" cy="78" r="8" fill="#4CB8C4" fillOpacity="0.75" />
        <rect x="272" y="48" width="16" height="16" rx="3" fill="#6E8B5C" fillOpacity="0.85" />
      </svg>

      {/* 2D blit target driven by the single shared offscreen WebGL renderer */}
      <canvas
        ref={canvasRef}
        width={320}
        height={160}
        data-testid={`card-live-preview-${projectId}`}
        className={`absolute inset-0 h-full w-full transition-opacity duration-200 ${isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      />
    </div>
  )
}
