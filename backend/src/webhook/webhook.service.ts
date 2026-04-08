import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { ExecutionService } from '../execution/execution.service';
import { TriggerSource, TriggerType } from '@prisma/client';

interface WebhookPayload {
  body: any;
  headers: Record<string, string>;
  query: any;
  ip?: string;
}

@Injectable()
export class WebhookService {
  constructor(
    private prisma: PrismaService,
    private executionService: ExecutionService,
  ) {}

  async handleIncomingWebhook(workflowId: string, payload: WebhookPayload) {
    const workflow = await this.prisma.workflow.findUnique({
      where: { id: workflowId },
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    if (workflow.status !== 'ACTIVE') {
      throw new Error('Workflow is not active');
    }

    if (workflow.triggerType !== TriggerType.WEBHOOK) {
      throw new Error('Workflow is not configured for webhook trigger');
    }

    const triggerConfig = workflow.triggerConfig as any;

    // Validate secret if configured
    if (triggerConfig.secret) {
      const signature = payload.headers['x-webhook-signature'];
      if (!signature) {
        throw new Error('Missing webhook signature');
      }
      // TODO: Implement signature verification
    }

    return this.executionService.triggerExecution(workflowId, TriggerSource.WEBHOOK, {
      webhook: payload,
    });
  }

  generateWebhookUrl(workflowId: string): string {
    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/webhooks/${workflowId}`;
  }
}
