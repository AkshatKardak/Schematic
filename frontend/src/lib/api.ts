import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401) {
      useAuthStore.getState().clearAuth();
      window.location.href = '/login';
    }
    return Promise.reject(e);
  }
);

export async function getProjects() { return (await api.get('/projects')).data; }
export async function createProject(data: { name: string; description?: string; visibility?: string }) { return (await api.post('/projects', data)).data; }
export async function getScene(id: string) { return (await api.get(`/scenes/${id}`)).data; }
export async function updateScene(id: string, data: Record<string, unknown>) { return (await api.patch(`/scenes/${id}`, data)).data; }
export async function publishScene(id: string) { return (await api.post(`/scenes/${id}/publish`)).data; }
export async function getStages(sceneId: string) { return (await api.get(`/scenes/${sceneId}/stages`)).data; }
export async function createStage(sceneId: string, data: Record<string, unknown>) { return (await api.post(`/scenes/${sceneId}/stages`, data)).data; }
export async function updateStage(id: string, data: Record<string, unknown>) { return (await api.patch(`/stages/${id}`, data)).data; }
export async function deleteStage(id: string) { await api.delete(`/stages/${id}`); return id; }
export async function reorderStages(sceneId: string, orderedIds: string[]) { return (await api.post(`/scenes/${sceneId}/stages/reorder`, { stageIds: orderedIds })).data; }
export async function getAnalytics(sceneId: string) { return (await api.get(`/scenes/${sceneId}/analytics`)).data; }
export async function logAnalyticsEvent(slug: string, event: Record<string, unknown>) { return (await api.post(`/public/scenes/${slug}/events`, event)).data; }

export default api;