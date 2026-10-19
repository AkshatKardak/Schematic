/**
 * sceneConfigConverter.ts — Canonical Scene Config Converter & Schema Harmonizer
 * ─────────────────────────────────────────────────────────────────────────────
 * Harmonizes various generative shapes (GeneratedSceneConfig from Gemini/Groq,
 * SystemModel from NL compiler, and raw preview ASTs) into the strict config_json
 * schema expected by backend/app/services/scene_config.py:validate_scene_config
 * and the 3D SceneBuilder / LivePreview viewport.
 */

import { inferTopologyTemplate } from './builderAutomation'
import type { TemplateType } from './types'

export const VALID_SCENE_TEMPLATES: readonly TemplateType[] = [
  'linear_pipeline',
  'hub_spoke',
  'warehouse_grid',
  'branching',
  'event_driven_mesh',
  'cqrs_event_sourcing',
  'microservices_dag',
  'serverless_edge',
] as const

export interface ConvertedStage {
  id: string
  title: string
  description: string
  color: string
  presenter_notes?: string
  order: number
  focus_node_ids?: string[]
  nodes?: any[]
  connections?: any[]
}

export interface ConvertedNode {
  id: string
  label: string
  type: string
  position: [number, number, number]
  color?: string
  description?: string
}

export interface ConvertedEdge {
  from_node: string
  to_node: string
  label?: string
  animated?: boolean
}

export interface ConvertedSceneConfig {
  template: TemplateType
  title: string
  description: string
  stages: ConvertedStage[]
  nodes: ConvertedNode[]
  edges: ConvertedEdge[]
  connections: Array<{ from: string; to: string; label?: string }>
  theme: {
    primary: string
    background: string
  }
}

/**
 * Normalizes any template string into a valid SceneBuilder template identifier.
 */
export function normalizeTemplateType(template?: string, fallbackText = ''): TemplateType {
  if (template && (VALID_SCENE_TEMPLATES as readonly string[]).includes(template)) {
    return template as TemplateType
  }
  return inferTopologyTemplate(fallbackText)
}

/**
 * Converts a GeneratedSceneConfig (from /api/ai/generate-scene) or a SystemModel
 * into the canonical config_json shape validated by backend and rendered by frontend.
 */
