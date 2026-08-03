// ─────────────────────────────────────────────────────────────
// Shared TypeScript types — mirrors the backend Pydantic schemas
// ─────────────────────────────────────────────────────────────

export type TemplateType =
  | 'linear_pipeline'
  | 'hub_spoke'
  | 'warehouse_grid'
  | 'branching'

export type Visibility = 'private' | 'link_shared'

export type AssetType = 'icon' | 'image' | 'video'

export type EventType = 'view' | 'stage_reached' | 'scroll_complete'

// ── Auth ─────────────────────────────────────────────────────
export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: 'bearer'
}

export interface Me {
  id: string
  email: string
  name: string
  created_at: string
}

// ── Project ──────────────────────────────────────────────────
export interface Project {
  id: string
  owner_id: string
  name: string
  description: string
  visibility: Visibility
  created_at: string
  updated_at: string
}

export interface ProjectCreate {
  name: string
  description?: string
  visibility?: Visibility
}

export interface ProjectUpdate extends Partial<ProjectCreate> {}

// ── Scene ────────────────────────────────────────────────────
export interface SceneTheme {
  primary: string      // hex
  background: string   // hex
}

export interface StageConfig {
  title: string
  icon?: string
  description?: string
}

export interface SceneConfig {
  template: TemplateType
  stages: StageConfig[]
  theme: SceneTheme
}

export interface Scene {
  id: string
  project_id: string
  template_type: TemplateType
  config_json: SceneConfig
  published: boolean
  share_slug: string | null
  created_at: string
  updated_at: string
}

export interface SceneCreate {
  template_type: TemplateType
  config_json: SceneConfig
}

export interface SceneUpdate extends Partial<SceneCreate> {}

// ── Stage ────────────────────────────────────────────────────
export interface Stage {
  id: string
  scene_id: string
  order_index: number
  title: string
  description: string
  icon_asset_id: string | null
  media_asset_id: string | null
  color: string
}

export interface StageCreate {
  order_index: number
  title: string
  description?: string
  icon_asset_id?: string | null
  media_asset_id?: string | null
  color?: string
}

export interface StageUpdate extends Partial<StageCreate> {}

// ── Asset ────────────────────────────────────────────────────
export interface Asset {
  id: string
  project_id: string
  type: AssetType
  s3_key: string
  uploaded_at: string
}

export interface PresignedUpload {
  upload_url: string
  s3_key: string
  asset_id: string
}

// ── Analytics ────────────────────────────────────────────────
export interface StageDropoff {
  stage_index: number
  reach_count: number
}

export interface SceneAnalytics {
  total_views: number
  scroll_completion_rate: number
  completions: number
  stage_dropoff: StageDropoff[]
}

// ── Public viewer ────────────────────────────────────────────
export interface PublicScene {
  share_slug: string
  template_type: TemplateType
  config_json: SceneConfig
  stages: Stage[]
}

// ── Pagination wrapper ───────────────────────────────────────
export interface Paginated<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}
