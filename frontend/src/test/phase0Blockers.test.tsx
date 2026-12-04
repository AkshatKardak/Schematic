import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PublishChecklistModal from '../components/PublishChecklistModal'
import VersionHistoryDrawer from '../components/VersionHistoryDrawer'
import SceneBuilder from '../pages/SceneBuilder'
import { api } from '../lib/api'

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: any) => <div data-testid="mock-canvas">{children}</div>,
  useFrame: vi.fn(),
  useThree: () => ({
    camera: { position: { set: vi.fn(), x: 0, y: 2, z: 7 }, lookAt: vi.fn() },
  }),
}))

vi.mock('@react-three/drei', () => ({
  Line: () => <div data-testid="mock-line" />,
  OrbitControls: () => <div data-testid="mock-orbit-controls" />,
  Html: ({ children }: any) => <div data-testid="mock-html">{children}</div>,
}))

vi.mock('../hooks/useSceneCollaboration', () => ({
  useSceneCollaboration: () => ({
    collaborators: [],
    collaboratorCount: 1,
    sendCursor: vi.fn(),
  }),
}))

vi.mock('../lib/api', () => {
  const mockApi = {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  }
  return { api: mockApi, default: mockApi }
})

function makeQC() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
}

describe('Phase 0 Blockers: Modals Unwrap .data & Editor Autosave + Load Gate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('PublishChecklistModal unwraps response.data and displays real checklist items', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        ready: true,
        checks: [
          { key: 'stage_count', label: 'Minimum 2 stages defined', passed: true, message: '3 stages defined.' },
        ],
      },
    })

    render(
      <QueryClientProvider client={makeQC()}>
        <PublishChecklistModal
          isOpen={true}
          sceneId="scene-1"
          onClose={vi.fn()}
          onConfirmPublish={vi.fn()}
          isPublishing={false}
        />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('READY TO PUBLISH')).toBeDefined()
      expect(screen.getByText('Minimum 2 stages defined')).toBeDefined()
    })
  })

  it('VersionHistoryDrawer unwraps response.data and renders versions and diffs', async () => {
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url.endsWith('/versions')) {
        return Promise.resolve({
          data: [
            { id: 'ver-1', version_number: 2, change_summary: 'Updated checkout step', created_at: '2026-12-04T00:00:00Z' },
          ],
        })
      }
      return Promise.resolve({
        data: {
          version: { id: 'ver-1', version_number: 2, change_summary: 'Updated checkout step', created_at: '2026-12-04T00:00:00Z' },
          diff_from_current: { stage_changes: [{ title: 'Checkout Stage', change_type: 'modified' }] },
        },
      })
    })

    render(
      <QueryClientProvider client={makeQC()}>
        <VersionHistoryDrawer isOpen={true} sceneId="scene-1" onClose={vi.fn()} />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('v2')).toBeDefined()
      expect(screen.getByText('Updated checkout step')).toBeDefined()
    })

    fireEvent.click(screen.getByText('Updated checkout step'))
    await waitFor(() => {
      expect(screen.getByText('Checkout Stage')).toBeDefined()
    })
  })

  it('does not flash starter stages during Slow 3G loading and debounces PATCH autosave', async () => {
    let resolveScenes!: (val: any) => void
    const pendingScenesPromise = new Promise((resolve) => {
      resolveScenes = resolve
    })

    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url.includes('/projects/10/scenes')) return pendingScenesPromise as any
      if (url.includes('/projects/10')) {
        return Promise.resolve({ data: { id: 10, name: 'Slow Network App', description: 'Realtime app' } })
      }
      if (url.includes('/health')) return Promise.resolve({ data: { score: 88, level: 'good', findings: [] } })
      return Promise.resolve({ data: {} })
    })
    vi.mocked(api.patch).mockResolvedValue({ data: {} })

    render(
      <QueryClientProvider client={makeQC()}>
        <MemoryRouter initialEntries={['/projects/10/edit']}>
          <Routes>
            <Route path="/projects/:id/edit" element={<SceneBuilder />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    // While Slow 3G scenes request is pending, skeleton renders and zero starter stages flash in
    expect(screen.getByText(/INITIALIZING CAD BLUEPRINT STUDIO/i)).toBeDefined()
    expect(screen.queryByDisplayValue(/Ingestion Edge/i)).toBeNull()

    await act(async () => {
      resolveScenes({
        data: [
          {
            id: 'scene-real-1',
            project_id: 10,
            title: 'Real App',
            template_type: 'linear_pipeline',
            config_json: { template: 'linear_pipeline', stages: [] },
            stages: [
              { id: 'stg-1', title: 'Real Customer Checkout', description: 'Existing step', color: '#4CB8C4' },
            ],
            nodes: [],
            edges: [],
          },
        ],
      })
    })

    await waitFor(() => {
      expect(screen.getAllByDisplayValue('Real Customer Checkout').length).toBeGreaterThanOrEqual(1)
    })
    expect(screen.getByText('Saved ✓')).toBeDefined()
    expect(api.patch).not.toHaveBeenCalled()

    // Edit stage title -> shows Saving… and debounces (~800ms) -> PATCH persists -> Saved ✓
    const titleInput = screen.getAllByPlaceholderText('Stage Title')[0]
    fireEvent.change(titleInput, { target: { value: 'Updated Checkout Step' } })

    await waitFor(() => {
      expect(screen.getByText('Saving…')).toBeDefined()
    })

    await waitFor(
      () => {
        expect(api.patch).toHaveBeenCalledTimes(1)
      },
      { timeout: 2500 }
    )

    expect(api.patch).toHaveBeenCalledWith(
      '/scenes/scene-real-1',
      expect.objectContaining({
        config_json: expect.objectContaining({
          stages: expect.arrayContaining([
            expect.objectContaining({ title: 'Updated Checkout Step' }),
          ]),
        }),
      })
    )
    await waitFor(() => {
      expect(screen.getByText('Saved ✓')).toBeDefined()
    })
  })

  it('shows error state with empty stages when scene load fails (never seeds starter stages)', async () => {
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url.includes('/projects/10/scenes')) {
        return Promise.reject({ response: { status: 500, data: { detail: 'Server unavailable' } } })
      }
      if (url.includes('/projects/10')) {
        return Promise.resolve({ data: { id: 10, name: 'Failing App', description: '' } })
      }
      return Promise.resolve({ data: {} })
    })

    render(
      <QueryClientProvider client={makeQC()}>
        <MemoryRouter initialEntries={['/projects/10/edit']}>
          <Routes>
            <Route path="/projects/:id/edit" element={<SceneBuilder />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(
      () => {
        expect(screen.getByText('Failed to Load Scene')).toBeDefined()
      },
      { timeout: 3000 }
    )
    expect(screen.queryByPlaceholderText('Stage Title')).toBeNull()
  })
})
