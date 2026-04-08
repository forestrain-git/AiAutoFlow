import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { NodeRegistryService } from '../nodes/node-registry.service';
import { WorkflowNode, WorkflowEdge, NodeExecutionContext, NodeType } from '../nodes/types/node-types';
import { ExecutionStatus, LogLevel } from '@prisma/client';

interface WorkflowDefinition {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

@Injectable()
export class WorkflowEngineService {
  constructor(
    private prisma: PrismaService,
    private nodeRegistry: NodeRegistryService,
  ) {}

  async execute(executionId: string, workflowId: string): Promise<void> {
    const execution = await this.prisma.workflowExecution.findUnique({
      where: { id: executionId },
      include: { workflow: true },
    });

    if (!execution) {
      throw new Error('Execution not found');
    }

    const workflowDef = execution.workflow.nodes as unknown as WorkflowDefinition;
    const nodes = workflowDef.nodes || [];
    const edges = workflowDef.edges || [];

    // Build adjacency list
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    const outgoingEdges = new Map<string, WorkflowEdge[]>();
    const incomingEdges = new Map<string, WorkflowEdge[]>();

    for (const edge of edges) {
      if (!outgoingEdges.has(edge.source)) {
        outgoingEdges.set(edge.source, []);
      }
      outgoingEdges.get(edge.source)!.push(edge);

      if (!incomingEdges.has(edge.target)) {
        incomingEdges.set(edge.target, []);
      }
      incomingEdges.get(edge.target)!.push(edge);
    }

    // Find trigger nodes
    const triggerNodes = nodes.filter(n => n.type === NodeType.TRIGGER);
    const startNodes = triggerNodes.length > 0 ? triggerNodes : nodes.filter(n => !incomingEdges.has(n.id));

    // Update execution status to running
    await this.prisma.workflowExecution.update({
      where: { id: executionId },
      data: { status: ExecutionStatus.RUNNING },
    });

    const results = new Map<string, any>();
    const completedNodes = new Set<string>();

    try {
      for (const startNode of startNodes) {
        await this.executeNode(startNode, {
          executionId,
          workflowId,
          nodes: nodeMap,
          outgoingEdges,
          results,
          completedNodes,
        });
      }

      // Mark execution as success
      await this.prisma.workflowExecution.update({
        where: { id: executionId },
        data: {
          status: ExecutionStatus.SUCCESS,
          completedAt: new Date(),
          output: Object.fromEntries(results),
        },
      });
    } catch (error) {
      await this.prisma.workflowExecution.update({
        where: { id: executionId },
        data: {
          status: ExecutionStatus.FAILED,
          completedAt: new Date(),
          error: (error as Error).message,
        },
      });
      throw error;
    }
  }

  private async executeNode(
    node: WorkflowNode,
    context: {
      executionId: string;
      workflowId: string;
      nodes: Map<string, WorkflowNode>;
      outgoingEdges: Map<string, WorkflowEdge[]>;
      results: Map<string, any>;
      completedNodes: Set<string>;
    },
  ): Promise<void> {
    const { executionId, workflowId, nodes, outgoingEdges, results, completedNodes } = context;

    if (completedNodes.has(node.id)) {
      return;
    }

    const executor = this.nodeRegistry.getExecutor(node.type);
    if (!executor) {
      throw new Error(`No executor found for node type: ${node.type}`);
    }

    const nodeContext: NodeExecutionContext = {
      nodeId: node.id,
      workflowId,
      executionId,
      inputs: {},
      credentials: {},
      previousResults: Object.fromEntries(results),
      logger: {
        debug: (msg, meta) => this.log(executionId, node.id, LogLevel.DEBUG, msg, meta),
        info: (msg, meta) => this.log(executionId, node.id, LogLevel.INFO, msg, meta),
        warn: (msg, meta) => this.log(executionId, node.id, LogLevel.WARN, msg, meta),
        error: (msg, meta) => this.log(executionId, node.id, LogLevel.ERROR, msg, meta),
      },
    };

    const startTime = Date.now();
    const result = await executor.execute(nodeContext, node.config);
    const duration = Date.now() - startTime;

    completedNodes.add(node.id);

    if (!result.success) {
      throw new Error(`Node ${node.id} failed: ${result.error}`);
    }

    results.set(node.id, result.output);

    // Execute next nodes
    const nextEdges = outgoingEdges.get(node.id) || [];
    for (const edge of nextEdges) {
      const nextNode = nodes.get(edge.target);
      if (nextNode) {
        await this.executeNode(nextNode, context);
      }
    }
  }

  private async log(
    executionId: string,
    nodeId: string,
    level: LogLevel,
    message: string,
    metadata?: any,
  ): Promise<void> {
    await this.prisma.executionLog.create({
      data: {
        executionId,
        nodeId,
        level,
        message,
        metadata: metadata || {},
      },
    });
  }
}
