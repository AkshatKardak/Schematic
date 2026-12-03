import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import SceneBuilder from '../pages/SceneBuilder'
import AICopilotDrawer from '../components/AICopilotDrawer'
import { api, ai } from '../lib/api'
import { useUIStore } from '../stores/uiStore'
import {
  generateStarterStages,
  inferTechnicalDescription,
  inferPresenterNotes,
  inferTopologyTemplate,
  parseSpecToStages,
  applyAutoFixPatch,
} from '../lib/builderAutomation'

// Mock react-router-dom navigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

// Mock 3D Canvas & Drei
vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: any) => <div data-testid="mock-canvas">{children}</div>,
  useFrame: vi.fn(),
  useThree: () => ({
    camera: {
      position: { set: vi.fn(), x: 0, y: 2, z: 7 },
      lookAt: vi.fn(),
    },
  }),
}))

vi.mock('@react-three/drei', () => ({
  Line: () => <div data-testid="mock-line" />,
  OrbitControls: () => <div data-testid="mock-orbit-controls" />,
  Html: ({ children }: any) => <div data-testid="mock-html">{children}</div>,
}))

// Mock collaboration hook
vi.mock('../hooks/useSceneCollaboration', () => ({
  useSceneCollaboration: () => ({
    collaborators: [],
    collaboratorCount: 1,
    sendCursor: vi.fn(),
  }),
}))

const sampleRecommendations = [
  {
    id: 'rec_1',
    category: 'reliability',
    severity: 'high',
    title: "Deploy Redundant Replica for 'Database Primary'",
    target_node_id: 'Database Primary',
    description: 'Single point of failure detected without active standby.',
    actionable_step: 'Add standby replica.',
    auto_fix_patch: {
      type: 'add_redundancy',
      node_id: 'node-db',
    },
  },
]

// Mock API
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
    ai: {
      analyzeTopology: vi.fn().mockResolvedValue({
        reliability_score: 85,
        security_score: 90,
        scalability_score: 80,
        spof_nodes: [],
        security_violations: [],
        recommendations: [
          {
            id: 'rec_1',
            category: 'reliability',
            severity: 'high',
            title: "Deploy Redundant Replica for 'Database Primary'",
            target_node_id: 'Database Primary',
            description: 'Single point of failure detected without active standby.',
            actionable_step: 'Add standby replica.',
            auto_fix_patch: {
              type: 'add_redundancy',
              node_id: 'node-db',
            },
          },
        ],
      }),
      queryCopilot: vi.fn().mockResolvedValue({
        answer: 'Architecture looks robust with high reliability.',
        highlight_node_ids: [],
      }),
    },
  }
})

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

