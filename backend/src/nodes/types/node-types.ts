export enum NodeType {
  TRIGGER = 'trigger',
  HTTP = 'http',
  AI = 'ai',
  DATABASE = 'database',
  SCRIPT = 'script',
  CONDITION = 'condition',
  NOTIFY = 'notify',
  DELAY = 'delay',
  MERGE = 'merge',
}

export interface NodeConfig {
  [key: string]: any;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  name: string;
  config: NodeConfig;
  position?: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  condition?: string;
}

export interface NodeExecutionContext {
  nodeId: string;
  workflowId: string;
  executionId: string;
  inputs: Record<string, any>;
  credentials: Record<string, string>;
  previousResults: Record<string, any>;
  logger: {
    debug: (message: string, meta?: any) => void;
    info: (message: string, meta?: any) => void;
    warn: (message: string, meta?: any) => void;
    error: (message: string, meta?: any) => void;
  };
}

export interface NodeExecutionResult {
  success: boolean;
  output?: any;
  error?: string;
  nextNodes?: string[];
}

export abstract class BaseNodeExecutor {
  abstract type: NodeType;

  abstract execute(context: NodeExecutionContext, config: NodeConfig): Promise<NodeExecutionResult>;

  protected interpolateVariables(template: string, variables: Record<string, any>): string {
    return template.replace(/\{\{\s*(\w+(?:\.\w+)*)\s*\}\}/g, (match, path) => {
      const value = path.split('.').reduce((obj: any, key: string) => obj?.[key], variables);
      return value !== undefined ? String(value) : match;
    });
  }

  protected interpolateObject(obj: any, variables: Record<string, any>): any {
    if (typeof obj === 'string') {
      return this.interpolateVariables(obj, variables);
    }
    if (Array.isArray(obj)) {
      return obj.map(item => this.interpolateObject(item, variables));
    }
    if (obj && typeof obj === 'object') {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.interpolateObject(value, variables);
      }
      return result;
    }
    return obj;
  }
}
