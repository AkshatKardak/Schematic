/**
 * studioTypes.ts — Unified types for Schematic CAD Studio
 * ─────────────────────────────────────────────────────────
 */

import type { TemplateType, HealthScore } from '../../lib/types'
import type { InferredConnection } from '../../lib/builderAutomation'

export interface StudioStage {
  id?: string
  node_id?: string
  title: string
  description: string
  color: string
  presenter_notes?: string
  narration_asset_id?: string | null
  architectural_type?: 'Gateway' | 'Security' | 'Service' | 'Database' | 'Queue' | 'Cache'
  focus_node_ids?: string[]
  focus_edge_ids?: string[]
}

export type LeftRailTab = 'generate' | 'stages' | 'assets'

export interface ViewportSettings {
  showGrid: boolean
  zoomLevel: number
}
