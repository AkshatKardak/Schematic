import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Dashboard from '../pages/Dashboard'
import SceneBuilder from '../pages/SceneBuilder'
import { api } from '../lib/api'
import { useUIStore } from '../stores/uiStore'

// Mock react-router-dom's useNavigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

// Mock 3D / R3F Canvas and Drei
vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: any) => <div data-testid="mock-canvas">{children}</div>,
  useFrame: vi.fn(),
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
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    scenes: {
      listForProject: vi.fn(),
      get: vi.fn(),
    },
    billing: {
      getPlans: vi.fn().mockResolvedValue({ plans: [] }),
      getUsage: vi.fn().mockResolvedValue({
        subscription: { status: 'active' },
        plan: { code: 'free', name: 'Free', limits: { max_projects: 2, monthly_ai_generations: 10, exports_allowed: false } },
        usage: { projects: { current: 0, limit: 2 }, ai_generations: { current: 0, limit: 10 } }
      }),
      createOrder: vi.fn(),
      verifyPayment: vi.fn(),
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

describe('Fix 17: Project Empty State, Failed Create, and 404 Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useUIStore.setState({ toasts: [] })
  })

  it('(a) an empty projects response shows the empty state and none of 101/102/103', async () => {
    const mockedApiGet = vi.mocked(api.get)
    mockedApiGet.mockResolvedValueOnce({ data: [] })

    const queryClient = createTestQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    )

    // Wait for the empty state to appear
    await waitFor(() => {
      expect(screen.getByTestId('empty-projects-state')).toBeDefined()
    })

    expect(screen.getByText(/no projects yet/i)).toBeDefined()
    const createButtons = screen.getAllByRole('button', { name: /\+ create schematic/i })
    expect(createButtons.length).toBeGreaterThanOrEqual(1)

    // Assert that NONE of the hardcoded mock projects (101, 102, 103) exist
    expect(screen.queryByText(/Quantum Payment Flow Explainer/i)).toBeNull()
    expect(screen.queryByText(/High-Frequency Order Matching Engine/i)).toBeNull()
    expect(screen.queryByText(/AI Agent Swarm Architecture/i)).toBeNull()
    expect(screen.queryByText('101')).toBeNull()
    expect(screen.queryByText('102')).toBeNull()
    expect(screen.queryByText('103')).toBeNull()
  })

  it('(b) a failed create does not navigate and surfaces an error toast', async () => {
    const mockedApiGet = vi.mocked(api.get)
    const mockedApiPost = vi.mocked(api.post)

    mockedApiGet.mockResolvedValueOnce({ data: [] })
    mockedApiPost.mockRejectedValueOnce({
      response: { status: 500, data: { detail: 'Internal server error while saving project' } },
    })

    const queryClient = createTestQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    )

    // Wait for empty state and click create
    await waitFor(() => {
      expect(screen.getByTestId('empty-projects-state')).toBeDefined()
    })

    const createButtons = screen.getAllByRole('button', { name: /\+ create schematic/i })
    fireEvent.click(createButtons[0])

    // Fill in project name and submit
    const input = screen.getByPlaceholderText(/enter schematic title/i)
    fireEvent.change(input, { target: { value: 'Fault Tolerant Mesh' } })

    const confirmBtn = screen.getByRole('button', { name: /confirm/i })
    fireEvent.click(confirmBtn)

    // Wait for mutation to fail
    await waitFor(() => {
      expect(mockedApiPost).toHaveBeenCalledWith('/projects', {
        name: 'Fault Tolerant Mesh',
        description: '3D Schematic Flow Explainer',
      })
    })

    // Assert navigation was NOT called to any /projects/:id/edit route
    expect(mockNavigate).not.toHaveBeenCalledWith(expect.stringMatching(/\/projects\/.*\/edit/))

    // Assert error toast was added to the UI store
    const toasts = useUIStore.getState().toasts
    expect(toasts.some((t) => t.variant === 'error')).toBe(true)
  })

  it('(c) /projects/999/edit redirects to the dashboard with "Project not found" toast on 404', async () => {
    const mockedApiGet = vi.mocked(api.get)
    mockedApiGet.mockRejectedValue({
      response: { status: 404, data: { detail: 'Project not found' } },
    })

    const queryClient = createTestQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/projects/999/edit']}>
          <Routes>
            <Route path="/projects/:id/edit" element={<SceneBuilder />} />
            <Route path="/dashboard" element={<div data-testid="dashboard-screen">Dashboard View</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    // Wait for 404 handling and navigation redirect
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true })
    })

    // Assert error toast was emitted with "Project not found"
    const toasts = useUIStore.getState().toasts
    expect(toasts.some((t) => t.message.includes('Project not found') && t.variant === 'error')).toBe(true)
  })
})
