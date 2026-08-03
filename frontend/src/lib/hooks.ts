/**
 * Typed React Query hooks for every resource the frontend consumes.
 *
 * Convention:
 *   useProjects()          — list query
 *   useProject(id)         — single-item query
 *   useCreateProject()     — create mutation
 *   useUpdateProject()     — update/patch mutation
 *   useDeleteProject()     — delete mutation
 *
 * The same pattern repeats for Scene, Stage, and Analytics.
 * All hooks share the same queryClient instance (imported via the module,
 * not from a context hook) so cache invalidation works predictably.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type {
  Project,
  Scene,
  Stage,
  AnalyticsSummary,
  TemplateType,
  SceneConfig,
} from './types'

// ---------------------------------------------------------------------------
// Query key factory — one place to update if the API paths ever change
// ---------------------------------------------------------------------------

export const keys = {
  projects: () => ['projects'] as const,
  project: (id: string) => ['projects', id] as const,

  scenes: (projectId: string) => ['projects', projectId, 'scenes'] as const,
  scene: (id: string) => ['scenes', id] as const,

  stages: (sceneId: string) => ['scenes', sceneId, 'stages'] as const,

  analytics: (sceneId: string) => ['scenes', sceneId, 'analytics'] as const,

  publicScene: (slug: string) => ['public', 'scenes', slug] as const,
} as const

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export function useProjects() {
  return useQuery({
    queryKey: keys.projects(),
    queryFn: () => api.get<Project[]>('/projects'),
  })
}

export function useProject(id: string) {
  return useQuery({
    queryKey: keys.project(id),
    queryFn: () => api.get<Project>(`/projects/${id}`),
    enabled: Boolean(id),
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string; description?: string; visibility?: 'private' | 'public' }) =>
      api.post<Project>('/projects', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.projects() })
    },
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Project> & { id: string }) =>
      api.patch<Project>(`/projects/${id}`, body),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: keys.projects() })
      qc.setQueryData(keys.project(updated.id), updated)
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/projects/${id}`),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: keys.projects() })
      qc.removeQueries({ queryKey: keys.project(id) })
    },
  })
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

export function useScenes(projectId: string) {
  return useQuery({
    queryKey: keys.scenes(projectId),
    queryFn: () => api.get<Scene[]>(`/projects/${projectId}/scenes`),
    enabled: Boolean(projectId),
  })
}

export function useScene(id: string) {
  return useQuery({
    queryKey: keys.scene(id),
    queryFn: () => api.get<Scene>(`/scenes/${id}`),
    enabled: Boolean(id),
  })
}

export function usePublicScene(slug: string) {
  return useQuery({
    queryKey: keys.publicScene(slug),
    queryFn: () => api.get<Scene>(`/public/scenes/${slug}`),
    enabled: Boolean(slug),
    // Public viewer should always stay fresh
    staleTime: 0,
  })
}

export function useCreateScene() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      projectId,
      body,
    }: {
      projectId: string
      body: { template_type: TemplateType; config_json: SceneConfig }
    }) => api.post<Scene>(`/projects/${projectId}/scenes`, body),
    onSuccess: (_data, { projectId }) => {
      qc.invalidateQueries({ queryKey: keys.scenes(projectId) })
    },
  })
}

export function useUpdateScene() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Scene> & { id: string }) =>
      api.patch<Scene>(`/scenes/${id}`, body),
    onSuccess: (updated) => {
      qc.setQueryData(keys.scene(updated.id), updated)
      qc.invalidateQueries({ queryKey: keys.scenes(updated.project_id) })
    },
  })
}

export function usePublishScene() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<Scene>(`/scenes/${id}/publish`, {}),
    onSuccess: (updated) => {
      qc.setQueryData(keys.scene(updated.id), updated)
      qc.invalidateQueries({ queryKey: keys.scenes(updated.project_id) })
    },
  })
}

export function useDeleteScene() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, projectId }: { id: string; projectId: string }) =>
      api.delete<void>(`/scenes/${id}`),
    onSuccess: (_data, { id, projectId }) => {
      qc.invalidateQueries({ queryKey: keys.scenes(projectId) })
      qc.removeQueries({ queryKey: keys.scene(id) })
    },
  })
}

// ---------------------------------------------------------------------------
// Stages
// ---------------------------------------------------------------------------

export function useStages(sceneId: string) {
  return useQuery({
    queryKey: keys.stages(sceneId),
    queryFn: () => api.get<Stage[]>(`/scenes/${sceneId}/stages`),
    enabled: Boolean(sceneId),
  })
}

export function useCreateStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      sceneId,
      body,
    }: {
      sceneId: string
      body: Omit<Stage, 'id' | 'scene_id'>
    }) => api.post<Stage>(`/scenes/${sceneId}/stages`, body),
    onSuccess: (_data, { sceneId }) => {
      qc.invalidateQueries({ queryKey: keys.stages(sceneId) })
    },
  })
}

export function useUpdateStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, sceneId, ...body }: Partial<Stage> & { id: string; sceneId: string }) =>
      api.patch<Stage>(`/stages/${id}`, body),
    onSuccess: (_data, { sceneId }) => {
      qc.invalidateQueries({ queryKey: keys.stages(sceneId) })
    },
  })
}

export function useDeleteStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, sceneId }: { id: string; sceneId: string }) =>
      api.delete<void>(`/stages/${id}`),
    onSuccess: (_data, { sceneId }) => {
      qc.invalidateQueries({ queryKey: keys.stages(sceneId) })
    },
  })
}

export function useReorderStages() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      sceneId,
      order,
    }: {
      sceneId: string
      order: Array<{ id: string; order_index: number }>
    }) => api.post<void>(`/scenes/${sceneId}/stages/reorder`, { order }),
    onSuccess: (_data, { sceneId }) => {
      qc.invalidateQueries({ queryKey: keys.stages(sceneId) })
    },
  })
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export function useAnalytics(sceneId: string) {
  return useQuery({
    queryKey: keys.analytics(sceneId),
    queryFn: () => api.get<AnalyticsSummary>(`/scenes/${sceneId}/analytics`),
    enabled: Boolean(sceneId),
    staleTime: 30_000, // analytics refreshes every 30 s
  })
}

// Public event logging (fire-and-forget — errors are swallowed intentionally)
export function useLogAnalyticsEvent() {
  return useMutation({
    mutationFn: ({
      slug,
      event_type,
      stage_index,
      session_id,
    }: {
      slug: string
      event_type: 'view' | 'stage_reached' | 'scroll_complete'
      stage_index?: number
      session_id: string
    }) =>
      api.post<void>(`/public/scenes/${slug}/events`, {
        event_type,
        stage_index,
        session_id,
      }),
  })
}
