/**
 * studioAnimation.test.tsx — Unit & Render Tests for 3D Studio Animation Helpers
 * ─────────────────────────────────────────────────────────────────────────────
 * Validates:
 * 1. Pure math helpers in studio3DUtils.ts:
 *    - computeEntranceDelay
 *    - computeFloatOffset
 *    - computePacketPhases
 *    - computeConduitControlPoint
 *    - computeTrafficGridFrequency
 * 2. MOTION configuration object exports.
 * 3. CanvasViewport rendering with 3 stages under jsdom.
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'
import type { ChaosState } from '../components/ChaosControlDeck'
import {
  computeEntranceDelay,
  computeFloatOffset,
  computePacketPhases,
  computeConduitControlPoint,
  computeTrafficGridFrequency,
} from '../components/studio/studio3DUtils'
import { CanvasViewport, MOTION } from '../components/studio/CanvasViewport'

// Mock 3D Canvas & Drei for JSDOM
vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: any) => <div data-testid="mock-studio-canvas">{children}</div>,
  useFrame: vi.fn(),
  useThree: () => ({
    camera: {
      position: { set: vi.fn(), x: 0, y: 2, z: 7 },
      lookAt: vi.fn(),
    },
  }),
}))

vi.mock('@react-three/drei', () => ({
  Line: ({ points }: any) => <div data-testid="mock-line" data-points={points?.length} />,
  OrbitControls: () => <div data-testid="mock-orbit-controls" />,
  Html: ({ children }: any) => <div data-testid="mock-html">{children}</div>,
}))

describe('Studio 3D Animation Pure Math Helpers', () => {
  it('computeEntranceDelay calculates staggered entrance offsets', () => {
    expect(computeEntranceDelay(0, 70)).toBe(0)
    expect(computeEntranceDelay(1, 70)).toBe(70)
    expect(computeEntranceDelay(4, 70)).toBe(280)
    expect(computeEntranceDelay(-1, 70)).toBe(0)
  })

  it('computeFloatOffset computes sinusoidal vertical floating offsets', () => {
    expect(computeFloatOffset(0, 0, 0.05, 0)).toBe(0)

    const offset0 = computeFloatOffset(0, 1.05, 0.05, 4.2)
    const offset1 = computeFloatOffset(1, 1.05, 0.05, 4.2)

    expect(Math.abs(offset0)).toBeLessThanOrEqual(0.05)
    expect(Math.abs(offset1)).toBeLessThanOrEqual(0.05)
    // Offset phase varies by index so nodes do not float in unison
    expect(offset0).not.toBeCloseTo(offset1, 4)
  })

  it('computePacketPhases partitions conduit cycle into uniform offsets', () => {
    expect(computePacketPhases(0)).toEqual([])
    expect(computePacketPhases(3)).toEqual([0, 1 / 3, 2 / 3])

    const fivePhases = computePacketPhases(5)
    expect(fivePhases.length).toBe(5)
    expect(fivePhases[0]).toBe(0)
    expect(fivePhases[1]).toBeCloseTo(0.2, 5)
    expect(fivePhases[4]).toBeCloseTo(0.8, 5)
  })

  it('computeConduitControlPoint lifts center point along Y axis', () => {
    const p1: [number, number, number] = [0, 0, 0]
    const p2: [number, number, number] = [6, 2, 4]
    const cp = computeConduitControlPoint(p1, p2, 0.45)

    expect(cp[0]).toBe(3)
    expect(cp[1]).toBeCloseTo(1 + 0.45, 4)
    expect(cp[2]).toBe(2)
  })

  it('computeTrafficGridFrequency scales breathing rate with traffic RPS', () => {
    expect(computeTrafficGridFrequency(0, 0.2, 1.2)).toBe(0.2)
    expect(computeTrafficGridFrequency(5000, 0.2, 1.2)).toBeCloseTo(0.7, 4)
    expect(computeTrafficGridFrequency(10000, 0.2, 1.2)).toBe(1.2)
    expect(computeTrafficGridFrequency(25000, 0.2, 1.2)).toBe(1.2)
  })
})

describe('MOTION Configuration Constants', () => {
  it('MOTION object exports all motion specs with expected parameters', () => {
    expect(MOTION.entrance.staggerMs).toBe(70)
    expect(MOTION.entrance.durationMs).toBe(420)
    expect(MOTION.entrance.labelDelayMs).toBe(120)

    expect(MOTION.idle.floatAmplitude).toBe(0.05)
    expect(MOTION.idle.floatPeriod).toBe(4.2)
    expect(MOTION.idle.cageAxisMultipliers).toEqual([1.0, 1.3, 0.8])

    expect(MOTION.active.emissiveMin).toBe(0.6)
    expect(MOTION.active.emissiveMax).toBe(1.15)
    expect(MOTION.active.ringDuration).toBe(1.6)

    expect(MOTION.failure.jitterFreq).toBe(6)
    expect(MOTION.failure.flickerFreq).toBe(12)
    expect(MOTION.failure.packetFadeDuration).toBe(0.3)

    expect(MOTION.conduit.liftDefault).toBe(0.25)
    expect(MOTION.conduit.liftAsync).toBe(0.45)

    expect(MOTION.packets.defaultCount).toBe(3)
    expect(MOTION.packets.highTrafficCount).toBe(5)
    expect(MOTION.packets.tail1Opacity).toBe(0.5)
    expect(MOTION.packets.tail2Opacity).toBe(0.25)

    expect(MOTION.camera.introDollyMultiplier).toBe(1.35)
    expect(MOTION.floor.scanDuration).toBe(3.5)
    expect(MOTION.hover.scale).toBe(1.08)
  })
})

describe('CanvasViewport 3-Stage Render in JSDOM', () => {
  const dummyStages = [
    { id: 'stage-1', title: 'Edge Ingress Proxy', description: 'Reverse proxy and TLS termination' },
    { id: 'stage-2', title: 'Order Processing Service', description: 'Business logic worker cluster' },
    { id: 'stage-3', title: 'PostgreSQL Relational DB', description: 'Primary transactional cluster' },
  ]

  const dummyChaos: ChaosState = {
    trafficRps: 1200,
    injectedLatencyMs: 20,
    nodeFailed: false,
  }

  it('renders 3 stages with live accessibility announcements and node labels', () => {
    render(
      <CanvasViewport
        stages={dummyStages}
        activeIdx={0}
        onSelectStage={vi.fn()}
        selectedTemplate="linear_pipeline"
        chaosState={dummyChaos}
        connections={[
          { from: 0, to: 1, protocol: 'HTTPS', latencyMs: 35 },
          { from: 1, to: 2, protocol: 'PostgreSQL', latencyMs: 15 },
        ]}
        onOpenGenerate={vi.fn()}
        onAddStage={vi.fn()}
      />
    )

    // Viewport container is rendered
    expect(screen.getByTestId('studio-canvas-viewport')).toBeDefined()

    // Screen reader accessible announcement reflects 3 stages
    const srAnnouncement = screen.getByText(/Architecture 3D Graph: 3 stages, 2 conduits/i)
    expect(srAnnouncement).toBeDefined()

    // Stage labels are rendered
    expect(screen.getByText('Edge Ingress Proxy')).toBeDefined()
    expect(screen.getByText('Order Processing Service')).toBeDefined()
    expect(screen.getByText('PostgreSQL Relational DB')).toBeDefined()

    // Stage index identifiers
    expect(screen.getAllByText('01').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('02').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('03').length).toBeGreaterThanOrEqual(1)
  })
})
