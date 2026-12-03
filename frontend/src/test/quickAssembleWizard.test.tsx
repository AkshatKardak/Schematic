import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AIGenerateWorkspace from '../pages/AIGenerateWorkspace'
import { scenes } from '../lib/api'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: '42' }),
  }
})

vi.mock('../lib/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: [{ id: 'scene-1', title: 'Base' }] }),
    post: vi.fn(),
    patch: vi.fn(),
  },
  scenes: {
    listForProject: vi.fn().mockResolvedValue([{ id: 'scene-1', title: 'Base' }]),
    assemble: vi.fn().mockResolvedValue({
      scene: {
        id: 'scene-new-1',
        project_id: 42,
        title: 'Public Customers Web Application',
        template_type: 'hub_spoke',
        config_json: { template: 'hub_spoke', stages: [] },
        status: 'draft',
        share_slug: null,
        created_at: '2026-12-03T00:00:00Z',
        updated_at: '2026-12-03T00:00:00Z',
        nodes: [{ id: 'n1', label: 'Main System Database', node_type: 'database', redundancy: 1, is_public: false, has_auth: true, scene_id: 'scene-new-1' }],
        edges: [],
      },
      defaults_applied: ['Traffic enters over encrypted HTTPS.'],
    }),
    suggestChips: vi.fn().mockResolvedValue({
      building: 'online_store',
      audience: 'customers',
      capabilities: ['payments', 'notifications'],
      ai_limited: true,
      note: 'Suggestions may be limited without a model API key; chips were pre-selected deterministically.',
    }),
    getSpofs: vi.fn().mockResolvedValue({
      scene_id: 'scene-new-1',
      spofs: [{ title: 'Main System Database', explanation: 'Main System Database is a single point of failure: removing it disconnects 2 of 3 services from ingress.' }],
    }),
    publish: vi.fn().mockResolvedValue({ id: 'scene-new-1', share_slug: 'abc12345' }),
  },
  ai: {
    createGeneration: vi.fn(),
    getGeneration: vi.fn(),
    applyGeneration: vi.fn(),
  },
}))

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Phase 3: QuickAssembleWizard and First-Class Importers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('assembles in 3 taps without AI keys and offers Play, Break it, Share actions', async () => {
    wrap(<AIGenerateWorkspace />)

    // First-class importers visible, SQL DDL hidden behind Advanced toggle
    expect(screen.getByText('Import Docker Compose')).toBeDefined()
    expect(screen.getByText('Import OpenAPI / Swagger')).toBeDefined()
    expect(screen.queryByText('SQL DDL Schema')).toBeNull()

    // Toggle advanced importers
    fireEvent.click(screen.getByText(/Advanced importers/i))
    expect(screen.getByText('SQL DDL Schema')).toBeDefined()
    expect(screen.getByText('Mermaid Diagram')).toBeDefined()

    // Tap choices and Assemble
    fireEvent.click(screen.getByText('Online Store'))
    fireEvent.click(screen.getByText('Payments & Billing'))
    fireEvent.click(screen.getByTestId('assemble-3d-btn'))

    await waitFor(() => {
      expect(scenes.assemble).toHaveBeenCalledWith('42', expect.objectContaining({
        building: 'online_store',
        capabilities: expect.arrayContaining(['payments']),
      }))
    })

    // Play / Break it / Share appear immediately
    const breakBtn = await screen.findByTestId('post-assemble-break-btn')
    fireEvent.click(breakBtn)
    await waitFor(() => {
      expect(screen.getByText(/Main System Database is a single point of failure/i)).toBeDefined()
    })

    const shareBtn = screen.getByTestId('post-assemble-share-btn')
    fireEvent.click(shareBtn)
    await waitFor(() => {
      expect(screen.getByText(/\/p\/abc12345/)).toBeDefined()
    })
  })
})
