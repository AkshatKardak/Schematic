import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Dashboard from '../pages/Dashboard'
import { StudioTopBar } from '../components/studio/StudioTopBar'
import { Inspector } from '../components/studio/Inspector'
import { useUIStore } from '../stores/uiStore'
import { api } from '../lib/api'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate }
})

vi.mock('../lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('Phase 3 Plain English Everywhere & Expert View Toggle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useUIStore.setState({ expertView: false, toasts: [] })
  })

  it('replaces all 10 legacy strings on Dashboard, provides Describe your idea input + examples, and handles fallback notice', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [] })
    vi.mocked(api.post).mockImplementation(async (url: string) => {
      if (url === '/ai/generate-story') {
        return {
          data: {
            story: {
              title: 'How a Dinner Delivery Reaches Your Door',
              narrative_shape: 'journey',
              actors: [],
              links: [],
              chapters: [],
            },
            scene_config: {
              title: 'How a Dinner Delivery Reaches Your Door',
              description: 'A diner orders food.',
              narrative_shape: 'journey',
              nodes: [],
              edges: [],
              stages: [],
            },
            provider_used: 'local',
            used_fallback: true,
            notice: 'Made with the backup helper',
          },
        }
      }
      if (url === '/projects/') {
        return { data: { id: 77, name: 'How a Dinner Delivery Reaches Your Door' } }
      }
      if (url === '/projects/77/scenes') {
        return { data: { id: 'scene-77' } }
      }
      return { data: {} }
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('My stories')).toBeTruthy()
    })

    // Legacy copy is absent
    expect(screen.queryByText(/Product Schematics/i)).toBeNull()
    expect(screen.queryByText(/SPATIAL · 60 FPS/i)).toBeNull()
    expect(screen.queryByText(/Replay Auth Sequence/i)).toBeNull()
    expect(screen.queryByText('ENGINE')).toBeNull()
    expect(screen.queryByText(/AI Generator/i)).toBeNull()
    expect(screen.queryByText(/Active Drafts/i)).toBeNull()
    expect(screen.queryByText(/Published Links/i)).toBeNull()

    // Prominent idea input + example cards present
    expect(screen.getByTestId('describe-idea-input')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Food delivery' }))

    await waitFor(() => {
      expect(vi.mocked(api.post)).toHaveBeenCalledWith(
        '/ai/generate-story',
        expect.objectContaining({ expert_mode: false })
      )
      expect(mockNavigate).toHaveBeenCalledWith('/projects/77/edit')
    })

    const toasts = useUIStore.getState().toasts
    expect(toasts.some((t) => t.message === 'Made with the backup helper')).toBe(true)
  })

  it('keeps Expert view toggle off by default and reveals archetype/protocol/type controls only when toggled on', () => {
    const noop = vi.fn()
    render(
      <div>
        <StudioTopBar
          sceneTitle="Dinner Delivery"
          selectedTemplate="linear_pipeline"
          onSelectTemplate={noop}
          onNavigateDashboard={noop}
          onOpenCopilot={noop}
          onOpenGeneratorModal={noop}
          onOpenDocsModal={noop}
          onOpenExportModal={noop}
          onOpenHistoryDrawer={noop}
          onOpenPublishModal={noop}
        />
        <Inspector
          selectedStageIdx={0}
          stages={[{ id: 's1', title: 'Hungry Tap', description: 'Orders food', color: '#4CB8C4' }]}
          nodes={[{ id: 'n1', label: 'Hungry Diner' }]}
          onDeselect={noop}
          onSelectStage={noop}
          connections={[]}
          onAddConnection={noop}
          onRemoveConnection={noop}
          selectedTemplate="linear_pipeline"
          onAutoDescribe={noop}
          uploadingAudioIdx={null}
          onAudioUpload={noop}
          register={noop as any}
          setValue={noop as any}
          watch={(() => '') as any}
        />
      </div>
    )

    // Default state: Expert view OFF -> technical archetype/protocol/component type controls hidden
    const toggle = screen.getByTestId('expert-view-toggle')
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(screen.queryByLabelText('Select topology pattern')).toBeNull()
    expect(screen.queryByLabelText('Protocol')).toBeNull()
    expect(screen.queryByText('Component Type')).toBeNull()
    expect(screen.getByText('What Happens Here')).toBeTruthy()

    // Toggle Expert view ON -> technical controls revealed
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByLabelText('Select topology pattern')).toBeTruthy()
    expect(screen.getByLabelText('Protocol')).toBeTruthy()
    expect(screen.getByText('Component Type')).toBeTruthy()
    expect(screen.getByText('Technical Specification')).toBeTruthy()
  })
})
