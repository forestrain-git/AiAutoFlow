import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { WorkflowEngineService } from './workflow-engine.service';

interface ExecutionJob {
  executionId: string;
  workflowId: string;
}

@Processor('workflow-execution')
export class ExecutionProcessor {
  constructor(private workflowEngine: WorkflowEngineService) {}

  @Process('execute')
  async handleExecution(job: Job<ExecutionJob>) {
    const { executionId, workflowId } = job.data;
    console.log(`Processing execution ${executionId} for workflow ${workflowId}`);

    await this.workflowEngine.execute(executionId, workflowId);

    console.log(`Execution ${executionId} completed`);
  }
}
