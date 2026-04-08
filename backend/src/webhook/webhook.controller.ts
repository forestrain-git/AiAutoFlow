import { Controller, Post, Get, Param, Body, Headers, Req, Res, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';
import { WebhookService } from './webhook.service';

@Controller('webhooks')
export class WebhookController {
  constructor(private webhookService: WebhookService) {}

  @Post(':workflowId')
  async handleWebhook(
    @Param('workflowId') workflowId: string,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const execution = await this.webhookService.handleIncomingWebhook(workflowId, {
        body,
        headers,
        query: req.query,
        ip: req.ip,
      });

      return res.status(HttpStatus.ACCEPTED).json({
        executionId: execution.id,
        status: execution.status,
      });
    } catch (error) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        error: (error as Error).message,
      });
    }
  }

  @Get(':workflowId')
  async handleGetWebhook(
    @Param('workflowId') workflowId: string,
    @Headers() headers: Record<string, string>,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const execution = await this.webhookService.handleIncomingWebhook(workflowId, {
        body: {},
        headers,
        query: req.query,
        ip: req.ip,
      });

      return res.status(HttpStatus.ACCEPTED).json({
        executionId: execution.id,
        status: execution.status,
      });
    } catch (error) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        error: (error as Error).message,
      });
    }
  }
}