export function convertGeneratedConfigToSceneConfig(
  input: any,
  options?: {
    defaultTemplate?: TemplateType
    theme?: { primary: string; background: string }
  }
): ConvertedSceneConfig {
  if (!input || typeof input !== 'object') {
    return {
      template: options?.defaultTemplate || 'linear_pipeline',
      title: 'System Architecture',
      description: 'Default architectural scene',
      stages: [
        {
          id: 'stage-1',
          title: 'System Ingress & Core Flow',
          description: 'Core architectural service flow',
          color: '#4CB8C4',
          order: 1,
          focus_node_ids: [],
        },
      ],
      nodes: [],
      edges: [],
      connections: [],
      theme: options?.theme || { primary: '#A67C3D', background: '#08121E' },
    }
  }

  // Handle nested SystemModel AST ({ model: { nodes, edges } } or direct SystemModel)
  const isSystemModel = Boolean(input.model && Array.isArray(input.model.nodes))
  const model = isSystemModel ? input.model : input

  const rawTitle = (input.title || model.title || model.metadata?.title || 'System Architecture').trim()
  const rawDescription = (input.description || model.description || model.metadata?.description || '').trim()

  const rawTemplate = input.template || model.template || model.metadata?.topology
  const template = normalizeTemplateType(rawTemplate, `${rawTitle} ${rawDescription}`)

  // 1. Convert Nodes
  const rawNodes = Array.isArray(input.nodes)
    ? input.nodes
    : Array.isArray(model.nodes)
    ? model.nodes
    : []

  const nodes: ConvertedNode[] = rawNodes.map((n: any, idx: number) => {
    const id = String(n.id || `node-${idx + 1}`)
    const label = String(n.label || n.name || `Node ${idx + 1}`)
    const type = String(n.type || 'service')

    let position: [number, number, number] = [0, 0, 0]
    if (Array.isArray(n.position) && n.position.length === 3) {
      position = [Number(n.position[0]), Number(n.position[1]), Number(n.position[2])]
    } else {
      const total = Math.max(1, rawNodes.length)
      const x = -10 + (20 * idx) / Math.max(1, total - 1)
      const y = idx % 2 === 0 ? 1 : -1
      const z = -idx * 4
      position = [x, y, z]
    }

    const color =
      n.color ||
      (type === 'database' || type === 'storage'
        ? '#6E8B5C'
        : type === 'gateway' || type === 'client'
        ? '#4CB8C4'
        : type === 'queue' || type === 'event'
        ? '#E5A93C'
        : '#A67C3D')

    return {
      id,
      label,
      type,
      position,
      color,
      description: n.description || '',
    }
  })

  // 2. Convert Edges & Connections
  const rawEdges = Array.isArray(input.edges)
    ? input.edges
    : Array.isArray(model.edges)
    ? model.edges
    : []

  const edges: ConvertedEdge[] = []
  const connections: Array<{ from: string; to: string; label?: string }> = []

  rawEdges.forEach((e: any) => {
    const from_node = String(e.from_node || e.from || e.source || '')
    const to_node = String(e.to_node || e.to || e.target || '')
    if (!from_node || !to_node) return

    const label = e.label || e.protocol || ''
    const animated = e.animated !== false

    edges.push({ from_node, to_node, label, animated })
    connections.push({ from: from_node, to: to_node, label })
  })

  // 3. Convert Stages
  const rawStages = Array.isArray(input.stages)
    ? input.stages
    : Array.isArray(model.stages)
    ? model.stages
    : []

  let stages: ConvertedStage[] = []

  if (rawStages.length > 0) {
    stages = rawStages.map((s: any, idx: number) => {
      const id = String(s.id || `stage-${idx + 1}`)
      const title = String(s.title || `Stage ${idx + 1}`).trim() || `Stage ${idx + 1}`
      const description = String(s.description || '')
      const color = s.color || (idx === 0 ? '#4CB8C4' : idx % 2 === 1 ? '#C99A52' : '#6E8B5C')
      const order = typeof s.order === 'number' ? s.order : idx + 1
      const focus_node_ids = Array.isArray(s.focus_node_ids) ? s.focus_node_ids.map(String) : []

      return {
        id,
        title,
        description,
        color,
        presenter_notes: s.presenter_notes || '',
        order,
        focus_node_ids,
        nodes: Array.isArray(s.nodes) ? s.nodes : undefined,
        connections: Array.isArray(s.connections) ? s.connections : undefined,
      }
    })
  } else if (nodes.length > 0) {
    // If stages were not defined, synthesize each stage around individual nodes or groups
    stages = nodes.map((n, idx) => ({
      id: `stage-${n.id}`,
      title: n.label,
      description: n.description || `${n.label} runtime processing stage.`,
      color: n.color || '#4CB8C4',
      presenter_notes: `Stage ${idx + 1} focus: inspecting ${n.label} performance and telemetry.`,
      order: idx + 1,
      focus_node_ids: [n.id],
    }))
  } else {
    stages = [
      {
        id: 'stage-1',
        title: rawTitle || 'System Architecture Flow',
        description: rawDescription || 'Core application pipeline and infrastructure components.',
        color: '#4CB8C4',
        presenter_notes: 'Initial production architecture pipeline walkthrough.',
        order: 1,
        focus_node_ids: [],
      },
    ]
  }

  // Ensure every stage has a strictly non-empty string title for validate_scene_config
  stages = stages.map((stg, i) => ({
    ...stg,
    title: stg.title.trim() || `Stage ${i + 1}`,
  }))

  return {
    template,
    title: rawTitle,
    description: rawDescription,
    stages,
    nodes,
    edges,
    connections,
    theme: options?.theme || { primary: '#A67C3D', background: '#08121E' },
  }
}

/**
 * Appends new stages to an existing scene config while preserving existing
 * stages, nodes, and connections without duplicate identifiers.
 */
export function appendStagesToConfig(
  existingConfig: any,
  incomingConfig: ConvertedSceneConfig
): ConvertedSceneConfig {
  const base = convertGeneratedConfigToSceneConfig(existingConfig)
  const existingStages = base.stages || []
  const existingStageCount = existingStages.length

  const appendedStages = incomingConfig.stages.map((s, idx) => ({
    ...s,
    order: existingStageCount + idx + 1,
  }))

  const existingNodeIds = new Set(base.nodes.map((n) => n.id))
  const mergedNodes = [
    ...base.nodes,
    ...incomingConfig.nodes.filter((n) => !existingNodeIds.has(n.id)),
  ]

  const existingEdgeKeys = new Set(base.edges.map((e) => `${e.from_node}->${e.to_node}`))
  const mergedEdges = [
    ...base.edges,
    ...incomingConfig.edges.filter((e) => !existingEdgeKeys.has(`${e.from_node}->${e.to_node}`)),
  ]

  const existingConnKeys = new Set(base.connections.map((c) => `${c.from}->${c.to}`))
  const mergedConnections = [
    ...base.connections,
    ...incomingConfig.connections.filter((c) => !existingConnKeys.has(`${c.from}->${c.to}`)),
  ]

  return {
    ...base,
    stages: [...existingStages, ...appendedStages],
    nodes: mergedNodes,
    edges: mergedEdges,
    connections: mergedConnections,
  }
}

/**
 * Fully replaces existing scene configuration with the new converted architecture design.
 */
export function replaceSceneConfig(incomingConfig: ConvertedSceneConfig): ConvertedSceneConfig {
  return {
    ...incomingConfig,
    stages: incomingConfig.stages.map((s, idx) => ({
      ...s,
      order: idx + 1,
    })),
  }
}
