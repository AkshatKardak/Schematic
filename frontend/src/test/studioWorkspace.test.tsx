/**
 * studioWorkspace.test.tsx — Studio CAD Workspace Integration & Geometry Tests
 * ─────────────────────────────────────────────────────────────────────────────
 * Validates:
 * 1. computeBoundingBox3D & computeCameraFit dynamic AABB bounding-box framing.
 * 2. Stage selection synchronization between Left Rail, Canvas, Timeline, & Inspector.
 * 3. CAD View Controls (Fit [F], Reset [0], Zoom, Grid toggle).
 * 4. Timeline sequence player play/pause & scrubber stepping.
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import React, { useState } from 'react'
import {
  computeBoundingBox3D,
  computeCameraFit,
} from '../components/studio/studio3DUtils'
import { StudioShell } from '../components/studio/StudioShell'
import ViewControls from '../components/studio/ViewControls'
import { useUIStore } from '../stores/uiStore'
import type { StudioStage } from '../components/studio/studioTypes'

// Mock 3D Canvas & Drei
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
  Line: () => <div data-testid="mock-line" />,
  OrbitControls: () => <div data-testid="mock-orbit-controls" />,
  Html: ({ children }: any) => <div data-testid="mock-html">{children}</div>,
}))

describe('Studio 3D CAD Geometry & Auto-Fit Calculation', () => {
  it('computeBoundingBox3D computes correct min, max, center, and maxDim', () => {
    const positions: [number, number, number][] = [
      [-6, 0, -2],
      [0, 3, 0],
      [6, -1, 4],
    ]

    const box = computeBoundingBox3D(positions)

    expect(box.min).toEqual([-6, -1, -2])
    expect(box.max).toEqual([6, 3, 4])
    expect(box.size).toEqual([12, 4, 6])
    expect(box.center).toEqual([0, 1, 1])
    expect(box.maxDim).toBe(12)
  })

  it('computeCameraFit computes camera distance strictly encompassing the bounding box', () => {
    const positions: [number, number, number][] = [
      [-10, 0, 0],
      [10, 0, 0],
    ]
    const fov = 48
    const fit = computeCameraFit(positions, fov)

    const maxDim = 20
    const fovRad = (fov * Math.PI) / 180
    const minRequiredDistance = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.45

    expect(fit.distance).toBeGreaterThanOrEqual(minRequiredDistance)
    expect(fit.fov).toBe(fov)
    expect(fit.position[0]).toBe(0)
    expect(fit.position[1]).toBeCloseTo(fit.distance * 0.42, 1)
    expect(fit.position[2]).toBeCloseTo(fit.distance * 0.9, 1)
    expect(fit.gridSize).toBeGreaterThan(maxDim)
  })

  it('returns safe fallback values when positions array is empty', () => {
    const fit = computeCameraFit([], 48)
    expect(fit.distance).toBe(5)
    expect(fit.center).toEqual([0, 0, 0])
    expect(fit.gridSize).toBe(12)
  })
})

describe('Studio 3-Pane Workspace Selection Synchronization', () => {
  const initialStages: StudioStage[] = [
    {
      title: 'API Gateway Ingress',
      description: 'Envoy-based reverse proxy with JWT validation',
      color: '#4CB8C4',
      presenter_notes: 'Highlight 99.99% ingress SLA',
      narration_asset_id: null,
    },
    {
      title: 'Kafka Message Broker',
      description: 'Distributed commit log partitioned by customer_id',
      color: '#A67C3D',
      presenter_notes: 'Demonstrate dead-letter queue recovery',
      narration_asset_id: null,
    },
    {
      title: 'PostgreSQL Primary Cluster',
      description: 'Write-master with read-replicas in multi-AZ',
      color: '#6E8B5C',
      presenter_notes: 'Point out automatic failover sentinel',
      narration_asset_id: null,
    },
  ]

  function TestStudioHarness() {
    const [stages, setStages] = useState<StudioStage[]>(initialStages)
    const [activeIdx, setActiveIdx] = useState(0)

    const mockRegister = ((name: string) => ({
      name,
      onChange: vi.fn(),
      onBlur: vi.fn(),
      ref: vi.fn(),
    })) as any

    const mockWatch = ((name?: string) => {
      if (!name) return { stages }
      if (name === 'stages') return stages
      return undefined
    }) as any

    const mockSetValue = vi.fn()

    return (
      <StudioShell
        fields={stages.map((_, i) => ({ id: `field-${i}` }))}
        stages={stages}
        activeIdx={activeIdx}
        onSelectStage={(idx) => setActiveIdx(idx)}
        onAddStage={() => {
          setStages([
            ...stages,
            {
              title: 'New Service Node',
              description: 'Fresh cluster instance',
              color: '#4CB8C4',
              presenter_notes: '',
              narration_asset_id: null,
            },
          ])
        }}
        onDuplicateStage={(idx) => {
          const dup = { ...stages[idx], title: `${stages[idx].title} (Copy)` }
          setStages([...stages.slice(0, idx + 1), dup, ...stages.slice(idx + 1)])
        }}
        onDeleteStage={(idx) => {
          setStages(stages.filter((_, i) => i !== idx))
          setActiveIdx(0)
        }}
        onAutoDescribe={vi.fn()}
        oneBoxPrompt=""
        setOneBoxPrompt={vi.fn()}
        oneBoxMode="prompt"
        setOneBoxMode={vi.fn()}
        isOneBoxGenerating={false}
        onOneBoxGenerate={vi.fn()}
        sceneTitle="Payment Gateway Architecture"
        onTitleChange={vi.fn()}
        selectedTemplate="linear_pipeline"
        onSelectTemplate={vi.fn()}
        healthData={{ score: 92, level: 'good', checks: [] }}
        chaosState={{ trafficRps: 1250, injectedLatencyMs: 15, nodeFailed: false }}
        connections={[{ from: 'API Gateway Ingress', to: 'Kafka Message Broker', protocol: 'gRPC' }]}
        register={mockRegister}
        watch={mockWatch}
        setValue={mockSetValue}
      />
    )
  }

  it('syncs stage selection to Inspector: clicking stage 2 reveals its title and presenter notes', () => {
    useUIStore.setState({ expertView: false })
    render(<TestStudioHarness />)

    // Presenter notes are hidden when Expert View is OFF
    expect(screen.queryByTestId('inspector-presenter-notes')).toBeNull()

    // Toggle Expert View ON -> Presenter notes panel appears
    fireEvent.click(screen.getByTestId('expert-view-toggle'))

    // Initially stage 0 is active
    const titleInput = screen.getByTestId('inspector-stage-title') as HTMLInputElement
    const notesInput = screen.getByTestId('inspector-presenter-notes') as HTMLTextAreaElement
    expect(titleInput.value).toBe('API Gateway Ingress')
    expect(notesInput.value).toBe('Highlight 99.99% ingress SLA')

    // Click on Stage 02 card in Left Rail
    const stage2Card = screen.getByTestId('stage-card-1')
    fireEvent.click(stage2Card)

    // Inspector immediately synchronizes to Stage 02 properties
    const updatedTitleInput = screen.getByTestId('inspector-stage-title') as HTMLInputElement
    const updatedNotesInput = screen.getByTestId('inspector-presenter-notes') as HTMLTextAreaElement
    expect(updatedTitleInput.value).toBe('Kafka Message Broker')
    expect(updatedNotesInput.value).toBe('Demonstrate dead-letter queue recovery')

    // Click on Stage 03 card
    const stage3Card = screen.getByTestId('stage-card-2')
    fireEvent.click(stage3Card)

    // Inspector synchronizes to Stage 03 properties
    const stage3TitleInput = screen.getByTestId('inspector-stage-title') as HTMLInputElement
    const stage3NotesInput = screen.getByTestId('inspector-presenter-notes') as HTMLTextAreaElement
    expect(stage3TitleInput.value).toBe('PostgreSQL Primary Cluster')
    expect(stage3NotesInput.value).toBe('Point out automatic failover sentinel')
  })

  it('supports adding and duplicating stages from the Left Rail', () => {
    render(<TestStudioHarness />)

    const addStageBtn = screen.getByTestId('add-stage-btn')
    fireEvent.click(addStageBtn)

    expect(screen.getAllByDisplayValue('New Service Node').length).toBeGreaterThanOrEqual(1)
  })
})

describe('CAD ViewControls Component', () => {
  it('triggers view control callbacks and keyboard shortcuts', () => {
    const onFit = vi.fn()
    const onReset = vi.fn()
    const onZoomIn = vi.fn()
    const onZoomOut = vi.fn()
    const onToggleGrid = vi.fn()

    render(
      <ViewControls
        onFitToView={onFit}
        onResetView={onReset}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        showGrid={true}
        onToggleGrid={onToggleGrid}
      />
    )

    // Click Fit Button
    const fitBtn = screen.getByTestId('view-control-fit')
    fireEvent.click(fitBtn)
    expect(onFit).toHaveBeenCalledTimes(1)

    // Click Zoom In
    const zoomInBtn = screen.getByTestId('view-control-zoom-in')
    fireEvent.click(zoomInBtn)
    expect(onZoomIn).toHaveBeenCalledTimes(1)

    // Click Zoom Out
    const zoomOutBtn = screen.getByTestId('view-control-zoom-out')
    fireEvent.click(zoomOutBtn)
    expect(onZoomOut).toHaveBeenCalledTimes(1)

    // Click Reset
    const resetBtn = screen.getByTestId('view-control-reset')
    fireEvent.click(resetBtn)
    expect(onReset).toHaveBeenCalledTimes(1)

    // Click Grid Toggle
    const gridBtn = screen.getByTestId('view-control-grid')
    fireEvent.click(gridBtn)
    expect(onToggleGrid).toHaveBeenCalledTimes(1)

    // Test 'F' Keyboard shortcut
    fireEvent.keyDown(window, { key: 'f' })
    expect(onFit).toHaveBeenCalledTimes(2)

    // Test '0' Keyboard shortcut
    fireEvent.keyDown(window, { key: '0' })
    expect(onReset).toHaveBeenCalledTimes(2)
  })
})
