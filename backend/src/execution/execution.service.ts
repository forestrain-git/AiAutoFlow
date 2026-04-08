import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '../config/prisma.service';
import { ExecutionStatus, TriggerSource } from '@prisma/client';

@Injectable()
export class ExecutionService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('workflow-execution') private executionQueue: Queue,
  ) {}

  async triggerExecution(workflowId: string, triggeredBy: TriggerSource = TriggerSource.MANUAL, input?: any) {
    const workflow = await this.prisma.workflow.findUnique({
      where: { id: workflowId },
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    if (workflow.status !== 'ACTIVE') {
      throw new Error('Workflow is not active');
    }

    const execution = await this.prisma.workflowExecution.create({
      data: {
        workflowId,
        status: ExecutionStatus.PENDING,
        triggeredBy,
        input: input || {},
        nodeResults: [],
      },
    });

    await this.executionQueue.add('execute', {
      executionId: execution.id,
      workflowId,
    }, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });

    return execution;
  }

  async getExecutions(workflowId?: string, limit = 20, offset = 0) {
    return this.prisma.workflowExecution.findMany({
      where: workflowId ? { workflowId } : undefined,
      orderBy: { startedAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        workflow: {
          select: { name: true },
        },
      },
    });
  }

  async getExecution(id: string) {
    return this.prisma.workflowExecution.findUnique({
      where: { id },
      include: {
        logs: {
          orderBy: { timestamp: 'asc' },
        },
        workflow: {
          select: { name: true, nodes: true },
        },
      },
    });
  }

  async cancelExecution(id: string) {
    const execution = await this.prisma.workflowExecution.findUnique({
      where: { id },
    });

    if (!execution) {
      throw new Error('Execution not found');
    }

    if (execution.status !== ExecutionStatus.PENDING && execution.status !== ExecutionStatus.RUNNING) {
      throw new Error('Execution cannot be cancelled');
    }

    return this.prisma.workflowExecution.update({
      where: { id },
      data: {
        status: ExecutionStatus.CANCELLED,
        completedAt: new Date(),
      },
    });
  }

  async getExecutionStats(workflowId?: string) {
    const where = workflowId ? { workflowId } : {};

    const [total, pending, running, success, failed] = await Promise.all([
      this.prisma.workflowExecution.count({ where }),
      this.prisma.workflowExecution.count({ where: { ...where, status: ExecutionStatus.PENDING } }),
      this.prisma.workflowExecution.count({ where: { ...where, status: ExecutionStatus.RUNNING } }),
      this.prisma.workflowExecution.count({ where: { ...where, status: ExecutionStatus.SUCCESS } }),
      this.prisma.workflowExecution.count({ where: { ...where, status: ExecutionStatus.FAILED } }),
    ]);

    return {
      total,
      pending,
      running,
      success,
      failed,
      successRate: total > 0 ? Math.round((success / total) * 100) : 0,
    };
  }
}
