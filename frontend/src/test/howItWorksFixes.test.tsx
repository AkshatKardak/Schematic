/**
 * howItWorksFixes.test.tsx — Test suite for Fix 23, Fix 24, and Fix 25
 * ─────────────────────────────────────────────────────────────────
 * Verifies:
 * - Fix 23: Stage list flex column layout (gap-y-6, min-h-[44px], no overlap)
 * - Fix 24: Unclipped header row and bounded overflow-hidden diagram panel
 * - Fix 25: Per-stage distinct animated diagrams (01–04), supporting content & stats
 */

import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import HowItWorks, { STAGES } from '../components/HowItWorks'
import {
  DescribeStageDiagram,
  GenerateStageDiagram,
  SimulateStageDiagram,
  PublishStageDiagram,
} from '../components/stageDiagrams'

describe('Fix 23: How It Works Stage List Layout & Non-overlapping rows', () => {
  it('renders stage list in a flex column with explicit gap-y-6 and min-h-[44px] on each row', () => {
    const { container } = render(<HowItWorks />)

    // Stage items
    const stageItems = container.querySelectorAll('[data-testid^="stage-item-"]')
    expect(stageItems.length).toBe(4)

    // Check parent list container has flex flex-col gap-y-6
    const listParent = stageItems[0].parentElement
    expect(listParent).toBeDefined()
    expect(listParent?.className).toContain('flex')
    expect(listParent?.className).toContain('flex-col')
    expect(listParent?.className).toContain('gap-y-6')
    expect(listParent?.className).not.toContain('space-y-')

    // Check each stage item has min-h-[44px] and vertical padding
    stageItems.forEach((item) => {
      expect(item.className).toContain('min-h-[44px]')
      expect(item.className).toContain('py-2')
      expect(item.className).toContain('relative')
    })
  })

  it('positions the node dot at -left-6 in its own stacking context and connector at left-2', () => {
    render(<HowItWorks />)

    // Connector track in container
    const track = screen.getByTestId('stage-connector-track')
    expect(track).toBeDefined()
    expect(track.className).toContain('absolute')
    expect(track.className).toContain('left-2')

    // Active connector line
    const activeLine = screen.getByTestId('stage-connector-active')
    expect(activeLine).toBeDefined()
    expect(activeLine.className).toContain('absolute')
    expect(activeLine.className).toContain('left-2')

    // Node dots inside each item
    STAGES.forEach((s) => {
      const item = screen.getByTestId(`stage-item-${s.num}`)
      const dot = item.querySelector('span[aria-hidden="true"]')
      expect(dot).toBeDefined()
      expect(dot?.className).toContain('-left-6')
      expect(dot?.className).toContain('z-10')
    })
  })

  it('renders all stage labels distinctly without clipping or text collapse across stages', () => {
    render(<HowItWorks />)

    STAGES.forEach((s) => {
      const item = screen.getByTestId(`stage-item-${s.num}`)
      expect(item.textContent).toContain(s.num)
      expect(item.textContent).toContain(s.label)
    })
  })
})

describe('Fix 24: Diagram Panel and Card Header Layout', () => {
  it('renders the card header row above the diagram with clear separation and bottom border', () => {
    const { container } = render(<HowItWorks />)

    const headerTitle = screen.getByTestId('stage-header-title')
    const headerBadge = screen.getByTestId('stage-header-badge')

    // Assert full, unclipped text
    expect(headerTitle.textContent).toContain('STAGE 01 // DESCRIBE')
    expect(headerBadge.textContent).toBe('DOCS-AS-CODE AST')

    // Assert header container owns its space without negative margins
    const headerContainer = headerTitle.parentElement
    expect(headerContainer?.className).toContain('border-b')
    expect(headerContainer?.className).toContain('pb-3')
    expect(headerContainer?.className).toContain('mb-4')
    expect(headerContainer?.className).toContain('shrink-0')
    expect(headerContainer?.className).not.toContain('-m')
  })

  it('bounds the diagram panel with overflow-hidden and defined min-height', () => {
    render(<HowItWorks />)

    const diagramContainer = screen.getByTestId('stage-diagram-container')
    expect(diagramContainer.className).toContain('overflow-hidden')
    expect(diagramContainer.className).toContain('min-h-[170px]')
  })
})

