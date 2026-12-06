import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AISceneGeneratorModal from '../components/AISceneGeneratorModal'
import AIGenerateWorkspace from '../pages/AIGenerateWorkspace'
import {
  convertGeneratedConfigToSceneConfig,
  appendStagesToConfig,
  replaceSceneConfig,
  VALID_SCENE_TEMPLATES,
} from '../lib/sceneConfigConverter'
import { api } from '../lib/api'

// Mock react-router-dom navigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: '42' }),
  }
})

// Mock ProjectWorkspaceLayout to isolate page content
vi.mock('../components/ProjectWorkspaceLayout', () => ({
  default: ({ children }: any) => <div data-testid="workspace-layout">{children}</div>,
}))

// Mock API module
vi.mock('../lib/api', () => {
  const mockApiInstance = {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  }
  return {
    api: mockApiInstance,
    default: mockApiInstance,
    projects: {
      list: vi.fn().mockResolvedValue([]),
      get: vi.fn().mockResolvedValue({ id: 42, name: 'Project 42' }),
      create: vi.fn().mockResolvedValue({ id: 42, name: 'Project 42' }),
    },
    scenes: {
      listForProject: vi.fn().mockResolvedValue([{ id: 'scene-current-1', title: 'Current Scene' }]),
      get: vi.fn().mockResolvedValue({ id: 'scene-current-1', title: 'Current Scene' }),
      patch: vi.fn().mockResolvedValue({ id: 'scene-current-1' }),
      create: vi.fn().mockResolvedValue({ id: 'scene-new-1' }),
    },
    ai: {
      createGeneration: vi.fn().mockResolvedValue({ id: 'job-123', status: 'completed' }),
      getGeneration: vi.fn().mockResolvedValue({ id: 'job-123', status: 'completed' }),
      applyGeneration: vi.fn().mockResolvedValue({ id: 'scene-current-1' }),
    },
  }
})

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/projects/42/builder']}>
        <Routes>
          <Route path="/projects/:id/builder" element={ui} />
          <Route path="/projects/:id/generate" element={ui} />
          <Route path="*" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Fix 21: Scene Config Converter & Schema Harmonizer', () => {
  it('converts GeneratedSceneConfig with nodes, edges, and stages into valid scene config_json', () => {
    const generated = {
      title: 'Kafka Telemetry Pipeline',
      description: 'Distributed event processing stream',
      template: 'event_driven_mesh',
      nodes: [
        { id: 'node-1', label: 'MQTT Ingress', type: 'client', position: [-8, 0, 0] },
        { id: 'node-2', label: 'Kafka Broker', type: 'queue', position: [0, 2, -4] },
      ],
      edges: [
        { from_node: 'node-1', to_node: 'node-2', label: 'Stream Payload', animated: true },
      ],
      stages: [
        { id: 's1', title: 'Ingestion Layer', description: 'Edge device stream collection', order: 1, focus_node_ids: ['node-1'] },
        { id: 's2', title: 'Partition Swarm', description: 'Partitioned consumer worker pool', order: 2, focus_node_ids: ['node-2'] },
      ],
    }

    const converted = convertGeneratedConfigToSceneConfig(generated)

    // Template validation
    expect(VALID_SCENE_TEMPLATES).toContain(converted.template)
    expect(converted.template).toBe('event_driven_mesh')

    // Stage validation (every stage must have non-empty title string)
    expect(converted.stages).toHaveLength(2)
    converted.stages.forEach((stg, i) => {
      expect(typeof stg.title).toBe('string')
      expect(stg.title.trim().length).toBeGreaterThan(0)
      expect(stg.order).toBe(i + 1)
    })

    // Nodes & connections
    expect(converted.nodes).toHaveLength(2)
    expect(converted.edges).toHaveLength(1)
    expect(converted.connections).toEqual([{ from: 'node-1', to: 'node-2', label: 'Stream Payload' }])
    expect(converted.theme).toHaveProperty('primary')
    expect(converted.theme).toHaveProperty('background')
  })

  it('converts SystemModel AST and synthesizes stages from nodes if stages array is empty', () => {
    const systemModelInput = {
      model: {
        nodes: [
          { id: 'gw-1', label: 'API Gateway', type: 'gateway', description: 'Handles ingress traffic' },
          { id: 'db-1', label: 'PostgreSQL Store', type: 'database', description: 'Persistent relational state' },
        ],
        edges: [
          { from: 'gw-1', to: 'db-1', label: 'Query' },
        ],
      },
    }

    const converted = convertGeneratedConfigToSceneConfig(systemModelInput)
    expect(converted.nodes).toHaveLength(2)
    expect(converted.stages).toHaveLength(2)
    expect(converted.stages[0].title).toBe('API Gateway')
    expect(converted.stages[1].title).toBe('PostgreSQL Store')
    expect(converted.stages[0].focus_node_ids).toEqual(['gw-1'])
  })

  it('appends stages to existing scene config and increments order indices correctly', () => {
    const existing = {
      template: 'linear_pipeline',
      stages: [
        { id: 'stg-1', title: 'Existing Stage 1', order: 1 },
      ],
      nodes: [
        { id: 'n1', label: 'Node 1', type: 'service' },
      ],
      edges: [],
    }

    const incoming = convertGeneratedConfigToSceneConfig({
      stages: [
        { id: 'new-stg-1', title: 'Appended Stage 2' },
        { id: 'new-stg-2', title: 'Appended Stage 3' },
      ],
      nodes: [
        { id: 'n2', label: 'Node 2', type: 'database' },
      ],
      edges: [
        { from_node: 'n1', to_node: 'n2', label: 'Sync' },
      ],
    })

    const merged = appendStagesToConfig(existing, incoming)
    expect(merged.stages).toHaveLength(3)
    expect(merged.stages[0].title).toBe('Existing Stage 1')
    expect(merged.stages[1].title).toBe('Appended Stage 2')
    expect(merged.stages[1].order).toBe(2)
    expect(merged.stages[2].title).toBe('Appended Stage 3')
    expect(merged.stages[2].order).toBe(3)
    expect(merged.nodes).toHaveLength(2)
    expect(merged.edges).toHaveLength(1)
  })

  it('replaces existing scene configuration cleanly', () => {
    const incoming = convertGeneratedConfigToSceneConfig({
      stages: [{ id: 'fresh-1', title: 'Brand New Ingress' }],
      nodes: [{ id: 'fn-1', label: 'Edge Proxy', type: 'gateway' }],
    })

    const replaced = replaceSceneConfig(incoming)
    expect(replaced.stages).toHaveLength(1)
    expect(replaced.stages[0].title).toBe('Brand New Ingress')
    expect(replaced.stages[0].order).toBe(1)
  })
})

