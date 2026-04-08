import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';

interface MergeNodeConfig extends NodeConfig {
  mergeType: 'object' | 'array' | 'custom';
  mappings?: Array<{
    key: string;
    source: string;
    path?: string;
  }>;
}

export class MergeNodeExecutor extends BaseNodeExecutor {
  type = NodeType.MERGE;

  async execute(context: NodeExecutionContext, config: MergeNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults, inputs } = context;

    logger.info(`Merging data with type: ${config.mergeType}`);

    try {
      let output: any;

      switch (config.mergeType) {
        case 'object':
          output = { ...inputs, ...previousResults };
          break;
        case 'array':
          output = Object.values(previousResults);
          break;
        case 'custom':
          output = this.customMerge(config.mappings || [], previousResults, inputs);
          break;
        default:
          output = { ...previousResults };
      }

      logger.info('Merge completed');

      return {
        success: true,
        output,
      };
    } catch (error) {
      logger.error(`Merge failed: ${(error as Error).message}`);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private customMerge(
    mappings: Array<{ key: string; source: string; path?: string }>,
    previousResults: Record<string, any>,
    inputs: Record<string, any>,
  ): any {
    const result: any = {};

    for (const mapping of mappings) {
      const sourceData = mapping.source === 'input' ? inputs : previousResults[mapping.source];

      if (mapping.path) {
        result[mapping.key] = mapping.path.split('.').reduce((obj, key) => obj?.[key], sourceData);
      } else {
        result[mapping.key] = sourceData;
      }
    }

    return result;
  }
}
