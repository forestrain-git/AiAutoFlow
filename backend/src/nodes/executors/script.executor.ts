import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';

interface ScriptNodeConfig extends NodeConfig {
  language: 'javascript' | 'python';
  code: string;
  timeout?: number;
}

export class ScriptNodeExecutor extends BaseNodeExecutor {
  type = NodeType.SCRIPT;

  async execute(context: NodeExecutionContext, config: ScriptNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults, inputs } = context;

    logger.info(`Executing ${config.language} script`);

    if (config.language === 'python') {
      return {
        success: false,
        error: 'Python execution requires external service integration (not implemented in V1)',
      };
    }

    try {
      const result = await this.executeJavaScript(config.code, {
        ...inputs,
        ...previousResults,
      }, config.timeout || 5000);

      logger.info('Script execution completed');

      return {
        success: true,
        output: result,
      };
    } catch (error) {
      logger.error(`Script execution failed: ${(error as Error).message}`);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private executeJavaScript(code: string, context: Record<string, any>, timeout: number): any {
    // 使用 Function 构造器 + 严格模式作为临时方案
    // 生产环境应使用 isolated-vm
    const contextKeys = Object.keys(context);
    const contextValues = Object.values(context);

    const sandboxedCode = `
      "use strict";
      ${code}
    `;

    try {
      const fn = new Function(...contextKeys, sandboxedCode);
      return fn(...contextValues);
    } catch (e) {
      throw e;
    }
  }
}
