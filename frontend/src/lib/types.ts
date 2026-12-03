/**
 * Application domain type definitions.
 * ─────────────────────────────────────────────────────────────────────────────
 * CANONICAL SCHEMA ARCHITECTURE & DOMAIN OWNERSHIP:
 *
 * 1. BACKEND OWNED (Persistence & Wire Contracts):
 *    - Source of Truth: FastAPI Pydantic v2 schemas in `backend/app/schemas/`
 *      (user.py, auth.py, project.py, scene.py, stage.py, asset.py,
 *       ai_generation.py, simulation.py, analytics.py).
 *    - Wire models in this file mirror the backend Pydantic definitions.
 *
 * 2. FRONTEND OWNED (Semantic System Graph, AST & 3D Projections):
 *    - Source of Truth: `frontend/src/lib/systemModel.ts` (SystemModel,
 *      SystemNode, SystemEdge, Requirement, SystemRisk, HealthReport).
 *    - Stored and persisted canonically within `Scene.config_json` (SceneConfig.system_model),
 *      providing a lossless bridge between rich semantic graph modeling and backend storage.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * PK / FK Type conventions:
 * - User.id: number | string
 * - Project.id: number | string
 * - Scene.id: string (UUID)
 * - Stage.id: string (UUID)
 * - Asset.id: string (UUID)
 * - SceneVersion.id: string (UUID)
 * - AiGenerationJob.id: string (UUID)
 * - SimulationDefinition.id: string (UUID)
 * - SimulationRun.id: string (UUID)
 * - SimulationEvent.id: string (UUID)
 * - ViewerFeedback.id: string (UUID)
 */

export type TemplateType =
  | 'linear_pipeline'
  | 'hub_spoke'
  | 'warehouse_grid'
  | 'branching'
  | 'event_driven_mesh'
  | 'cqrs_event_sourcing'
  | 'microservices_dag'
  | 'serverless_edge'
  | 'branching_decision'
  | 'microservices_mesh'
  | 'event_driven'
  | 'custom'

export type SceneStatus = 'draft' | 'published' | 'archived'

export interface HealthScore {
  score: number
  level: 'good' | 'warning' | 'critical'
  findings?: Array<{ category: string; type: string; message: string }>
  checks?: Array<{ id: string; name: string; passed: boolean; message?: string }>
}

export interface PublishChecklist {
  is_ready?: boolean
  ready?: boolean
  checks: Array<{ key?: string; id?: string; label?: string; name?: string; passed: boolean; required?: boolean; message?: string }>
}

