import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';

interface ConditionNodeConfig extends NodeConfig {
  conditions: Array<{
    id: string;
    expression: string;
    operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains' | 'startsWith' | 'endsWith' | 'regex' | 'exists';
    leftValue: string;
    rightValue?: string;
  }>;
  logic: 'and' | 'or';
}

export class ConditionNodeExecutor extends BaseNodeExecutor {
  type = NodeType.CONDITION;

  async execute(context: NodeExecutionContext, config: ConditionNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults, inputs } = context;

    const variables = {
      ...inputs,
      ...previousResults,
    };

    logger.info('Evaluating conditions');

    const results: boolean[] = [];

    for (const condition of config.conditions) {
      const leftValue = this.resolveValue(condition.leftValue, variables);
      const rightValue = condition.rightValue ? this.resolveValue(condition.rightValue, variables) : undefined;

      const result = this.evaluateCondition(leftValue, rightValue, condition.operator);
      results.push(result);

      logger.debug(`Condition ${condition.id}: ${leftValue} ${condition.operator} ${rightValue} = ${result}`);
    }

    const overallResult = config.logic === 'and'
      ? results.every(r => r)
      : results.some(r => r);

    logger.info(`Condition result: ${overallResult}`);

    return {
      success: true,
      output: {
        result: overallResult,
        details: results,
      },
    };
  }

  private resolveValue(path: string, variables: Record<string, any>): any {
    if (path.startsWith('{{') && path.endsWith('}}')) {
      const cleanPath = path.slice(2, -2).trim();
      return cleanPath.split('.').reduce((obj, key) => obj?.[key], variables);
    }
    return path;
  }

  private evaluateCondition(left: any, right: any, operator: string): boolean {
    switch (operator) {
      case 'eq':
        return left === right;
      case 'ne':
        return left !== right;
      case 'gt':
        return left > right;
      case 'gte':
        return left >= right;
      case 'lt':
        return left < right;
      case 'lte':
        return left <= right;
      case 'contains':
        return String(left).includes(String(right));
      case 'startsWith':
        return String(left).startsWith(String(right));
      case 'endsWith':
        return String(left).endsWith(String(right));
      case 'regex':
        return new RegExp(String(right)).test(String(left));
      case 'exists':
        return left !== undefined && left !== null;
      default:
        return false;
    }
  }
}
