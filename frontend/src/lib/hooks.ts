/**
 * hooks.ts — React Query hooks for every API resource.
 *
 * Naming convention:
 *   useProjects()        → list
 *   useProject(id)       → single
 *   useCreateProject()   → mutation
 *   useUpdateProject()   → mutation
 *   useDeleteProject()   → mutation
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  auth, projects, scenes, stages, assets, analytics, publicApi,
  ApiError,
} from './api'
import type {
  ProjectCreate, ProjectUpdate,
  SceneCreate, SceneUpdate,
  StageCreate, StageUpdate,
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

export function useProject(id: string) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => projects.get(id),
    enabled: Boolean(id),
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: ProjectCreate) => projects.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useUpdateProject(id: string) {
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
    mutationFn: (id: string) => projects.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

// ─── Scenes ───────────────────────────────────────────────────
export function useScenesForProject(projectId: string) {
  return useQuery({
    queryKey: ['scenes', projectId],
    queryFn: () => scenes.listForProject(projectId),
    enabled: Boolean(projectId),
  })
}

export function useScene(id: string) {
  return useQuery({
    queryKey: ['scene', id],
    queryFn: () => scenes.get(id),
    enabled: Boolean(id),
  })
}

export function useCreateScene(projectId: string) {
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

export function useDeleteScene(projectId: string) {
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

// ─── Assets ───────────────────────────────────────────────────
export function useUploadAsset(projectId: string) {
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
        assetType,
        file.type,
      )
      await fetch(upload_url, { method: 'PUT', body: file })
      await assets.confirm(asset_id)
      return { s3_key, asset_id }
    },
  })
}

// ─── Analytics ────────────────────────────────────────────────
export function useSceneAnalytics(sceneId: string) {
  return useQuery({
    queryKey: ['analytics', sceneId],
    queryFn: () => analytics.get(sceneId),
    enabled: Boolean(sceneId),
    refetchInterval: 30_000, // poll every 30 s for live-ish dashboard
  })
}

// ─── Public viewer ────────────────────────────────────────────
export function usePublicScene(slug: string) {
  return useQuery({
    queryKey: ['public-scene', slug],
    queryFn: () => publicApi.getScene(slug),
    enabled: Boolean(slug),
    staleTime: Infinity, // published scenes are immutable until re-published
  })
}

// Re-export ApiError so callers don't need a second import
export { ApiError }