// ── Auth & Users ──────────────────────────────────────────────
export interface User {
  id: number
  email: string
  name: string
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

// ── Projects ──────────────────────────────────────────────────
export interface Project {
  id: number | string
  owner_id: number | string
  name: string
  description: string | null
  visibility?: 'private' | 'public' | 'link_shared'
  share_slug?: string | null
  created_at?: string
  updated_at?: string
}

export type ProjectCreate = Pick<Project, 'name'> & Partial<Pick<Project, 'description'>>
export type ProjectUpdate = Partial<ProjectCreate> & { visibility?: string }

// ── Scenes ────────────────────────────────────────────────────
export interface NodeConfig {
  id: string
  label: string
  type?: string
  position?: [number, number, number]
}

export interface ConnectionConfig {
  from: string
  to: string
  label?: string
  type?: string
}

export interface StageConfig {
  title: string
  description?: string
  nodes?: NodeConfig[]
  connections?: ConnectionConfig[]
}

export interface SceneConfig {
  template: TemplateType
  stages: StageConfig[]
  version?: number
  globals?: Record<string, unknown>
  theme?: Record<string, unknown>
  system_model?: unknown
}

export interface GraphNode {
  id: string
  scene_id: string
  label: string
  node_type: string
  position_hint?: Record<string, unknown> | null
  redundancy: number
  is_public: boolean
  has_auth: boolean
  meta?: Record<string, unknown>
}

export interface GraphEdge {
  id: string
  scene_id: string
  from_node_id: string
  to_node_id: string
  protocol: string
  latency_ms: number
  label?: string | null
}

export interface Scene {
  id: string
  project_id: number | string
  version_number?: number
  title?: string | null
  status: 'draft' | 'published' | 'archived'
  template_type: TemplateType
  config_json: SceneConfig
  share_slug: string | null
  og_image_url?: string | null
  created_at: string
  updated_at: string
  stages?: Stage[]
  nodes?: GraphNode[]
  edges?: GraphEdge[]
}

export interface SceneCreate {
  template_type?: TemplateType
  config_json?: SceneConfig | Record<string, unknown>
  title?: string | null
}

export type SceneUpdate = Partial<SceneCreate> & {
  status?: 'draft' | 'published' | 'archived'
}

// ── Stages ────────────────────────────────────────────────────
export interface Stage {
  id: string
  scene_id: string
  order_index: number
  title: string
  description: string | null
  color?: string
  icon_asset_id?: string | null
  media_asset_id?: string | null
  narration_asset_id?: string | null
  presenter_notes?: string | null
  camera_position?: [number, number, number] | null
  focus_node_ids?: string[]
  camera_keyframe?: Record<string, unknown> | null
  focus_edge_ids?: string[]
  node_count?: number
  config_json?: Record<string, unknown>
  created_at?: string
  updated_at?: string
}

export interface StageCreate {
  title: string
  description?: string
  color?: string
  icon_asset_id?: string | null
  media_asset_id?: string | null
  narration_asset_id?: string | null
  presenter_notes?: string | null
  order_index?: number
  camera_position?: [number, number, number]
  config_json?: Record<string, unknown>
}

export type StageUpdate = Partial<StageCreate>

// ── Assets ────────────────────────────────────────────────────
export type AssetType = 'icon' | 'image' | 'video'

export interface Asset {
  id: string
  project_id: number
  asset_type: AssetType
  s3_key: string
  confirmed: boolean
  created_at: string
}

export interface UploadUrlResponse {
  upload_url: string
  s3_key: string
  asset_id: string
}

// ── AI Generation ────────────────────────────────────────────
export type AiInputType =
  | 'natural_language'
  | 'markdown'
  | 'swagger'
  | 'mermaid'
  | 'docker_compose'
  | 'sql_ddl'
  | 'github_repo'
  | 'project_content'

export interface StageNode {
  id: string
  label: string
  type: 'client' | 'gateway' | 'service' | 'database' | 'queue' | 'cache' | 'external'
  description?: string
}

export interface StageConnection {
  from_node: string
  to_node: string
  protocol?: string
  label?: string
}

export interface AiSourceReference {
  id?: string
  generation_job_id?: string
  scene_id?: string
  stage_id?: string
  source_type: string
  uri: string
  commit_sha?: string
  line_start?: number
  line_end?: number
  snippet?: string
  confidence?: number
  created_at?: string
}

export interface AiStageIntermediate {
  title: string
  type: string
  description: string
  nodes: StageNode[]
  connections: StageConnection[]
  source_references?: AiSourceReference[]
}

export interface AiSceneIntermediate {
  title: string
  stages: AiStageIntermediate[]
}

export interface AiIntermediateRepresentation {
  title: string
  description: string
  scenes: AiSceneIntermediate[]
  assumptions: string[]
  warnings: string[]
  confidence_score: number
  used_fallback?: boolean
  fallback_reason?: string | null
  provider_used?: string
}

export interface AiGenerationOptions {
  visual_style?: string
  detail_level?: string
  target_audience?: string
  flow_type?: string
  domain?: string
}

export interface AiGenerationCreate {
  project_id: string | number
  scene_id?: string | null
  input_format: string
  input_content: string
  options?: AiGenerationOptions
}

export interface AiGenerationJob {
  id: string
  project_id: string | number
  user_id: string | number
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  input_type: AiInputType | string
  input_payload: Record<string, unknown>
  options_json: Record<string, unknown>
  result_json: AiIntermediateRepresentation | null
  confidence_score: number
  assumptions_json: string[]
  warnings_json: string[]
  error_message?: string
  used_fallback?: boolean
  fallback_reason?: string | null
  provider_used?: string | null
  source_references?: AiSourceReference[]
  generated_schema?: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface AiGenerationApplyRequest {
  mode?: 'create_new_scene' | 'replace_scene' | 'append_stages'
  target_scene_id?: string | null
  scene_id?: string | null
  selected_scene_indices?: number[]
}

// ── Time-Travel & Versioning ──────────────────────────────────
export interface SceneVersion {
  id: string
  scene_id: string
  version_number: number
  title?: string | null
  change_summary?: string | null
  is_published: boolean
  created_by_user_id: number
  config_snapshot: Record<string, unknown>
  created_at: string
}

export interface VersionDiffSummary {
  stages_added: number
  stages_removed: number
  stages_modified: number
  node_count_delta: number
  connection_count_delta: number
}

export interface VersionCompareResponse {
  from_version_number: number
  to_version_number: number
  diff_summary: VersionDiffSummary
  stage_changes: Array<{
    stage_id?: string
    title: string
    change_type: 'added' | 'removed' | 'modified' | 'unchanged'
    details?: string
  }>
}

export type VersionDiff = VersionCompareResponse

// ── Simulation ───────────────────────────────────────────────
export interface SimulationStepConfig {
  stage_id?: string | null
  step_index: number
  action: string
  method?: string
  path?: string
  headers?: Record<string, string>
  input_payload?: Record<string, unknown>
  mock_response?: Record<string, unknown>
  illustrative_response?: Record<string, unknown>
  expected_status?: number
  duration_ms: number
  success_rate?: number
  retry_count?: number
  error_message?: string
}

export interface SimulationCreate {
  name: string
  description?: string
  flow_type: string
  steps_config?: SimulationStepConfig[]
}

export interface SimulationDefinition {
  id: string
  scene_id: string
  name: string
  description?: string
  flow_type: string
  steps_config: SimulationStepConfig[]
  created_at: string
  updated_at: string
}

export interface SimulationEvent {
  id: string
  run_id: string
  stage_id?: string | null
  step_index: number
  action: string
  status: 'success' | 'failed' | 'retried'
  duration_ms: number
  request_payload: Record<string, unknown>
  response_payload: Record<string, unknown>
  error_message?: string
  timestamp: string
}

export interface SimulationRun {
  id: string
  simulation_definition_id: string
  scene_id: string
  user_id: string | number
  mode?: 'declared' | 'replay' | string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  started_at: string
  completed_at?: string
  total_duration_ms: number
  success: boolean
  summary: Record<string, unknown>
  events?: SimulationEvent[]
}

// ── Analytics & Feedback ─────────────────────────────────────
export interface StageDropoff {
  stage_index: number
  reach_count: number
  reached?: number
}

export interface SceneAnalytics {
  total_views: number
  unique_viewers?: number
  completion_rate?: number
  avg_session_duration_sec?: number
  scroll_completion_rate: number
  completions?: number
  stage_dropoff: StageDropoff[]
  view_count?: number
  per_stage_dropoff?: StageDropoff[]
}

export type AnalyticsSummary = SceneAnalytics

export interface ViewerFeedback {
  id: string
  scene_id: string
  stage_id?: string | null
  session_id: string
  rating: string | number
  category?: 'useful' | 'confusing' | 'too_slow' | 'missing_info' | 'too_technical'
  comment?: string
  created_at: string
}

export interface ViewerFeedbackCreate {
  stage_id?: string | null
  session_id?: string
  rating: string | number
  category?: 'useful' | 'confusing' | 'too_slow' | 'missing_info' | 'too_technical'
  comment?: string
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
