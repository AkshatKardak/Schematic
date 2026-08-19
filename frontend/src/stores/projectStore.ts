/**
 * projectStore.ts — Central Project Architecture & Living Graph State
 * ────────────────────────────────────────────────────────────────────
 * Manages the canonical SystemModel, node/edge selections, active view
 * perspective, simulation runner state, health reports, drift findings,
 * and AI generation reviews.
 */

import { create } from 'zustand'
import {
  type SystemModel,
  type SystemNode,
  type SystemEdge,
  type SystemView,
  type SimulationCondition,
  type SimulationResult,
  DEFAULT_RETAIL_SYSTEM_MODEL,
} from '../lib/systemModel'
import { evaluateSystemHealth } from '../lib/healthEngine'
import { runResilienceSimulation } from '../lib/simulationEngine'

export interface GenerationReview {
  acceptedNodeIds: Set<string>
  rejectedNodeIds: Set<string>
  acceptedEdgeIds: Set<string>
  rejectedEdgeIds: Set<string>
  assumptions: Array<{ id: string; text: string; confirmed: boolean }>
}

export type GenerationState =
  | 'idle'
  | 'collecting-input'
  | 'analyzing'
  | 'extracting'
  | 'building-graph'
  | 'validating'
  | 'ready-for-review'
  | 'failed'

interface ProjectStoreState {
  // Canonical System Model
  systemModel: SystemModel
  selectedNodeId: string | null
  selectedEdgeId: string | null
  hoveredNodeId: string | null

  // Active Multi-Perspective Projection View
  activeView: SystemView

  // Simulation State
  activeScenarioId: string | null
  activeSimulationCondition: SimulationCondition | null
  simulationResult: SimulationResult | null
  isSimulating: boolean

  // Health & Risk Radar State
  activeFindingId: string | null

  // AI Generation State
  generationState: GenerationState
  generationReview: GenerationReview | null
  confidenceThreshold: number

  // Filters & Search
  searchQuery: string
  selectedTypeFilters: Set<string>

  // Actions
  setSystemModel: (model: SystemModel) => void
  setSelectedNode: (id: string | null) => void
  setSelectedEdge: (id: string | null) => void
  setHoveredNode: (id: string | null) => void
  setActiveView: (view: SystemView) => void
  setSearchQuery: (query: string) => void
  toggleTypeFilter: (type: string) => void

  // Health actions
  recalculateHealth: () => void
  resolveFinding: (findingId: string) => void
  dismissFinding: (findingId: string) => void

  // Simulation actions
  runSimulation: (scenarioId: string, condition: SimulationCondition) => void
  clearSimulation: () => void

  // Node / Edge mutations
  addNode: (node: SystemNode) => void
  updateNode: (id: string, partial: Partial<SystemNode>) => void
  removeNode: (id: string) => void
  addEdge: (edge: SystemEdge) => void
  removeEdge: (id: string) => void

  // AI Review actions
  setGenerationState: (state: GenerationState) => void
  setGenerationReview: (review: GenerationReview | null) => void
  toggleAssumption: (assumptionId: string) => void
  acceptAllGenerated: () => void
  resetToDefault: () => void
}

