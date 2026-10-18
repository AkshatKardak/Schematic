import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import LoginAnimationOverlay from '../components/LoginAnimationOverlay'

// Mock the 3D scene to avoid WebGL context requirements in jsdom
vi.mock('../components/intro/PostLoginScene', () => ({
  default: () => <div data-testid="mock-post-login-scene" />,
}))

// Mock sound engine
vi.mock('../lib/soundEngine', () => ({
  playLoginSuccessSound: vi.fn(),
  playStepTick: vi.fn(),
  playWarpLaunchSound: vi.fn(),
  isSoundMuted: () => true,
}))

describe('LoginAnimationOverlay', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  })

  it('short-circuits immediately when prefers-reduced-motion is enabled', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    const onComplete = vi.fn()
    render(<LoginAnimationOverlay onComplete={onComplete} userName="Ada Lovelace" />)

    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('fires onComplete when the Skip Intro button is clicked', () => {
    const onComplete = vi.fn()
    render(<LoginAnimationOverlay onComplete={onComplete} userName="Alan Turing" />)

    const skipButton = screen.getByRole('button', { name: /skip initialization intro/i })
    expect(skipButton).toBeDefined()

    fireEvent.click(skipButton)
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('fires onComplete when Escape key is pressed', () => {
    const onComplete = vi.fn()
    render(<LoginAnimationOverlay onComplete={onComplete} userName="Grace Hopper" />)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('does NOT fire onComplete when Space or Enter is pressed', () => {
    const onComplete = vi.fn()
    render(<LoginAnimationOverlay onComplete={onComplete} userName="Margaret Hamilton" />)

    fireEvent.keyDown(window, { key: ' ' })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('displays the user name in the status panel', () => {
    const onComplete = vi.fn()
    render(<LoginAnimationOverlay onComplete={onComplete} userName="Linus" />)

    expect(screen.getByText('Linus')).toBeDefined()
  })

  it('safely advances and calls onComplete even with rapid re-renders or unmounts', async () => {
    const onComplete = vi.fn()
    const { unmount } = render(<LoginAnimationOverlay onComplete={onComplete} userName="Ada" />)

    // Unmount and remount (simulating React StrictMode or parent re-renders)
    unmount()
    const onComplete2 = vi.fn()
    render(<LoginAnimationOverlay onComplete={onComplete2} userName="Ada" />)

    // Press Escape to verify active listener and safe complete
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onComplete2).toHaveBeenCalledTimes(1)
  })
})

