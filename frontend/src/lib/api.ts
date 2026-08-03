/**
 * api.ts — typed fetch wrapper around the FastAPI backend.
 *
 * All requests go through `apiFetch`, which:
 *   1. Attaches the JWT access token from authStore
 *   2. On 401, attempts a token refresh then retries once
 *   3. Throws an ApiError with { status, message } on failure
 */

import { useAuthStore } from '../stores/authStore'
import type {
  TokenPair, Me,
  Project, ProjectCreate, ProjectUpdate, Paginated,
  Scene, SceneCreate, SceneUpdate,
  Stage, StageCreate, StageUpdate,
  PresignedUpload,
  SceneAnalytics,
  PublicScene,
} from './types'

export const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const { accessToken, refreshToken, setTokens, clearAuth } = useAuthStore.getState()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> ?? {}),
  }
  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (res.status === 401 && retry && refreshToken) {
    // Attempt silent token refresh
    const refreshRes = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
    if (refreshRes.ok) {
      const pair: TokenPair = await refreshRes.json()
      setTokens(pair.access_token, pair.refresh_token)
      return apiFetch<T>(path, init, false)
    } else {
      clearAuth()
      throw new ApiError(401, 'Session expired. Please log in again.')
    }
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const body = await res.json()
      message = body?.detail ?? body?.message ?? message
    } catch {/* ignore */}
    throw new ApiError(res.status, message)
  }

  if (res.status === 204) return undefined as unknown as T
  return res.json() as Promise<T>
}

// ─── Auth ─────────────────────────────────────────────────────
export const auth = {
  register: (email: string, password: string, name: string) =>
    apiFetch<TokenPair>('/api/v1/auth/register', {
      method: 'POST', body: JSON.stringify({ email, password, name }),
    }),
  login: (email: string, password: string) =>
    apiFetch<TokenPair>('/api/v1/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<Me>('/api/v1/auth/me'),
}

// ─── Projects ─────────────────────────────────────────────────
export const projects = {
  list: (limit = 20, offset = 0) =>
    apiFetch<Paginated<Project>>(`/api/v1/projects?limit=${limit}&offset=${offset}`),
  get: (id: string) => apiFetch<Project>(`/api/v1/projects/${id}`),
  create: (payload: ProjectCreate) =>
    apiFetch<Project>('/api/v1/projects', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: string, payload: ProjectUpdate) =>
    apiFetch<Project>(`/api/v1/projects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  delete: (id: string) =>
    apiFetch<void>(`/api/v1/projects/${id}`, { method: 'DELETE' }),
}

// ─── Scenes ───────────────────────────────────────────────────
export const scenes = {
  listForProject: (projectId: string) =>
    apiFetch<Scene[]>(`/api/v1/projects/${projectId}/scenes`),
  get: (id: string) => apiFetch<Scene>(`/api/v1/scenes/${id}`),
  create: (projectId: string, payload: SceneCreate) =>
    apiFetch<Scene>(`/api/v1/projects/${projectId}/scenes`, {
      method: 'POST', body: JSON.stringify(payload),
    }),
  update: (id: string, payload: SceneUpdate) =>
    apiFetch<Scene>(`/api/v1/scenes/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  publish: (id: string) =>
    apiFetch<{ share_slug: string }>(`/api/v1/scenes/${id}/publish`, { method: 'POST' }),
  delete: (id: string) =>
    apiFetch<void>(`/api/v1/scenes/${id}`, { method: 'DELETE' }),
  importMarkdown: (id: string, markdown: string) =>
    apiFetch<Scene>(`/api/v1/scenes/${id}/import-markdown`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: markdown,
    }),
}

// ─── Stages ───────────────────────────────────────────────────
export const stages = {
  list: (sceneId: string) => apiFetch<Stage[]>(`/api/v1/scenes/${sceneId}/stages`),
  create: (sceneId: string, payload: StageCreate) =>
    apiFetch<Stage>(`/api/v1/scenes/${sceneId}/stages`, {
      method: 'POST', body: JSON.stringify(payload),
    }),
  update: (id: string, payload: StageUpdate) =>
    apiFetch<Stage>(`/api/v1/stages/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  delete: (id: string) =>
    apiFetch<void>(`/api/v1/stages/${id}`, { method: 'DELETE' }),
  reorder: (sceneId: string, orderedIds: string[]) =>
    apiFetch<Stage[]>(`/api/v1/scenes/${sceneId}/stages/reorder`, {
      method: 'POST', body: JSON.stringify({ ordered_ids: orderedIds }),
    }),
}

// ─── Assets ───────────────────────────────────────────────────
export const assets = {
  getUploadUrl: (projectId: string, type: string, contentType: string) =>
    apiFetch<PresignedUpload>(`/api/v1/projects/${projectId}/assets/upload-url`, {
      method: 'POST', body: JSON.stringify({ type, content_type: contentType }),
    }),
  confirm: (id: string) =>
    apiFetch<void>(`/api/v1/assets/${id}/confirm`, { method: 'POST' }),
  delete: (id: string) =>
    apiFetch<void>(`/api/v1/assets/${id}`, { method: 'DELETE' }),
}

// ─── Analytics ────────────────────────────────────────────────
export const analytics = {
  get: (sceneId: string) =>
    apiFetch<SceneAnalytics>(`/api/v1/scenes/${sceneId}/analytics`),
}

// ─── Public (no auth) ─────────────────────────────────────────
export const publicApi = {
  getScene: (slug: string) =>
    apiFetch<PublicScene>(`/api/v1/public/scenes/${slug}`),
  logEvent: (
    slug: string,
    payload: { session_id: string; event_type: string; stage_index?: number },
  ) =>
    apiFetch<void>(`/api/v1/public/scenes/${slug}/events`, {
      method: 'POST', body: JSON.stringify(payload),
    }),
}
