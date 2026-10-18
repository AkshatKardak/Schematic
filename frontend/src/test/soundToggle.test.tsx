import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SoundToggle from '../components/SoundToggle'
import Landing from '../pages/Landing'
import { toggleSound } from '../lib/soundEngine'

// Mock 3D canvas engine and R3F
vi.mock('../components/SchematicEngine', () => ({
  default: () => <div data-testid="mock-schematic-engine" />,
}))

// Mock Loader to control intro completion state deterministically
vi.mock('../components/Loader', () => ({
  default: ({ onDone }: { onDone: () => void }) => (
    <div data-testid="mock-loader">
      <button data-testid="finish-loader-btn" onClick={onDone}>Finish Loader</button>
    </div>
  ),
}))

// Mock soundEngine functions while preserving listeners
vi.mock('../lib/soundEngine', () => {
  let muted = true
  const listeners = new Set<(m: boolean) => void>()
  return {
    isSoundMuted: vi.fn(() => muted),
    toggleSound: vi.fn(() => {
      muted = !muted
      listeners.forEach((fn) => fn(muted))
      return muted
    }),
    subscribeToSound: vi.fn((fn: (m: boolean) => void) => {
      listeners.add(fn)
      fn(muted)
      return () => listeners.delete(fn)
    }),
    playLoginSuccessSound: vi.fn(),
    playStepTick: vi.fn(),
    playWarpLaunchSound: vi.fn(),
    playUiClick: vi.fn(),
  }
})

describe('SoundToggle Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders as an accessible button with aria-label and aria-pressed', () => {
    render(<SoundToggle />)
    const button = screen.getByRole('button', { name: /enable sound/i })
    expect(button).toBeDefined()
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })

  it('triggers toggleSound on click', () => {
    render(<SoundToggle />)
    const button = screen.getByRole('button', { name: /enable sound/i })
    fireEvent.click(button)
    expect(toggleSound).toHaveBeenCalledTimes(1)
  })
})

describe('Landing Page Sound Control De-duplication', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('hides sound toggle in Nav while intro loader is active', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    // While loader is active, sound toggle is hidden
    const soundButtons = screen.queryAllByTestId('sound-toggle-btn')
    expect(soundButtons.length).toBe(0)
  })

  it('renders exactly ONE sound toggle in the DOM on the landing route after intro', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    // Finish loader intro
    const finishBtn = screen.getByTestId('finish-loader-btn')
    act(() => {
      fireEvent.click(finishBtn)
    })

    // Exactly one sound toggle should now be present across the entire rendered page
    const soundButtons = screen.getAllByTestId('sound-toggle-btn')
    expect(soundButtons.length).toBe(1)
  })
})
