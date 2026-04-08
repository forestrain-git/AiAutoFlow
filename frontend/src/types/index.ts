export interface Workflow {
  id: string
  name: string
  description?: string
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
  triggerType: 'MANUAL' | 'SCHEDULE' | 'WEBHOOK' | 'API'
  triggerConfig: Record<string, any>
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  version: number
  createdAt: string
  updatedAt: string
  _count?: { executions: number }
}

export interface WorkflowNode {
  id: string
  type: string
  name?: string
  config: Record<string, any>
  position?: { x: number; y: number }
}

export interface WorkflowEdge {
  id: string
  source: string
  target: string
  condition?: string
}

export interface Execution {
  id: string
  workflowId: string
  status: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT'
  triggeredBy: string
  input?: Record<string, any>
  output?: Record<string, any>
  error?: string
  startedAt: string
  completedAt?: string
  duration?: number
  workflow?: { name: string }
}

export interface ExecutionLog {
  id: string
  executionId: string
  nodeId: string
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'
  message: string
  metadata?: Record<string, any>
  timestamp: string
}

export interface Credential {
  id: string
  name: string
  type: string
  createdAt: string
  updatedAt: string
}

export interface ExecutionStats {
  total: number
  pending: number
  running: number
  success: number
  failed: number
  successRate: number
}
