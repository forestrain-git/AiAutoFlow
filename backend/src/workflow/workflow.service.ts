import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { WorkflowStatus, TriggerType } from '@prisma/client';

@Injectable()
export class WorkflowService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    name: string;
    description?: string;
    ownerId: string;
    triggerType?: TriggerType;
    triggerConfig?: any;
    nodes?: any[];
    edges?: any[];
  }) {
    return this.prisma.workflow.create({
      data: {
        name: data.name,
        description: data.description,
        ownerId: data.ownerId,
        triggerType: data.triggerType || TriggerType.MANUAL,
        triggerConfig: data.triggerConfig || {},
        nodes: data.nodes || [],
        edges: data.edges || [],
        status: WorkflowStatus.DRAFT,
      },
    });
  }

  async findAll(ownerId?: string) {
    return this.prisma.workflow.findMany({
      where: {
        ownerId,
        deletedAt: null,
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            executions: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    return this.prisma.workflow.findUnique({
      where: { id },
      include: {
        schedules: true,
        _count: {
          select: {
            executions: true,
          },
        },
      },
    });
  }

  async update(id: string, data: {
    name?: string;
    description?: string;
    status?: WorkflowStatus;
    triggerType?: TriggerType;
    triggerConfig?: any;
    nodes?: any[];
    edges?: any[];
  }) {
    const current = await this.prisma.workflow.findUnique({
      where: { id },
    });

    if (!current) {
      throw new Error('Workflow not found');
    }

    return this.prisma.workflow.update({
      where: { id },
      data: {
        ...data,
        version: current.version + 1,
      },
    });
  }

  async delete(id: string) {
    return this.prisma.workflow.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: WorkflowStatus.ARCHIVED,
      },
    });
  }

  async activate(id: string) {
    return this.update(id, { status: WorkflowStatus.ACTIVE });
  }

  async pause(id: string) {
    return this.update(id, { status: WorkflowStatus.PAUSED });
  }

  async getStats(id: string) {
    const workflow = await this.prisma.workflow.findUnique({
      where: { id },
      include: {
        executions: {
          orderBy: { startedAt: 'desc' },
          take: 10,
        },
        _count: {
          select: { executions: true },
        },
      },
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const executionStats = await this.prisma.workflowExecution.groupBy({
      by: ['status'],
      where: { workflowId: id },
      _count: { status: true },
    });

    return {
      ...workflow,
      executionStats: executionStats.reduce((acc, curr) => ({
        ...acc,
        [curr.status]: curr._count.status,
      }), {}),
    };
  }
}
