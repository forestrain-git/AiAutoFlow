import { Module } from '@nestjs/common';
import { NodeRegistryService } from './node-registry.service';
import { HttpNodeExecutor } from './executors/http.executor';
import { AiNodeExecutor } from './executors/ai.executor';
import { DatabaseNodeExecutor } from './executors/database.executor';
import { ScriptNodeExecutor } from './executors/script.executor';
import { ConditionNodeExecutor } from './executors/condition.executor';
import { NotifyNodeExecutor } from './executors/notify.executor';
import { DelayNodeExecutor } from './executors/delay.executor';
import { MergeNodeExecutor } from './executors/merge.executor';

@Module({
  providers: [
    NodeRegistryService,
    HttpNodeExecutor,
    AiNodeExecutor,
    DatabaseNodeExecutor,
    ScriptNodeExecutor,
    ConditionNodeExecutor,
    NotifyNodeExecutor,
    DelayNodeExecutor,
    MergeNodeExecutor,
  ],
  exports: [NodeRegistryService],
})
export class NodeModule {}
