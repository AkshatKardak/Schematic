import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Landing from '../pages/Landing'
import fs from 'fs'
import path from 'path'

// Mock lazy-loaded 3D World
vi.mock('../three/World', () => ({
  default: () => <div data-testid="mock-world" />,
}))

// Mock Loader to trigger completion deterministically
vi.mock('../components/Loader', () => ({
  default: ({ onDone }: { onDone: () => void }) => (
    <div data-testid="mock-loader">
      <button data-testid="finish-loader-btn" onClick={onDone}>
        Finish Loader
      </button>
    </div>
  ),
}))

describe('Landing Page 6-Scene Continuous Narrative', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the 6 core continuous scenes plus nav and footer in sequential order', async () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const finishBtn = screen.getByTestId('finish-loader-btn')
    await act(async () => {
      fireEvent.click(finishBtn)
    })

    const nav = container.querySelector('nav')
    const hero = container.querySelector('#hero')
    const problem = container.querySelector('#problem')
    const howItWorks = container.querySelector('#how-it-works')
    const breakIt = container.querySelector('#break-it')
    const templates = container.querySelector('#templates')
    const authCta = container.querySelector('#auth-cta')
    const footer = container.querySelector('#footer')

    expect(container.querySelector('#engine-scroll-spacer')).toBeNull()
    expect(container.querySelector('#product')).toBeNull()
    expect(container.querySelector('#scene-builder-preview')).toBeNull()
    expect(container.querySelector('#presentation-mode-preview')).toBeNull()

    const ordered = [nav, hero, problem, howItWorks, breakIt, templates, authCta, footer]
    ordered.forEach((el) => expect(el).not.toBeNull())

    for (let i = 0; i < ordered.length - 1; i++) {
      const relation = ordered[i]!.compareDocumentPosition(ordered[i + 1]!)
      expect(Boolean(relation & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    }
  })

  it('wires all nav anchor links to the 6 landing section IDs', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const expectedAnchors = ['#hero', '#problem', '#how-it-works', '#break-it', '#templates', '#auth-cta']
    const nav = container.querySelector('nav')
    expect(nav).not.toBeNull()

    expectedAnchors.forEach((anchor) => {
      const link = nav?.querySelector(`a[href="${anchor}"]`)
      expect(link).not.toBeNull()
      expect(container.querySelector(anchor)).not.toBeNull()
    })
  })

  it('renders the required hero headline in EngineHUD', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    act(() => {
      fireEvent.click(screen.getByTestId('finish-loader-btn'))
    })

    const headline = screen.getByRole('heading', {
      name: /YOUR PRODUCT IS A SYSTEM/i,
    })
    expect(headline.textContent).toContain('YOUR PRODUCT IS A SYSTEM')
  })

  it('confirms ProductSection, SceneBuilderPreview, PresentationModePreview and retired duplicates are deleted', () => {
    const componentsDir = path.resolve(__dirname, '../components')
    const retiredFiles = [
      'ProductSection.tsx',
      'SceneBuilderPreview.tsx',
      'PresentationModePreview.tsx',
      'Footer.tsx',
      'TemplatesSection.tsx',
      'FeatureTrio.tsx',
      'StorySection.tsx',
      'CockpitHero.tsx',
      'HeroCanvas.tsx',
    ]

    retiredFiles.forEach((file) => {
      expect(fs.existsSync(path.join(componentsDir, file))).toBe(false)
    })
  })

  it('renders the tightened How It Works runway and progress rail', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const howItWorks = container.querySelector('#how-it-works')
    expect(howItWorks?.getAttribute('style')).toContain('280vh')
    expect(container.querySelector('aside')).not.toBeNull()
  })

  it('renders interactive Break It section over transparent canvas backdrop', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const breakSection = container.querySelector('#break-it')
    expect(breakSection).not.toBeNull()
    expect(breakSection?.className).toContain('bg-transparent')
  })

  it('renders the navbar logo in the footer section', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const footer = container.querySelector('#footer')
    expect(footer?.querySelector('img[src="/Navbar.png"]')).not.toBeNull()
  })
})
