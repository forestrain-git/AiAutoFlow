import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized
    }
    return Promise.reject(error)
  }
)

export const workflowApi = {
  list: () => apiClient.get('/workflows'),
  get: (id: string) => apiClient.get(`/workflows/${id}`),
  create: (data: Partial<Workflow>) => apiClient.post('/workflows', data),
  update: (id: string, data: Partial<Workflow>) => apiClient.put(`/workflows/${id}`, data),
  delete: (id: string) => apiClient.delete(`/workflows/${id}`),
  activate: (id: string) => apiClient.patch(`/workflows/${id}/activate`),
  pause: (id: string) => apiClient.patch(`/workflows/${id}/pause`),
  getStats: (id: string) => apiClient.get(`/workflows/${id}/stats`),
}

export const executionApi = {
  list: (params?: { workflowId?: string; limit?: number; offset?: number }) =>
    apiClient.get('/executions', { params }),
  get: (id: string) => apiClient.get(`/executions/${id}`),
  trigger: (workflowId: string, input?: any) =>
    apiClient.post(`/executions/${workflowId}/trigger`, { input }),
  cancel: (id: string) => apiClient.delete(`/executions/${id}`),
  getStats: (workflowId?: string) => apiClient.get('/executions/stats', { params: { workflowId } }),
}

export const credentialApi = {
  list: (ownerId: string) => apiClient.get('/credentials', { params: { ownerId } }),
  create: (data: any) => apiClient.post('/credentials', data),
  update: (id: string, ownerId: string, data: any) =>
    apiClient.put(`/credentials/${id}`, data, { params: { ownerId } }),
  delete: (id: string, ownerId: string) =>
    apiClient.delete(`/credentials/${id}`, { params: { ownerId } }),
}

import type { Workflow } from '../types'
