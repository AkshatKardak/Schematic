import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const rawBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')
export const API_BASE_URL = rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`

let tokenGetter: (() => Promise<string | null>) | null = null

export function setTokenGetter(getter: () => Promise<string | null>) {
  tokenGetter = getter
}

export async function getAuthToken(): Promise<string | null> {
  if (tokenGetter) {
    try {
      const clerkToken = await tokenGetter()
      if (clerkToken) return clerkToken
    } catch {
      // Ignore and fallback
    }
  }
  return useAuthStore.getState().accessToken
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

api.interceptors.request.use(async (config) => {
  const token = await getAuthToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (e) => {
    const url = e.config?.url || ''
    if (e.response?.status === 401 && (url.includes('/auth/me') || url.includes('/auth/refresh'))) {
      useAuthStore.getState().clearAuth()
      window.location.href = '/login'
    }
    return Promise.reject(e)
  }
)

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const auth = {
  me: async () => (await api.get('/auth/me')).data,
  login: async (credentials: any) => (await api.post('/auth/login', credentials)).data,
  register: async (payload: any) => (await api.post('/auth/register', payload)).data,
}

export const projects = {
  list: async (limit = 20, offset = 0) => (await api.get(`/projects/?limit=${limit}&offset=${offset}`)).data,
  get: async (id: string | number) => (await api.get(`/projects/${id}`)).data,
  create: async (payload: any) => (await api.post('/projects/', payload)).data,
  update: async (id: string | number, payload: any) => (await api.patch(`/projects/${id}`, payload)).data,
  delete: async (id: string | number) => (await api.delete(`/projects/${id}`)).data,
}

export const scenes = {
  listForProject: async (projectId: string | number) => (await api.get(`/projects/${projectId}/scenes`)).data,
  get: async (id: string) => (await api.get(`/scenes/${id}`)).data,
  create: async (projectId: string | number, payload: any) => (await api.post(`/projects/${projectId}/scenes`, payload)).data,
  update: async (id: string, payload: any) => (await api.patch(`/scenes/${id}`, payload)).data,
  publish: async (id: string) => (await api.post(`/scenes/${id}/publish`)).data,
  delete: async (id: string) => (await api.delete(`/scenes/${id}`)).data,
  importMarkdown: async (id: string, content: string) => (await api.post(`/scenes/${id}/import-markdown`, { content })).data,
  assemble: async (projectId: string | number, payload: any) =>
    (await api.post(`/projects/${projectId}/scenes/assemble`, payload)).data,
  suggestChips: async (prompt: string) =>
    (await api.post('/scenes/suggest-chips', { prompt })).data,
  getSpofs: async (id: string) => (await api.get(`/scenes/${id}/spofs`)).data,
}

export const stages = {
  list: async (sceneId: string) => (await api.get(`/scenes/${sceneId}/stages`)).data,
  create: async (sceneId: string, payload: any) => (await api.post(`/scenes/${sceneId}/stages`, payload)).data,
  update: async (id: string, payload: any) => (await api.patch(`/stages/${id}`, payload)).data,
  delete: async (id: string) => (await api.delete(`/stages/${id}`)).data,
  reorder: async (sceneId: string, orderedIds: string[]) => (await api.post(`/scenes/${sceneId}/stages/reorder`, { stage_ids: orderedIds })).data,
}

export const assets = {
  getUploadUrl: async (projectId: string | number, filename: string, type: string) =>
    (await api.post(`/projects/${projectId}/assets/upload-url`, { filename, type })).data,
  confirm: async (assetId: string) => (await api.post(`/assets/${assetId}/confirm`)).data,
  delete: async (assetId: string) => (await api.delete(`/assets/${assetId}`)).data,
}

export const ai = {
  createGeneration: async (payload: any) => (await api.post('/ai/generations', payload)).data,
  getGeneration: async (id: string) => (await api.get(`/ai/generations/${id}`)).data,
  cancelGeneration: async (id: string) => (await api.post(`/ai/generations/${id}/cancel`)).data,
  retryGeneration: async (id: string) => (await api.post(`/ai/generations/${id}/retry`)).data,
  previewGeneration: async (id: string) => (await api.get(`/ai/generations/${id}/preview`)).data,
  applyGeneration: async (id: string, payload: any) => (await api.post(`/ai/generations/${id}/apply`, payload)).data,
  analyzeTopology: async (stages: any[], connections?: any[]) =>
    (await api.post('/ai/analyze-topology', { stages, connections })).data,
  queryCopilot: async (query: string, stages: any[], connections?: any[]) =>
    (await api.post('/ai/query-copilot', { query, stages, connections })).data,
}

export const versions = {
  list: async (sceneId: string) => (await api.get(`/scenes/${sceneId}/versions`)).data,
  get: async (versionId: string) => (await api.get(`/versions/${versionId}`)).data,
  preview: async (versionId: string) => (await api.get(`/versions/${versionId}/preview`)).data,
  compare: async (fromId: string, toId: string) => (await api.get(`/versions/compare?from_id=${fromId}&to_id=${toId}`)).data,
  restore: async (versionId: string) => (await api.post(`/versions/${versionId}/restore`)).data,
  publish: async (versionId: string) => (await api.post(`/versions/${versionId}/publish`)).data,
  archive: async (versionId: string) => (await api.post(`/versions/${versionId}/archive`)).data,
}

export const simulations = {
  createOrUpdate: async (sceneId: string, payload: any) => (await api.post(`/scenes/${sceneId}/simulations`, payload)).data,
  get: async (id: string) => (await api.get(`/simulations/${id}`)).data,
  run: async (id: string) => (await api.post(`/simulations/${id}/run`)).data,
  cancel: async (id: string) => (await api.post(`/simulations/${id}/cancel`)).data,
  getEvents: async (id: string) => (await api.get(`/simulations/${id}/events`)).data,
  getResults: async (id: string) => (await api.get(`/simulations/${id}/results`)).data,
}

export const analytics = {
  get: async (sceneId: string) => (await api.get(`/scenes/${sceneId}/analytics`)).data,
  getProjectOverview: async (projectId: string | number) => (await api.get(`/projects/${projectId}/analytics/overview`)).data,
  getProjectFunnel: async (projectId: string | number) => (await api.get(`/projects/${projectId}/analytics/funnel`)).data,
  getProjectStages: async (projectId: string | number) => (await api.get(`/projects/${projectId}/analytics/stages`)).data,
  getProjectEngagement: async (projectId: string | number) => (await api.get(`/projects/${projectId}/analytics/engagement`)).data,
  getProjectFeedback: async (projectId: string | number) => (await api.get(`/projects/${projectId}/analytics/feedback`)).data,
  getProjectInsights: async (projectId: string | number) => (await api.get(`/projects/${projectId}/analytics/insights`)).data,
}

export const publicApi = {
  getScene: async (slug: string) => (await api.get(`/public/scenes/${slug}`)).data,
  logEvent: async (slug: string, event: any) => (await api.post(`/public/scenes/${slug}/events`, event)).data,
  submitFeedback: async (slug: string, feedback: any) => (await api.post(`/public/scenes/${slug}/feedback`, feedback)).data,
}

export default api