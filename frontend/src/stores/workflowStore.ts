import { create } from 'zustand'
import { workflowApi, executionApi } from '../api/client'
import type { Workflow, Execution, ExecutionStats } from '../types'

interface WorkflowState {
  workflows: Workflow[]
  currentWorkflow: Workflow | null
  executions: Execution[]
  executionStats: ExecutionStats | null
  loading: boolean
  error: string | null

  fetchWorkflows: () => Promise<void>
  fetchWorkflow: (id: string) => Promise<void>
  createWorkflow: (data: Partial<Workflow>) => Promise<Workflow>
  updateWorkflow: (id: string, data: Partial<Workflow>) => Promise<void>
  deleteWorkflow: (id: string) => Promise<void>
  activateWorkflow: (id: string) => Promise<void>
  pauseWorkflow: (id: string) => Promise<void>

  fetchExecutions: (workflowId?: string) => Promise<void>
  fetchExecutionStats: (workflowId?: string) => Promise<void>
  triggerExecution: (workflowId: string, input?: any) => Promise<void>

  setCurrentWorkflow: (workflow: Workflow | null) => void
  clearError: () => void
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflows: [],
  currentWorkflow: null,
  executions: [],
  executionStats: null,
  loading: false,
  error: null,

  fetchWorkflows: async () => {
    set({ loading: true, error: null })
    try {
      const response = await workflowApi.list()
      set({ workflows: response.data, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  fetchWorkflow: async (id: string) => {
    set({ loading: true, error: null })
    try {
      const response = await workflowApi.get(id)
      set({ currentWorkflow: response.data, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  createWorkflow: async (data: Partial<Workflow>) => {
    set({ loading: true, error: null })
    try {
      const response = await workflowApi.create(data)
      await get().fetchWorkflows()
      set({ loading: false })
      return response.data
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  updateWorkflow: async (id: string, data: Partial<Workflow>) => {
    set({ loading: true, error: null })
    try {
      await workflowApi.update(id, data)
      await get().fetchWorkflows()
      if (get().currentWorkflow?.id === id) {
        await get().fetchWorkflow(id)
      }
      set({ loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  deleteWorkflow: async (id: string) => {
    set({ loading: true, error: null })
    try {
      await workflowApi.delete(id)
      await get().fetchWorkflows()
      set({ loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  activateWorkflow: async (id: string) => {
    try {
      await workflowApi.activate(id)
      await get().fetchWorkflows()
    } catch (error: any) {
      set({ error: error.message })
    }
  },

  pauseWorkflow: async (id: string) => {
    try {
      await workflowApi.pause(id)
      await get().fetchWorkflows()
    } catch (error: any) {
      set({ error: error.message })
    }
  },

  fetchExecutions: async (workflowId?: string) => {
    set({ loading: true, error: null })
    try {
      const response = await executionApi.list({ workflowId })
      set({ executions: response.data, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  fetchExecutionStats: async (workflowId?: string) => {
    try {
      const response = await executionApi.getStats(workflowId)
      set({ executionStats: response.data })
    } catch (error: any) {
      set({ error: error.message })
    }
  },

  triggerExecution: async (workflowId: string, input?: any) => {
    try {
      await executionApi.trigger(workflowId, input)
      await get().fetchExecutions(workflowId)
    } catch (error: any) {
      set({ error: error.message })
    }
  },

  setCurrentWorkflow: (workflow: Workflow | null) => {
    set({ currentWorkflow: workflow })
  },

  clearError: () => set({ error: null }),
}))
