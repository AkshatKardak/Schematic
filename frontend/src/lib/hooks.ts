/**
 * hooks.ts — React Query hooks for every API resource.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  auth, projects, scenes, stages, assets, ai, versions, simulations, analytics, publicApi,
  ApiError,
} from './api'
import type {
  ProjectCreate, ProjectUpdate,
  SceneCreate, SceneUpdate,
  StageCreate, StageUpdate,
  AiGenerationCreate, AiGenerationApplyRequest,
  SimulationCreate, ViewerFeedbackCreate,
} from './types'

// ─── Auth ─────────────────────────────────────────────────────
export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: auth.me, retry: false })
}

// ─── Projects ─────────────────────────────────────────────────
export function useProjects(limit = 20, offset = 0) {
  return useQuery({
    queryKey: ['projects', limit, offset],
    queryFn: () => projects.list(limit, offset),
  })
}

export function useProject(id: string | number) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => projects.get(id),
    enabled: Boolean(id),
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 404 || error?.status === 404) return false
      return failureCount < 1
    },
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: ProjectCreate) => projects.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useUpdateProject(id: string | number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: ProjectUpdate) => projects.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      qc.invalidateQueries({ queryKey: ['project', id] })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string | number) => projects.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

// ─── Scenes ───────────────────────────────────────────────────
export function useScenesForProject(projectId: string | number) {
  return useQuery({
    queryKey: ['scenes', projectId],
    queryFn: () => scenes.listForProject(projectId),
    enabled: Boolean(projectId),
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 404 || error?.status === 404) return false
      return failureCount < 1
    },
  })
}

export function useScene(id: string) {
  return useQuery({
    queryKey: ['scene', id],
    queryFn: () => scenes.get(id),
    enabled: Boolean(id),
  })
}

export function useCreateScene(projectId: string | number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: SceneCreate) => scenes.create(projectId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scenes', projectId] }),
  })
}

export function useUpdateScene(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: SceneUpdate) => scenes.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scene', id] }),
  })
}

export function usePublishScene() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => scenes.publish(id),
    onSuccess: (_data, id) => qc.invalidateQueries({ queryKey: ['scene', id] }),
  })
}

export function useDeleteScene(projectId: string | number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => scenes.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scenes', projectId] }),
  })
}

export function useImportMarkdown(sceneId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (markdown: string) => scenes.importMarkdown(sceneId, markdown),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scene', sceneId] }),
  })
}

// ─── Stages ───────────────────────────────────────────────────
export function useStages(sceneId: string) {
  return useQuery({
    queryKey: ['stages', sceneId],
    queryFn: () => stages.list(sceneId),
    enabled: Boolean(sceneId),
  })
}

export function useCreateStage(sceneId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: StageCreate) => stages.create(sceneId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stages', sceneId] }),
  })
}

export function useUpdateStage(sceneId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: StageUpdate }) =>
      stages.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stages', sceneId] }),
  })
}

export function useDeleteStage(sceneId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => stages.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stages', sceneId] }),
  })
}

export function useReorderStages(sceneId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (orderedIds: string[]) => stages.reorder(sceneId, orderedIds),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stages', sceneId] }),
  })
}

// ─── AI Generation ────────────────────────────────────────────
export function useAiGeneration(generationId: string) {
  return useQuery({
    queryKey: ['ai-generation', generationId],
    queryFn: () => ai.getGeneration(generationId),
    enabled: Boolean(generationId),
    refetchInterval: (query) => (query.state.data?.status === 'running' || query.state.data?.status === 'pending' ? 1000 : false),
  })
}

export function useCreateAiGeneration() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: AiGenerationCreate) => ai.createGeneration(payload),
    onSuccess: (data) => qc.invalidateQueries({ queryKey: ['ai-generation', data.id] }),
  })
}

export function useApplyAiGeneration() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AiGenerationApplyRequest }) => ai.applyGeneration(id, payload),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['scenes'] })
      qc.invalidateQueries({ queryKey: ['scene', data.id] })
    },
  })
}

// ─── Versions & Time-Travel ──────────────────────────────────
export function useSceneVersions(sceneId: string) {
  return useQuery({
    queryKey: ['scene-versions', sceneId],
    queryFn: () => versions.list(sceneId),
    enabled: Boolean(sceneId),
  })
}

export function useVersionCompare(fromId: string, toId: string) {
  return useQuery({
    queryKey: ['version-compare', fromId, toId],
    queryFn: () => versions.compare(fromId, toId),
    enabled: Boolean(fromId && toId),
  })
}

export function useRestoreVersion(sceneId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (versionId: string) => versions.restore(versionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scene-versions', sceneId] })
      qc.invalidateQueries({ queryKey: ['scene', sceneId] })
    },
  })
}

// ─── Simulations ──────────────────────────────────────────────
export function useSimulation(sceneId: string) {
  return useQuery({
    queryKey: ['simulation', sceneId],
    queryFn: () => simulations.createOrUpdate(sceneId, { name: 'Default Flow' }),
    enabled: Boolean(sceneId),
  })
}

export function useRunSimulation(simulationId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => simulations.run(simulationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['simulation-events', simulationId] })
      qc.invalidateQueries({ queryKey: ['simulation-results', simulationId] })
    },
  })
}

export function useSimulationEvents(simulationId: string) {
  return useQuery({
    queryKey: ['simulation-events', simulationId],
    queryFn: () => simulations.getEvents(simulationId),
    enabled: Boolean(simulationId),
  })
}

export function useSimulationResults(simulationId: string) {
  return useQuery({
    queryKey: ['simulation-results', simulationId],
    queryFn: () => simulations.getResults(simulationId),
    enabled: Boolean(simulationId),
  })
}

// ─── Analytics & Presentation Intelligence ───────────────────
export function useProjectAnalyticsOverview(projectId: string | number) {
  return useQuery({
    queryKey: ['project-analytics-overview', projectId],
    queryFn: () => analytics.getProjectOverview(projectId),
    enabled: Boolean(projectId),
  })
}

export function useProjectAnalyticsFunnel(projectId: string | number) {
  return useQuery({
    queryKey: ['project-analytics-funnel', projectId],
    queryFn: () => analytics.getProjectFunnel(projectId),
    enabled: Boolean(projectId),
  })
}

export function useProjectAnalyticsInsights(projectId: string | number) {
  return useQuery({
    queryKey: ['project-analytics-insights', projectId],
    queryFn: () => analytics.getProjectInsights(projectId),
    enabled: Boolean(projectId),
  })
}

export function useProjectAnalyticsFeedback(projectId: string | number) {
  return useQuery({
    queryKey: ['project-analytics-feedback', projectId],
    queryFn: () => analytics.getProjectFeedback(projectId),
    enabled: Boolean(projectId),
  })
}

export function useSubmitPublicFeedback(slug: string) {
  return useMutation({
    mutationFn: (payload: ViewerFeedbackCreate) => publicApi.submitFeedback(slug, payload),
  })
}

// ─── Assets ───────────────────────────────────────────────────
export function useUploadAsset(projectId: string | number) {
  return useMutation({
    mutationFn: async ({
      file,
      assetType,
    }: {
      file: File
      assetType: 'icon' | 'image' | 'video'
    }) => {
      const { upload_url, s3_key, asset_id } = await assets.getUploadUrl(
        projectId,
        file.name,
        assetType,
      )
      await fetch(upload_url, { method: 'PUT', body: file })
      await assets.confirm(asset_id)
      return { s3_key, asset_id }
    },
  })
}

export function useSceneAnalytics(sceneId: string) {
  return useQuery({
    queryKey: ['analytics', sceneId],
    queryFn: () => analytics.get(sceneId),
    enabled: Boolean(sceneId),
    refetchInterval: 30_000,
  })
}

// ─── Public viewer ────────────────────────────────────────────
export function usePublicScene(slug: string) {
  return useQuery({
    queryKey: ['public-scene', slug],
    queryFn: () => publicApi.getScene(slug),
    enabled: Boolean(slug),
    staleTime: Infinity,
  })
}

export { ApiError }
