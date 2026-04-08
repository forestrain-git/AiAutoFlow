import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';

interface DelayNodeConfig extends NodeConfig {
  delayType: 'fixed' | 'until';
  duration?: number; // milliseconds for fixed delay
  timestamp?: string; // ISO timestamp for until
}

export class DelayNodeExecutor extends BaseNodeExecutor {
  type = NodeType.DELAY;

  async execute(context: NodeExecutionContext, config: DelayNodeConfig): Promise<NodeExecutionResult> {
    const { logger } = context;

    if (config.delayType === 'fixed') {
      const duration = config.duration || 1000;
      logger.info(`Delaying for ${duration}ms`);
      await this.sleep(duration);
    } else if (config.delayType === 'until') {
      const targetTime = new Date(config.timestamp || Date.now()).getTime();
      const now = Date.now();
      const waitTime = targetTime - now;

      if (waitTime > 0) {
        logger.info(`Delaying until ${config.timestamp}`);
        await this.sleep(waitTime);
      } else {
        logger.warn('Target time is in the past, skipping delay');
      }
    }

    logger.info('Delay completed');

    return {
      success: true,
      output: {
        resumedAt: new Date().toISOString(),
      },
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
