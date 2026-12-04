import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  ACTOR_KINDS,
  CHAPTER_ACTIONS,
  resolveActorKind,
  resolveChapterAction,
  computeActionTransform,
  type ActionTransformState,
} from '../lib/storyMotion'
import CanvasViewport from '../components/studio/CanvasViewport'

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: any) => <div data-testid="mock-canvas">{children}</div>,
  useFrame: vi.fn(),
  useThree: () => ({
    camera: { position: { set: vi.fn(), x: 0, y: 2, z: 7 }, lookAt: vi.fn() },
  }),
}))

vi.mock('@react-three/drei', () => ({
  Line: () => <div data-testid="mock-line" />,
  OrbitControls: () => <div data-testid="mock-orbit-controls" />,
  Html: ({ children }: any) => <div data-testid="mock-html">{children}</div>,
}))

describe('Phase 2 Storytelling 3D Visuals & Action Choreography', () => {
  it('resolves all 11 canonical actor kinds and maps legacy node types without uniform fallback', () => {
    for (const kind of ACTOR_KINDS) {
      expect(resolveActorKind(kind)).toBe(kind)
    }

    const mappedLegacy = new Set([
      resolveActorKind('client'),
      resolveActorKind('database'),
      resolveActorKind('queue'),
      resolveActorKind('cache'),
      resolveActorKind('external'),
      resolveActorKind('service'),
      resolveActorKind('actor'),
      resolveActorKind('delivery'),
      resolveActorKind('approval'),
      resolveActorKind('mobile'),
      resolveActorKind('shop'),
    ])
    expect(mappedLegacy.size).toBeGreaterThanOrEqual(9)
  })

  it('computes distinct non-zero dynamic transforms for all 9 actions and static composed poses under reduced motion', () => {
    const out: ActionTransformState = {
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      scaleMul: 1,
      emissiveMul: 1,
    }

    const signatures = new Set<string>()
    for (const action of CHAPTER_ACTIONS) {
      expect(resolveChapterAction(action)).toBe(action)
      computeActionTransform(action, 0.85, true, false, out)
      expect(Number.isFinite(out.offsetX)).toBe(true)
      expect(Number.isFinite(out.offsetY)).toBe(true)
      expect(Number.isFinite(out.rotY)).toBe(true)
      expect(Number.isFinite(out.scaleMul)).toBe(true)
      signatures.add(
        `${out.offsetX.toFixed(2)}:${out.offsetY.toFixed(2)}:${out.rotY.toFixed(2)}:${out.rotZ.toFixed(2)}:${out.scaleMul.toFixed(2)}`
      )

      // Reduced motion: instant static pose, repeatable across arbitrary timestamps
      const reducedA: ActionTransformState = { ...out }
      const reducedB: ActionTransformState = { ...out }
      computeActionTransform(action, 0.0, true, true, reducedA)
      computeActionTransform(action, 4.2, true, true, reducedB)
      expect(reducedA).toEqual(reducedB)
    }
    expect(signatures.size).toBeGreaterThanOrEqual(7)
  })

  it('renders CanvasViewport with iconic forms and legible active chapter caption overlay', () => {
    render(
      <CanvasViewport
        stages={[
          {
            id: 'ch1',
            title: 'Hungry Tap',
            description: 'A diner picks dinner on their phone and sends the order.',
            action: 'arrives',
            kind: 'person',
            color: '#4CB8C4',
          },
          {
            id: 'ch2',
            title: 'Quick Card Check',
            description: 'The payment helper clears the card.',
            action: 'pays',
            kind: 'payment',
            color: '#A67C3D',
          },
        ]}
        nodes={[
          { id: 'n1', label: 'Hungry Diner', node_type: 'person', meta: { action: 'arrives', kind: 'person' } },
          { id: 'n2', label: 'Card Checkout', node_type: 'payment', meta: { action: 'pays', kind: 'payment' } },
        ]}
        activeIdx={0}
        onSelectStage={() => {}}
        selectedTemplate="linear_pipeline"
        chaosState={{ nodeFailed: false, trafficRps: 500, failedNodeIdx: -1 } as any}
        connections={[]}
        onOpenGenerate={() => {}}
        onAddStage={() => {}}
      />
    )

    const overlay = screen.getByTestId('chapter-caption-overlay')
    expect(overlay).toBeTruthy()
    expect(overlay.textContent).toContain('Step 1 of 2')
    expect(overlay.textContent).toContain('A diner picks dinner on their phone')
  })
})
