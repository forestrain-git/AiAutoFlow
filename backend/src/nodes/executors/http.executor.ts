import axios, { AxiosRequestConfig, Method } from 'axios';
import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';

interface HttpNodeConfig extends NodeConfig {
  url: string;
  method: Method;
  headers?: Record<string, string>;
  body?: any;
  queryParams?: Record<string, string>;
  timeout?: number;
  retryCount?: number;
  retryDelay?: number;
  responsePath?: string;
}

export class HttpNodeExecutor extends BaseNodeExecutor {
  type = NodeType.HTTP;

  async execute(context: NodeExecutionContext, config: HttpNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults } = context;

    const variables = {
      ...previousResults,
      ...context.inputs,
    };

    const url = this.interpolateVariables(config.url, variables);
    const headers = config.headers ? this.interpolateObject(config.headers, variables) : {};
    const body = config.body ? this.interpolateObject(config.body, variables) : undefined;
    const queryParams = config.queryParams ? this.interpolateObject(config.queryParams, variables) : {};

    logger.info(`HTTP ${config.method} ${url}`);

    const axiosConfig: AxiosRequestConfig = {
      url,
      method: config.method,
      headers,
      data: body,
      params: queryParams,
      timeout: config.timeout || 30000,
      validateStatus: () => true,
    };

    let lastError: Error | null = null;
    const retryCount = config.retryCount ?? 3;
    const retryDelay = config.retryDelay ?? 1000;

    for (let attempt = 0; attempt < retryCount; attempt++) {
      try {
        const response = await axios(axiosConfig);

        logger.info(`HTTP response: ${response.status}`, {
          status: response.status,
          headers: response.headers,
        });

        if (response.status >= 400) {
          return {
            success: false,
            error: `HTTP ${response.status}: ${response.statusText}`,
            output: {
              status: response.status,
              headers: response.headers,
              data: response.data,
            },
          };
        }

        let output = response.data;
        if (config.responsePath) {
          output = config.responsePath.split('.').reduce((obj, key) => obj?.[key], response.data);
        }

        return {
          success: true,
          output: {
            status: response.status,
            headers: response.headers,
            data: output,
          },
        };
      } catch (error) {
        lastError = error as Error;
        logger.warn(`HTTP attempt ${attempt + 1} failed: ${lastError.message}`);

        if (attempt < retryCount - 1) {
          await this.sleep(retryDelay * Math.pow(2, attempt));
        }
      }
    }

    logger.error(`HTTP request failed after ${retryCount} attempts`);
    return {
      success: false,
      error: lastError?.message || 'Unknown error',
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