describe('Fix 21: AISceneGeneratorModal Project & Scene Context Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('generates from inside a project builder: keeps the SAME scene id, applies via PATCH, and does NOT create a project', async () => {
    const mockPatch = vi.fn().mockResolvedValue({
      data: {
        id: 'scene-77',
        project_id: 42,
        template_type: 'event_driven_mesh',
        config_json: { stages: [{ title: 'Ingestion' }] },
      },
    })
    vi.mocked(api.patch).mockImplementation(mockPatch)
    vi.mocked(api.post).mockResolvedValue({
      data: {
        scene_config: {
          title: 'Realtime Mesh',
          description: 'High throughput pipeline',
          template: 'event_driven_mesh',
          nodes: [{ id: 'n1', label: 'Broker', type: 'queue' }],
          edges: [],
          stages: [{ id: 's1', title: 'Broker Stage', description: 'Telemetry broker' }],
        },
      },
    })

    const onApplied = vi.fn()
    const onClose = vi.fn()

    renderWithClient(
      <AISceneGeneratorModal
        isOpen={true}
        onClose={onClose}
        projectId="42"
        sceneId="scene-77"
        onApplied={onApplied}
      />
    )

    // Fill prompt and trigger generation
    const textarea = screen.getByTestId('ai-prompt-input')
    fireEvent.change(textarea, { target: { value: 'Build a high throughput event mesh' } })

    const generateBtn = screen.getByTestId('generate-btn')
    fireEvent.click(generateBtn)

    // Wait for preview card to appear
    await waitFor(() => {
      expect(screen.getByText('Realtime Mesh')).toBeDefined()
    })

    // Mode buttons should be visible because projectId is provided
    expect(screen.getByTestId('modal-mode-replace')).toBeDefined()
    expect(screen.getByTestId('modal-mode-append')).toBeDefined()
    expect(screen.getByTestId('modal-mode-new')).toBeDefined()

    // Trigger Apply (default mode is replace_scene)
    const applyBtn = screen.getByTestId('apply-scene-btn')
    fireEvent.click(applyBtn)

    await waitFor(() => {
      // Must PATCH the existing scene id
      expect(mockPatch).toHaveBeenCalledWith(
        '/scenes/scene-77',
        expect.objectContaining({
          template_type: 'event_driven_mesh',
          config_json: expect.objectContaining({
            template: 'event_driven_mesh',
            stages: expect.arrayContaining([
              expect.objectContaining({ title: 'Broker Stage' }),
            ]),
          }),
        })
      )
      // Must NOT create a new project
      expect(api.post).not.toHaveBeenCalledWith('/projects/', expect.anything())
      // Must NOT navigate away
      expect(mockNavigate).not.toHaveBeenCalled()
      // Call onApplied callback and close
      expect(onApplied).toHaveBeenCalled()
      expect(onClose).toHaveBeenCalled()
    })
  })

  it('supports append_stages mode inside project builder: fetches existing scene and appends stages', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        id: 'scene-77',
        config_json: {
          template: 'linear_pipeline',
          stages: [{ id: 's-old', title: 'Old Stage 1', order: 1 }],
          nodes: [{ id: 'n-old', label: 'Old Node', type: 'service' }],
          edges: [],
        },
      },
    })
    const mockPatch = vi.fn().mockResolvedValue({
      data: { id: 'scene-77', project_id: 42 },
    })
    vi.mocked(api.patch).mockImplementation(mockPatch)
    vi.mocked(api.post).mockResolvedValue({
      data: {
        scene_config: {
          title: 'Extra Analytics',
          description: 'Analytics sink',
          nodes: [{ id: 'n-new', label: 'Sink', type: 'database' }],
          edges: [],
          stages: [{ id: 's-new', title: 'Analytics Sink Stage' }],
        },
      },
    })

    renderWithClient(
      <AISceneGeneratorModal
        isOpen={true}
        onClose={vi.fn()}
        projectId="42"
        sceneId="scene-77"
      />
    )

    fireEvent.change(screen.getByTestId('ai-prompt-input'), { target: { value: 'Add analytics sink' } })
    fireEvent.click(screen.getByTestId('generate-btn'))

    await waitFor(() => {
      expect(screen.getByText('Extra Analytics')).toBeDefined()
    })

    // Click "Append Stages" mode
    fireEvent.click(screen.getByTestId('modal-mode-append'))

    // Click Apply
    fireEvent.click(screen.getByTestId('apply-scene-btn'))

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        '/scenes/scene-77',
        expect.objectContaining({
          config_json: expect.objectContaining({
            stages: expect.arrayContaining([
              expect.objectContaining({ title: 'Old Stage 1', order: 1 }),
              expect.objectContaining({ title: 'Analytics Sink Stage', order: 2 }),
            ]),
          }),
        })
      )
      expect(api.post).not.toHaveBeenCalledWith('/projects/', expect.anything())
    })
  })

  it('supports create_new_scene mode inside project builder: calls POST /projects/{id}/scenes and no extra project', async () => {
    const mockPost = vi.fn().mockImplementation((url: string) => {
      if (url === '/ai/generate-scene') {
        return Promise.resolve({
          data: {
            scene_config: {
              title: 'Subsystem Model',
              description: 'Independent model',
              stages: [{ title: 'Subsystem Ingress' }],
              nodes: [],
              edges: [],
            },
          },
        })
      }
      if (url === '/projects/42/scenes') {
        return Promise.resolve({
          data: { id: 'scene-new-99', project_id: 42 },
        })
      }
      return Promise.reject(new Error(`Unexpected post url: ${url}`))
    })
    vi.mocked(api.post).mockImplementation(mockPost)

    renderWithClient(
      <AISceneGeneratorModal
        isOpen={true}
        onClose={vi.fn()}
        projectId="42"
        sceneId="scene-77"
      />
    )

    fireEvent.change(screen.getByTestId('ai-prompt-input'), { target: { value: 'Generate secondary model' } })
    fireEvent.click(screen.getByTestId('generate-btn'))

    await waitFor(() => {
      expect(screen.getByText('Subsystem Model')).toBeDefined()
    })

    // Select "Add as New Scene"
    fireEvent.click(screen.getByTestId('modal-mode-new'))
    fireEvent.click(screen.getByTestId('apply-scene-btn'))

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith(
        '/projects/42/scenes',
        expect.objectContaining({
          config_json: expect.objectContaining({
            stages: expect.arrayContaining([
              expect.objectContaining({ title: 'Subsystem Ingress' }),
            ]),
          }),
        })
      )
      // Never created a new project
      expect(mockPost).not.toHaveBeenCalledWith('/projects/', expect.anything())
    })
  })

  it('when launched with no project context (from Dashboard): creates project, creates scene with converted config, and navigates to real id', async () => {
    const mockPost = vi.fn().mockImplementation((url: string) => {
      if (url === '/ai/generate-scene') {
        return Promise.resolve({
          data: {
            scene_config: {
              title: 'Autonomous Fleet Router',
              description: 'Dispatch coordination engine',
              stages: [{ title: 'Fleet Ingress' }],
              nodes: [{ id: 'f1', label: 'Router' }],
              edges: [],
            },
          },
        })
      }
      if (url === '/projects/') {
        return Promise.resolve({
          data: { id: 88, name: 'Autonomous Fleet Router' },
        })
      }
      if (url === '/projects/88/scenes') {
        return Promise.resolve({
          data: { id: 'scene-888', project_id: 88 },
        })
      }
      return Promise.reject(new Error(`Unexpected url ${url}`))
    })
    vi.mocked(api.post).mockImplementation(mockPost)

    renderWithClient(
      <AISceneGeneratorModal
        isOpen={true}
        onClose={vi.fn()}
        projectId={undefined}
      />
    )

    fireEvent.change(screen.getByTestId('ai-prompt-input'), { target: { value: 'Build autonomous fleet router' } })
    fireEvent.click(screen.getByTestId('generate-btn'))

    await waitFor(() => {
      expect(screen.getByText('Autonomous Fleet Router')).toBeDefined()
    })

    // Click Create Project & Open in Builder
    fireEvent.click(screen.getByTestId('apply-scene-btn'))

    await waitFor(() => {
      // 1. Created real project
      expect(mockPost).toHaveBeenCalledWith(
        '/projects/',
        expect.objectContaining({ name: 'Autonomous Fleet Router' })
      )
      // 2. Created initial scene with converted preview
      expect(mockPost).toHaveBeenCalledWith(
        '/projects/88/scenes',
        expect.objectContaining({
          config_json: expect.objectContaining({
            stages: expect.arrayContaining([
              expect.objectContaining({ title: 'Fleet Ingress' }),
            ]),
          }),
        })
      )
      // 3. Navigated to real id
      expect(mockNavigate).toHaveBeenCalledWith('/projects/88/edit')
    })
  })

  it('on apply failure: displays error message and does NOT navigate or create Date.now() fake project', async () => {
    vi.mocked(api.post).mockImplementation((url: string) => {
      if (url === '/ai/generate-scene') {
        return Promise.resolve({
          data: {
            scene_config: {
              title: 'Fault Tolerant Cluster',
              description: 'Resilient node grid',
              stages: [{ title: 'Cluster Ingress' }],
              nodes: [],
              edges: [],
            },
          },
        })
      }
      return Promise.reject(new Error('Network connection timeout'))
    })

    renderWithClient(
      <AISceneGeneratorModal
        isOpen={true}
        onClose={vi.fn()}
        projectId={undefined}
      />
    )

    fireEvent.change(screen.getByTestId('ai-prompt-input'), { target: { value: 'Fault tolerant cluster' } })
    fireEvent.click(screen.getByTestId('generate-btn'))

    await waitFor(() => {
      expect(screen.getByText('Fault Tolerant Cluster')).toBeDefined()
    })

    fireEvent.click(screen.getByTestId('apply-scene-btn'))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeDefined()
      expect(screen.getByRole('alert').textContent).toMatch(/Network connection timeout/i)
      // Did NOT navigate
      expect(mockNavigate).not.toHaveBeenCalled()
    })
  })
})

