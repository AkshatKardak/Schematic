import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401) {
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
  list: async (limit = 20, offset = 0) => (await api.get(`/projects?limit=${limit}&offset=${offset}`)).data,
  get: async (id: string) => (await api.get(`/projects/${id}`)).data,
  create: async (payload: any) => (await api.post('/projects', payload)).data,
  update: async (id: string, payload: any) => (await api.patch(`/projects/${id}`, payload)).data,
  delete: async (id: string) => (await api.delete(`/projects/${id}`)).data,
}

export const scenes = {
  listForProject: async (projectId: string) => (await api.get(`/projects/${projectId}/scenes`)).data,
  get: async (id: string) => (await api.get(`/scenes/${id}`)).data,
  create: async (projectId: string, payload: any) => (await api.post(`/projects/${projectId}/scenes`, payload)).data,
  update: async (id: string, payload: any) => (await api.patch(`/scenes/${id}`, payload)).data,
  publish: async (id: string) => (await api.post(`/scenes/${id}/publish`)).data,
  delete: async (id: string) => (await api.delete(`/scenes/${id}`)).data,
  importMarkdown: async (id: string, markdown: string) => (await api.post(`/scenes/${id}/import-markdown`, { markdown })).data,
}

export const stages = {
  list: async (sceneId: string) => (await api.get(`/scenes/${sceneId}/stages`)).data,
  create: async (sceneId: string, payload: any) => (await api.post(`/scenes/${sceneId}/stages`, payload)).data,
  update: async (id: string, payload: any) => (await api.patch(`/stages/${id}`, payload)).data,
  delete: async (id: string) => (await api.delete(`/stages/${id}`)).data,
  reorder: async (sceneId: string, orderedIds: string[]) => (await api.post(`/scenes/${sceneId}/stages/reorder`, { stageIds: orderedIds })).data,
}

export const assets = {
  getUploadUrl: async (projectId: string, assetType: string, mimeType: string) =>
    (await api.post(`/projects/${projectId}/assets/upload-url`, { asset_type: assetType, mime_type: mimeType })).data,
  confirm: async (assetId: string) => (await api.post(`/assets/${assetId}/confirm`)).data,
}

export const analytics = {
  get: async (sceneId: string) => (await api.get(`/scenes/${sceneId}/analytics`)).data,
}

export const publicApi = {
  getScene: async (slug: string) => (await api.get(`/public/scenes/${slug}`)).data,
  logEvent: async (slug: string, event: any) => (await api.post(`/public/scenes/${slug}/events`, event)).data,
}

export default api