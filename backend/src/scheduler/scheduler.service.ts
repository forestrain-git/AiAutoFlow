import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression, SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { PrismaService } from '../config/prisma.service';
import { ExecutionService } from '../execution/execution.service';
import { TriggerSource, WorkflowSchedule } from '@prisma/client';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private initialized = false;

  constructor(
    private prisma: PrismaService,
    private executionService: ExecutionService,
    private schedulerRegistry: SchedulerRegistry,
  ) {}

  async onModuleInit() {
    await this.loadSchedules();
  }

  async loadSchedules() {
    const schedules = await this.prisma.workflowSchedule.findMany({
      where: { isActive: true },
      include: { workflow: true },
    });

    for (const schedule of schedules) {
      this.registerSchedule(schedule);
    }

    this.initialized = true;
    this.logger.log(`Loaded ${schedules.length} schedules`);
  }

  async createSchedule(workflowId: string, expression: string, timezone?: string) {
    const schedule = await this.prisma.workflowSchedule.create({
      data: {
        workflowId,
        expression,
        timezone: timezone || 'Asia/Shanghai',
      },
      include: { workflow: true },
    });

    if (schedule.isActive) {
      this.registerSchedule(schedule);
    }

    return schedule;
  }

  async updateSchedule(id: string, data: { expression?: string; timezone?: string; isActive?: boolean }) {
    const schedule = await this.prisma.workflowSchedule.update({
      where: { id },
      data,
      include: { workflow: true },
    });

    // Remove existing job if any
    try {
      this.schedulerRegistry.deleteCronJob(`schedule-${id}`);
    } catch (e) {
      // Job might not exist
    }

    if (schedule.isActive) {
      this.registerSchedule(schedule);
    }

    return schedule;
  }

  async deleteSchedule(id: string) {
    try {
      this.schedulerRegistry.deleteCronJob(`schedule-${id}`);
    } catch (e) {
      // Job might not exist
    }

    return this.prisma.workflowSchedule.delete({
      where: { id },
    });
  }

  private registerSchedule(schedule: WorkflowSchedule & { workflow: { id: string; status: string } }) {
    if (schedule.workflow.status !== 'ACTIVE') {
      return;
    }

    const job = new CronJob(
      schedule.expression,
      async () => {
        this.logger.log(`Triggering scheduled workflow ${schedule.workflowId}`);

        try {
          await this.executionService.triggerExecution(
            schedule.workflowId,
            TriggerSource.SCHEDULE,
          );

          await this.prisma.workflowSchedule.update({
            where: { id: schedule.id },
            data: {
              lastRunAt: new Date(),
              nextRunAt: job.nextDate().toJSDate(),
            },
          });
        } catch (error) {
          this.logger.error(`Scheduled execution failed: ${(error as Error).message}`);
        }
      },
      null,
      true,
      schedule.timezone,
    );

    this.schedulerRegistry.addCronJob(`schedule-${schedule.id}`, job);

    // Update next run time
    this.prisma.workflowSchedule.update({
      where: { id: schedule.id },
      data: { nextRunAt: job.nextDate().toJSDate() },
    }).catch(() => {});

    this.logger.log(`Registered schedule ${schedule.id} with expression ${schedule.expression}`);
  }
}