describe('Fix 21: AIGenerateWorkspace Three Apply Modes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.get).mockResolvedValue({
      data: [{ id: 'scene-current-1', title: 'Current Scene' }],
    })
  })

  it('renders all three apply mode buttons and wires them', async () => {
    renderWithClient(<AIGenerateWorkspace />)

    // Type a prompt and compile
    const textarea = screen.getByPlaceholderText(/Describe your cloud infrastructure/i)
    fireEvent.change(textarea, { target: { value: 'User sends request to API Gateway then writes to PostgreSQL database' } })

    const compileBtn = screen.getByRole('button', { name: /Compile System Schematic/i })
    fireEvent.click(compileBtn)

    await waitFor(() => {
      expect(screen.getByTestId('apply-replace-scene-btn')).toBeDefined()
      expect(screen.getByTestId('apply-append-stages-btn')).toBeDefined()
      expect(screen.getByTestId('apply-new-scene-btn')).toBeDefined()
    })

    // Click Replace Current
    fireEvent.click(screen.getByTestId('apply-replace-scene-btn'))
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/projects/42/builder')
    })
  })

  it('when applyAiGeneration rejects: no PATCH /scenes/... is issued and error toast is shown', async () => {
    const { useUiStore } = await import('../stores/uiStore')
    const { ai } = await import('../lib/api')
    vi.mocked(ai.applyGeneration).mockRejectedValueOnce(new Error('Apply mutation failed'))

    renderWithClient(<AIGenerateWorkspace />)

    const textarea = screen.getByPlaceholderText(/Describe your cloud infrastructure/i)
    fireEvent.change(textarea, { target: { value: 'User sends request to API Gateway then writes to database' } })
    fireEvent.click(screen.getByRole('button', { name: /Compile System Schematic/i }))

    await waitFor(() => {
      expect(screen.getByTestId('apply-replace-scene-btn')).toBeDefined()
    })

    fireEvent.click(screen.getByTestId('apply-replace-scene-btn'))

    await waitFor(() => {
      // Offline compile button appears only in error state
      expect(screen.getByTestId('use-offline-compile-btn')).toBeDefined()
    })

    // No PATCH /scenes/... was issued on rejection
    expect(api.patch).not.toHaveBeenCalled()
    expect(useUiStore.getState().toasts.some((t) => t.variant === 'error' && t.message.includes('Applying the generated scene failed'))).toBe(true)

    // Clicking offline compile button issues the PATCH
    fireEvent.click(screen.getByTestId('use-offline-compile-btn'))
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        expect.stringContaining('/scenes/scene-current-1'),
        expect.anything()
      )
      expect(mockNavigate).toHaveBeenCalledWith('/projects/42/builder')
    })
  })
})
