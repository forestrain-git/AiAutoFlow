import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerService } from './scheduler.service';
import { ExecutionModule } from '../execution/execution.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ExecutionModule,
  ],
  providers: [SchedulerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}
