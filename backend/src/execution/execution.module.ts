import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ExecutionService } from './execution.service';
import { ExecutionController } from './execution.controller';
import { ExecutionProcessor } from './execution.processor';
import { WorkflowEngineService } from './workflow-engine.service';
import { NodeModule } from '../nodes/node.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'workflow-execution',
    }),
    NodeModule,
  ],
  controllers: [ExecutionController],
  providers: [ExecutionService, ExecutionProcessor, WorkflowEngineService],
  exports: [ExecutionService],
})
export class ExecutionModule {}
