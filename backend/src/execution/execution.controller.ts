import { Controller, Get, Post, Body, Param, Query, Delete } from '@nestjs/common';
import { ExecutionService } from './execution.service';

@Controller('executions')
export class ExecutionController {
  constructor(private executionService: ExecutionService) {}

  @Post(':workflowId/trigger')
  async trigger(
    @Param('workflowId') workflowId: string,
    @Body('input') input?: any,
  ) {
    return this.executionService.triggerExecution(workflowId, 'MANUAL', input);
  }

  @Get()
  async list(
    @Query('workflowId') workflowId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.executionService.getExecutions(
      workflowId,
      limit ? parseInt(limit, 10) : 20,
      offset ? parseInt(offset, 10) : 0,
    );
  }

  @Get('stats')
  async stats(@Query('workflowId') workflowId?: string) {
    return this.executionService.getExecutionStats(workflowId);
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    return this.executionService.getExecution(id);
  }

  @Delete(':id')
  async cancel(@Param('id') id: string) {
    return this.executionService.cancelExecution(id);
  }
}
