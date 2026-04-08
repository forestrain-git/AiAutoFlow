import { Controller, Get, Post, Put, Delete, Body, Param, Query, Patch } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { TriggerType } from '@prisma/client';

@Controller('workflows')
export class WorkflowController {
  constructor(private workflowService: WorkflowService) {}

  @Post()
  async create(@Body() data: {
    name: string;
    description?: string;
    ownerId: string;
    triggerType?: TriggerType;
    triggerConfig?: any;
    nodes?: any[];
    edges?: any[];
  }) {
    return this.workflowService.create(data);
  }

  @Get()
  async findAll(@Query('ownerId') ownerId?: string) {
    return this.workflowService.findAll(ownerId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.workflowService.findOne(id);
  }

  @Get(':id/stats')
  async getStats(@Param('id') id: string) {
    return this.workflowService.getStats(id);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() data: {
    name?: string;
    description?: string;
    status?: any;
    triggerType?: TriggerType;
    triggerConfig?: any;
    nodes?: any[];
    edges?: any[];
  }) {
    return this.workflowService.update(id, data);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.workflowService.delete(id);
  }

  @Patch(':id/activate')
  async activate(@Param('id') id: string) {
    return this.workflowService.activate(id);
  }

  @Patch(':id/pause')
  async pause(@Param('id') id: string) {
    return this.workflowService.pause(id);
  }
}