export const useProjectStore = create<ProjectStoreState>((set, get) => ({
  systemModel: DEFAULT_RETAIL_SYSTEM_MODEL,
  selectedNodeId: null,
  selectedEdgeId: null,
  hoveredNodeId: null,
  activeView: 'architecture',

  activeScenarioId: 'scen-low-stock',
  activeSimulationCondition: null,
  simulationResult: null,
  isSimulating: false,

  activeFindingId: null,

  generationState: 'idle',
  generationReview: null,
  confidenceThreshold: 0.85,

  searchQuery: '',
  selectedTypeFilters: new Set(),

  setSystemModel: (model) => {
    const health = evaluateSystemHealth(model)
    set({ systemModel: { ...model, health } })
  },

  setSelectedNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
  setSelectedEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),
  setHoveredNode: (id) => set({ hoveredNodeId: id }),
  setActiveView: (view) => set({ activeView: view }),
  setSearchQuery: (query) => set({ searchQuery: query }),

  toggleTypeFilter: (type) => {
    const current = new Set(get().selectedTypeFilters)
    if (current.has(type)) {
      current.delete(type)
    } else {
      current.add(type)
    }
    set({ selectedTypeFilters: current })
  },

  recalculateHealth: () => {
    const { systemModel } = get()
    const health = evaluateSystemHealth(systemModel)
    set({ systemModel: { ...systemModel, health } })
  },

  resolveFinding: (findingId) => {
    const { systemModel } = get()
    const updatedFindings = systemModel.health.findings.map((f) =>
      f.id === findingId ? { ...f, status: 'resolved' as const } : f
    )
    const updatedModel = {
      ...systemModel,
      health: { ...systemModel.health, findings: updatedFindings },
    }
    set({ systemModel: updatedModel })
  },

  dismissFinding: (findingId) => {
    const { systemModel } = get()
    const updatedFindings = systemModel.health.findings.map((f) =>
      f.id === findingId ? { ...f, status: 'dismissed' as const } : f
    )
    const updatedModel = {
      ...systemModel,
      health: { ...systemModel.health, findings: updatedFindings },
    }
    set({ systemModel: updatedModel })
  },

  runSimulation: (scenarioId, condition) => {
    const { systemModel } = get()
    set({ isSimulating: true, activeScenarioId: scenarioId, activeSimulationCondition: condition })
    const result = runResilienceSimulation(systemModel, scenarioId, condition)
    set({ simulationResult: result, isSimulating: false })
  },

  clearSimulation: () => {
    set({ simulationResult: null, activeSimulationCondition: null, isSimulating: false })
  },

  addNode: (node) => {
    const { systemModel } = get()
    const updatedNodes = [...systemModel.nodes, node]
    const updatedModel = { ...systemModel, nodes: updatedNodes }
    const health = evaluateSystemHealth(updatedModel)
    set({ systemModel: { ...updatedModel, health } })
  },

  updateNode: (id, partial) => {
    const { systemModel } = get()
    const updatedNodes = systemModel.nodes.map((n) => (n.id === id ? { ...n, ...partial } : n))
    const updatedModel = { ...systemModel, nodes: updatedNodes }
    const health = evaluateSystemHealth(updatedModel)
    set({ systemModel: { ...updatedModel, health } })
  },

  removeNode: (id) => {
    const { systemModel } = get()
    const updatedNodes = systemModel.nodes.filter((n) => n.id !== id)
    const updatedEdges = systemModel.edges.filter((e) => e.source !== id && e.target !== id)
    const updatedModel = { ...systemModel, nodes: updatedNodes, edges: updatedEdges }
    const health = evaluateSystemHealth(updatedModel)
    set({ systemModel: { ...updatedModel, health }, selectedNodeId: null })
  },

  addEdge: (edge) => {
    const { systemModel } = get()
    const updatedEdges = [...systemModel.edges, edge]
    const updatedModel = { ...systemModel, edges: updatedEdges }
    const health = evaluateSystemHealth(updatedModel)
    set({ systemModel: { ...updatedModel, health } })
  },

  removeEdge: (id) => {
    const { systemModel } = get()
    const updatedEdges = systemModel.edges.filter((e) => e.id !== id)
    const updatedModel = { ...systemModel, edges: updatedEdges }
    const health = evaluateSystemHealth(updatedModel)
    set({ systemModel: { ...updatedModel, health }, selectedEdgeId: null })
  },

  setGenerationState: (state) => set({ generationState: state }),
  setGenerationReview: (review) => set({ generationReview: review }),

  toggleAssumption: (assumptionId) => {
    const { generationReview } = get()
    if (!generationReview) return
    const updated = generationReview.assumptions.map((a) =>
      a.id === assumptionId ? { ...a, confirmed: !a.confirmed } : a
    )
    set({ generationReview: { ...generationReview, assumptions: updated } })
  },

  acceptAllGenerated: () => {
    set({ generationState: 'idle', generationReview: null })
  },

  resetToDefault: () => {
    set({
      systemModel: DEFAULT_RETAIL_SYSTEM_MODEL,
      selectedNodeId: null,
      selectedEdgeId: null,
      activeView: 'architecture',
      simulationResult: null,
      activeSimulationCondition: null,
    })
  },
}))
