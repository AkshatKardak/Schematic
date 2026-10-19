import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Landing from '../pages/Landing'
import fs from 'fs'
import path from 'path'

// Mock 3D Canvas Engine & R3F
vi.mock('../components/SchematicEngine', () => ({
  default: () => <div data-testid="mock-schematic-engine" />,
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

describe('Landing Page Redesign & Continuous Section Narrative', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders all 13 sections in the exact required top-to-bottom order', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    // Finish loader intro
    const finishBtn = screen.getByTestId('finish-loader-btn')
    act(() => {
      fireEvent.click(finishBtn)
    })

    // 1. Nav
    const nav = container.querySelector('nav')
    expect(nav).toBeDefined()
    expect(nav).not.toBeNull()

    // 2. Hero (#engine-scroll-spacer + EngineHUD)
    const heroSpacer = container.querySelector('#engine-scroll-spacer')
    expect(heroSpacer).toBeDefined()
    expect(heroSpacer).not.toBeNull()

    // 3. The Problem (#problem)
    const problem = container.querySelector('#problem')
    expect(problem).toBeDefined()
    expect(problem).not.toBeNull()

    // 4. How It Works (#how-it-works)
    const howItWorks = container.querySelector('#how-it-works')
    expect(howItWorks).toBeDefined()
    expect(howItWorks).not.toBeNull()

    // 5. Product / Capabilities (#product)
    const product = container.querySelector('#product')
    expect(product).toBeDefined()
    expect(product).not.toBeNull()

    // 6. Template Gallery (#templates)
    const templates = container.querySelector('#templates')
    expect(templates).toBeDefined()
    expect(templates).not.toBeNull()

    // 7. Scene Builder Preview (#scene-builder-preview)
    const builderPreview = container.querySelector('#scene-builder-preview')
    expect(builderPreview).toBeDefined()
    expect(builderPreview).not.toBeNull()
    expect(container.querySelector('[data-testid="scene-builder-preview"]')).not.toBeNull()

    // 8. Presentation Mode Preview (#presentation-mode-preview)
    const presenterPreview = container.querySelector('#presentation-mode-preview')
    expect(presenterPreview).toBeDefined()
    expect(presenterPreview).not.toBeNull()
    expect(container.querySelector('[data-testid="presentation-mode-preview"]')).not.toBeNull()

    // 9. Analytics Preview (#analytics-preview)
    const analyticsPreview = container.querySelector('#analytics-preview')
    expect(analyticsPreview).toBeDefined()
    expect(analyticsPreview).not.toBeNull()
    expect(container.querySelector('[data-testid="analytics-preview"]')).not.toBeNull()

    // 10. Examples (#examples)
    const examples = container.querySelector('#examples')
    expect(examples).toBeDefined()
    expect(examples).not.toBeNull()

    // 11. Pricing (#pricing)
    const pricing = container.querySelector('#pricing')
    expect(pricing).toBeDefined()
    expect(pricing).not.toBeNull()

    // 12. Auth CTA (#auth-cta)
    const authCta = container.querySelector('#auth-cta')
    expect(authCta).toBeDefined()
    expect(authCta).not.toBeNull()

    // 13. Footer (#footer)
    const footer = container.querySelector('#footer')
    expect(footer).toBeDefined()
    expect(footer).not.toBeNull()

    // Verify exact sequential top-to-bottom document ordering
    const orderedSections = [
      nav!,
      heroSpacer!,
      problem!,
      howItWorks!,
      product!,
      templates!,
      builderPreview!,
      presenterPreview!,
      analyticsPreview!,
      examples!,
      pricing!,
      authCta!,
      footer!,
    ]

    for (let i = 0; i < orderedSections.length - 1; i++) {
      const current = orderedSections[i]
      const next = orderedSections[i + 1]
      const relation = current.compareDocumentPosition(next)
      expect(Boolean(relation & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    }
  })

  it('wires all nav anchor links exactly to the expected section IDs', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const expectedAnchors = [
      '#engine-scroll-spacer',
      '#problem',
      '#how-it-works',
      '#product',
      '#templates',
      '#examples',
      '#pricing',
    ]

    const nav = container.querySelector('nav')
    expect(nav).toBeDefined()

    expectedAnchors.forEach((anchor) => {
      const link = nav?.querySelector(`a[href="${anchor}"]`)
      expect(link).toBeDefined()
      expect(link).not.toBeNull()

      // Assert matching target section exists in the DOM
      const target = container.querySelector(anchor)
      expect(target).toBeDefined()
      expect(target).not.toBeNull()
    })
  })

  it('renders the required hero headline in EngineHUD', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const finishBtn = screen.getByTestId('finish-loader-btn')
    act(() => {
      fireEvent.click(finishBtn)
    })

    const headline = screen.getByRole('heading', {
      name: /YOUR PRODUCT IS A SYSTEM/i,
    })
    expect(headline).toBeDefined()
    expect(headline.textContent).toContain('YOUR PRODUCT IS A SYSTEM')
    expect(headline.textContent).toContain('SHOW PEOPLE HOW IT WORKS')
  })

  it('confirms orphaned duplicate components have been retired/deleted from repo', () => {
    const componentsDir = path.resolve(__dirname, '../components')

    const retiredFiles = [
      'Footer.tsx',
      'TemplatesSection.tsx',
      'FeatureTrio.tsx',
      'StorySection.tsx',
      'CockpitHero.tsx',
      'HeroCanvas.tsx',
    ]

    retiredFiles.forEach((file) => {
      const fullPath = path.join(componentsDir, file)
      expect(fs.existsSync(fullPath)).toBe(false)
    })
  })

  it('renders the tightened How It Works runway and progress rail', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const howItWorks = container.querySelector('#how-it-works')
    expect(howItWorks).toBeDefined()
    expect(howItWorks?.getAttribute('style')).toContain('280vh')

    const railText = container.querySelector('aside')
    expect(railText).toBeDefined()
  })

  it('renders the PresentationModePreview on dark blueprint-ink surface', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const presenterSection = container.querySelector('#presentation-mode-preview')
    expect(presenterSection?.className).toContain('bg-blueprint-ink')
    expect(presenterSection?.className).toContain('text-chalk-line')
  })

  it('renders the navbar logo in the footer section', () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    )

    const footer = container.querySelector('#footer')
    expect(footer).toBeDefined()
    const logoImg = footer?.querySelector('img[src="/Navbar.png"]')
    expect(logoImg).toBeDefined()
    expect(logoImg).not.toBeNull()
  })
})
