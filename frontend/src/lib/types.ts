export type TemplateType = 'linear_pipeline' | 'hub_spoke' | 'warehouse_grid' | 'branching'
export type SceneStatus = 'draft' | 'published' | 'archived'
export type AssetType = 'icon' | 'image' | 'video'
export type EventType = 'view' | 'stage_reached' | 'scroll_complete'

export interface Project {
  id: string
  name: string
  description: string
  visibility: 'private' | 'public'
  created_at: string
  updated_at: string
}

export interface Stage {
  id: string
  scene_id: string
  order_index: number
  title: string
  description: string
  color: string
  icon_asset_id: string | null
  media_asset_id: string | null
}

export interface SceneConfig {
  template: TemplateType
  stages: Array<{ title: string; icon: string; description: string }>
  theme: { primary: string; background: string }
}

export interface Scene {
  id: string
  project_id: string
  template_type: TemplateType
  config_json: SceneConfig
  status: SceneStatus
  share_slug: string | null
  stages: Stage[]
}

export interface AnalyticsSummary {
  view_count: number
  scroll_complete_rate: number
  per_stage_dropoff: Array<{ stage_index: number; reached: number }>
}