describe('Fix 20: Scene Builder Automation & One-Shot Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useUIStore.setState({ toasts: [] })
  })

  describe('Builder Automation Unit Helpers', () => {
    it('generates event-driven starter stages when description mentions kafka/events', () => {
      const stages = generateStarterStages('Telemetry Stream', 'Event-driven real-time Kafka pipeline')
      expect(stages.length).toBeGreaterThanOrEqual(3)
      expect(stages[0].title).toContain('Telemetry Stream Ingestion Edge')
      expect(stages[1].title).toContain('Partitioned Event Broker')
    })

    it('infers technical descriptions and presenter notes accurately', () => {
      const desc = inferTechnicalDescription('Redis Session Cache', 1, 4)
      expect(desc).toContain('in-memory cache layer')

      const notes = inferPresenterNotes('Postgres Primary DB')
      expect(notes).toContain('multi-AZ')
    })

    it('infers topology template from prompt keywords', () => {
      expect(inferTopologyTemplate('High-throughput Kafka streaming mesh')).toBe('event_driven_mesh')
      expect(inferTopologyTemplate('CQRS event sourcing read write split')).toBe('cqrs_event_sourcing')
      expect(inferTopologyTemplate('Central hub and spoke gateway')).toBe('hub_spoke')
      expect(inferTopologyTemplate('Microservice DAG service mesh')).toBe('microservices_dag')
    })

    it('parses OpenAPI and Docker Compose specs into stages', () => {
      const openApiSpec = `
        openapi: 3.0.0
        paths:
          /auth/login:
            post: {}
          /users/{id}:
            get: {}
          /orders:
            post: {}
      `
      const result = parseSpecToStages(openApiSpec)
      expect(result.stages.length).toBeGreaterThanOrEqual(3)
      expect(result.stages[0].title).toBe('OpenAPI Ingress Gateway')
      expect(result.template).toBe('hub_spoke')
    })

    it('applies auto_fix_patch actions cleanly', () => {
      const initial = [
        { title: 'Payment Service', description: 'Core API', color: '#4CB8C4' },
      ]

      // 1. Redundancy patch
      const redResult = applyAutoFixPatch(initial, { type: 'add_redundancy', node_id: 'payment' }, { target_node_id: 'Payment Service' })
      expect(redResult.stages.length).toBe(2)
      expect(redResult.stages[1].title).toBe('Payment Service (Standby Replica)')

      // 2. Gateway patch
      const gwResult = applyAutoFixPatch(initial, { type: 'insert_gateway' })
      expect(gwResult.stages.length).toBe(2)
      expect(gwResult.stages[0].title).toBe('API Gateway & Security Boundary')

      // 3. Cache patch
      const cacheResult = applyAutoFixPatch(initial, { type: 'insert_cache' })
      expect(cacheResult.stages.length).toBe(2)
      expect(cacheResult.stages.some((s) => s.title.includes('Redis Cache'))).toBe(true)
    })
  })

  describe('Interactive SceneBuilder Component Flow', () => {
    it('(a) Auto-seed on mount: an empty scene opens with non-empty, editable draft stages', async () => {
      const mockedApiGet = vi.mocked(api.get)
      mockedApiGet.mockImplementation((url: string) => {
        if (url.includes('/projects/10/scenes')) {
          return Promise.resolve({ data: [] })
        }
        if (url.includes('/projects/10')) {
          return Promise.resolve({
            data: { id: 10, name: 'Autonomous Drone Fleet', description: 'Real-time telemetry and edge telemetry mesh' },
          })
        }
        return Promise.resolve({ data: {} })
      })

      const queryClient = createTestQueryClient()

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/projects/10/edit']}>
            <Routes>
              <Route path="/projects/:id/edit" element={<SceneBuilder />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )

      // Verify canvas and stages list rendered
      await waitFor(() => {
        expect(screen.getByTestId('mock-canvas')).toBeDefined()
        const stage01Badge = screen.getAllByText('01')[0]
        expect(stage01Badge).toBeDefined()
      })

      // Title input is editable and pre-filled with starter architecture
      await waitFor(() => {
        const titleInputs = screen.getAllByPlaceholderText('Stage Title')
        expect(titleInputs.length).toBeGreaterThanOrEqual(2)
        expect((titleInputs[0] as HTMLInputElement).value).toContain('Autonomous Drone Fleet')
      })

      // Description is populated
      const descInputs = screen.getAllByPlaceholderText(/Stage description/i)
      expect((descInputs[0] as HTMLTextAreaElement).value.length).toBeGreaterThan(10)
    })

    it('(b) One-box generation: generates stages and layout from natural language prompt in one shot', async () => {
      const mockedApiGet = vi.mocked(api.get)
      const mockedApiPost = vi.mocked(api.post)

      mockedApiGet.mockResolvedValue({
        data: [{ id: 'scene-1', project_id: 10, title: 'Drone Pipeline', stages: [] }],
      })

      mockedApiPost.mockImplementation((url: string, payload: any) => {
        if (url === '/ai/generate-scene') {
          return Promise.resolve({
            data: {
              scene_config: {
                title: 'Streaming Telemetry Pipeline',
                stages: [
                  { title: 'Edge Telemetry Gateway', description: 'WAF and TLS ingress' },
                  { title: 'Kafka Message Broker', description: 'Partitioned event broker' },
                  { title: 'Analytics Worker Swarm', description: 'Distributed stream processor' },
                ],
                edges: [{ from_node: 'n1', to_node: 'n2' }],
              },
            },
          })
        }
        return Promise.resolve({ data: {} })
      })

      const queryClient = createTestQueryClient()

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/projects/10/edit']}>
            <Routes>
              <Route path="/projects/:id/edit" element={<SceneBuilder />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )

      // Wait for Studio shell to finish loading; prompt synthesis starts collapsed inside Advanced
      await waitFor(() => {
        expect(screen.getByTestId('left-rail-advanced-toggle')).toBeDefined()
      })
      expect(screen.queryByTestId('one-box-prompt-input')).toBeNull()
      expect(screen.queryByText('+CQRS')).toBeNull()

      // Expand Advanced disclosure to access prompt synthesis
      fireEvent.click(screen.getByTestId('left-rail-advanced-toggle'))

      const promptInput = screen.getByTestId('one-box-prompt-input')
      fireEvent.change(promptInput, {
        target: { value: 'Streaming Telemetry Pipeline with Kafka and Analytics Worker' },
      })

      const generateBtn = screen.getByTestId('one-box-generate-btn')
      fireEvent.click(generateBtn)

      // Wait for generation to populate form
      await waitFor(() => {
        expect(screen.getAllByDisplayValue('Edge Telemetry Gateway')[0]).toBeDefined()
        expect(screen.getByDisplayValue('Kafka Message Broker')).toBeDefined()
        expect(screen.getByDisplayValue('Analytics Worker Swarm')).toBeDefined()
      })

      // Toast confirms one-shot generation
      const toasts = useUIStore.getState().toasts
      expect(toasts.some((t) => t.message.includes('Generated 3 stages') && t.variant === 'success')).toBe(true)
    })

    it('(c) Auto-describe fills empty stage titles and descriptions', async () => {
      const mockedApiGet = vi.mocked(api.get)
      mockedApiGet.mockResolvedValue({
        data: [{ id: 'scene-1', project_id: 10, title: 'Drone Pipeline', stages: [] }],
      })

      const queryClient = createTestQueryClient()

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/projects/10/edit']}>
            <Routes>
              <Route path="/projects/:id/edit" element={<SceneBuilder />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )

      // Wait for builder UI to load
      await waitFor(() => {
        expect(screen.getByTestId('add-stage-btn')).toBeDefined()
      })

      // Add a blank stage manually
      const addStageBtn = screen.getByTestId('add-stage-btn')
      fireEvent.click(addStageBtn)

      const descInputs = screen.getAllByPlaceholderText(/Stage description/i)
      const lastDesc = descInputs[descInputs.length - 1] as HTMLTextAreaElement
      expect(lastDesc.value).toBe('')

      // Click Auto-Describe button
      const autoDescribeBtn = screen.getByTestId('auto-describe-btn')
      fireEvent.click(autoDescribeBtn)

      // Verify that description was synthesized and filled
      await waitFor(() => {
        const currentDescInputs = screen.getAllByPlaceholderText(/Stage description/i)
        const updatedLastDesc = currentDescInputs[currentDescInputs.length - 1] as HTMLTextAreaElement
        expect(updatedLastDesc.value.length).toBeGreaterThan(15)
      })

      const toasts = useUIStore.getState().toasts
      expect(toasts.some((t) => t.message.includes('Auto-described') && t.variant === 'success')).toBe(true)
    })

    it('(d) AICopilotDrawer one-click Apply executes recommendation auto_fix_patch', async () => {
      const onApplyPatch = vi.fn()

      render(
        <AICopilotDrawer
          isOpen={true}
          onClose={vi.fn()}
          stages={[{ title: 'Database Primary', description: 'Postgres' }]}
          onApplyPatch={onApplyPatch}
        />
      )

      expect(screen.getByText('3D ARCHITECTURE COPILOT & AUDIT')).toBeDefined()

      // Wait for recommendations to render
      await waitFor(() => {
        expect(screen.getByTestId('apply-fix-rec_1')).toBeDefined()
      })

      const applyFixBtn = screen.getByTestId('apply-fix-rec_1')
      fireEvent.click(applyFixBtn)

      // Assert onApplyPatch was called with the auto_fix_patch payload and recommendation
      expect(onApplyPatch).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'add_redundancy', node_id: 'node-db' }),
        expect.objectContaining({ id: 'rec_1' })
      )
    })
  })
})