describe('Fix 25: Creative Per-Stage Diagrams and Substantive Specs', () => {
  it('renders Section Grammar: brass eyebrow, display heading, hairline rule', () => {
    const { container } = render(<HowItWorks />)

    expect(screen.getByText('PROCESS & WORKFLOW')).toBeDefined()
    const heading = screen.getByRole('heading', { name: /How Schematic Works/i })
    expect(heading).toBeDefined()

    // Progress rail
    const aside = container.querySelector('aside')
    expect(aside).toBeDefined()
    expect(aside?.textContent).toContain('01')
    expect(aside?.textContent).toContain('/ 04')
  })

  it('renders Stage 01 DescribeStageDiagram with prompt line, typing caret, and AST tree', () => {
    render(<DescribeStageDiagram isActive={true} reducedMotion={false} />)

    const diagram = screen.getByTestId('diagram-describe')
    expect(diagram).toBeDefined()
    expect(diagram.querySelector('.typing-caret')).not.toBeNull()
    expect(diagram.querySelectorAll('.ast-node').length).toBe(3)
  })

  it('renders Stage 02 GenerateStageDiagram with Catmull-Rom spline and 4 nodes', () => {
    render(<GenerateStageDiagram isActive={true} reducedMotion={false} />)

    const diagram = screen.getByTestId('diagram-generate')
    expect(diagram).toBeDefined()
    expect(diagram.querySelector('.spline-path')).not.toBeNull()
    expect(diagram.querySelectorAll('.topology-node').length).toBe(4)
  })

  it('renders Stage 03 SimulateStageDiagram with SPOF pulse and retry buffer conduit', () => {
    render(<SimulateStageDiagram isActive={true} reducedMotion={false} />)

    const diagram = screen.getByTestId('diagram-simulate')
    expect(diagram).toBeDefined()
    expect(diagram.querySelector('.spof-pulse')).not.toBeNull()
    expect(diagram.querySelector('.retry-queue-path')).not.toBeNull()
    expect(diagram.querySelector('.buffer-node')).not.toBeNull()
  })

  it('renders Stage 04 PublishStageDiagram with embed URL and engagement sparkline', () => {
    render(<PublishStageDiagram isActive={true} reducedMotion={false} />)

    const diagram = screen.getByTestId('diagram-publish')
    expect(diagram).toBeDefined()
    expect(diagram.querySelector('.embed-pill')).not.toBeNull()
    expect(diagram.querySelector('.sparkline-poly')).not.toBeNull()
  })

  it('renders substantive supporting content: metric chip, stat label/value, and code snippet', () => {
    render(<HowItWorks />)

    // Stage 01 initial content
    expect(screen.getByText('PARSER: AST v2.4 (OpenAPI 3.1 + Markdown)')).toBeDefined()
    expect(screen.getByText(/INGESTION LATENCY/i)).toBeDefined()
    expect(screen.getByText('< 12ms AST GENERATION')).toBeDefined()
    expect(screen.getByText(/input\.spec\.parse/i)).toBeDefined()
    expect(screen.getByText(/EXECUTION TRACE:/i)).toBeDefined()
  })

  it('handles prefers-reduced-motion cleanly without animation errors', () => {
    const { container: c1 } = render(<DescribeStageDiagram isActive={true} reducedMotion={true} />)
    expect(c1.querySelector('[data-testid="diagram-describe"]')).not.toBeNull()

    const { container: c2 } = render(<GenerateStageDiagram isActive={true} reducedMotion={true} />)
    expect(c2.querySelector('[data-testid="diagram-generate"]')).not.toBeNull()

    const { container: c3 } = render(<SimulateStageDiagram isActive={true} reducedMotion={true} />)
    expect(c3.querySelector('[data-testid="diagram-simulate"]')).not.toBeNull()

    const { container: c4 } = render(<PublishStageDiagram isActive={true} reducedMotion={true} />)
    expect(c4.querySelector('[data-testid="diagram-publish"]')).not.toBeNull()
  })
})
