import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ProblemSection from '../components/ProblemSection'

describe('ProblemSection Architectural CAD Diagnostic', () => {
  it('renders section header, eyebrow, and all 4 failure rules', () => {
    render(<ProblemSection />)

    expect(screen.getByText(/CONTEXT & MOTIVATION/i)).toBeDefined()
    expect(
      screen.getByRole('heading', { name: /TECHNICAL SYSTEMS DESERVE BETTER THAN SLIDES/i })
    ).toBeDefined()

    expect(screen.getAllByText(/Why screenshots fail/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Why slides fail/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Why diagrams fail/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/What systems deserve/i).length).toBeGreaterThanOrEqual(1)
  })

  it('renders Mode 0 (Screenshots fail) by default with stale drift warning', () => {
    render(<ProblemSection />)

    expect(screen.getByText(/EXPORT_2023_ARCH_FINAL_v2.PNG/i)).toBeDefined()
    expect(screen.getByText(/DRIFT: \+180 DAYS STALE/i)).toBeDefined()
    expect(screen.getByText(/Auth API v1/i)).toBeDefined()
  })

  it('switches to Mode 1 (Why slides fail) when clicked, displaying circular deadlock', () => {
    render(<ProblemSection />)

    const slidesBtn = screen.getByRole('button', { name: /Why slides fail/i })
    fireEvent.click(slidesBtn)

    expect(screen.getByText(/SLIDE DECK BULLET LIST/i)).toBeDefined()
    expect(screen.getByText(/ACTUAL CIRCULAR DEADLOCK/i)).toBeDefined()
    expect(screen.getByText(/504 TIMEOUT/i)).toBeDefined()
  })

  it('switches to Mode 2 (Why diagrams fail) when clicked, showing flat collision', () => {
    render(<ProblemSection />)

    const diagramsBtn = screen.getByRole('button', { name: /Why diagrams fail/i })
    fireEvent.click(diagramsBtn)

    expect(screen.getByText(/FLAT 2D CANVAS COLLISION/i)).toBeDefined()
    expect(screen.getByText(/Z-INDEX DEPTH = 0/i)).toBeDefined()
  })

  it('switches to Mode 3 (What systems deserve) displaying living 3D spatial CAD', () => {
    render(<ProblemSection />)

    const deserveBtn = screen.getByRole('button', { name: /What systems deserve/i })
    fireEvent.click(deserveBtn)

    expect(screen.getByText(/SCHEMATIC 3D SPATIAL TOPOLOGY/i)).toBeDefined()
    expect(screen.getByText(/LIVE SIMULATION/i)).toBeDefined()
    expect(screen.getByText(/14ms TRANSIT LATENCY/i)).toBeDefined()
  })

  it('supports stepper navigation via next and previous buttons', () => {
    render(<ProblemSection />)

    // Next button
    const nextBtn = screen.getByLabelText(/Next failure mode/i)
    fireEvent.click(nextBtn)

    // Should now be on mode 1 (Slides fail)
    expect(screen.getByText(/SLIDE DECK BULLET LIST/i)).toBeDefined()

    // Prev button
    const prevBtn = screen.getByLabelText(/Previous failure mode/i)
    fireEvent.click(prevBtn)

    // Should return to mode 0
    expect(screen.getByText(/EXPORT_2023_ARCH_FINAL_v2.PNG/i)).toBeDefined()
  })
})
