import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';

interface AiNodeConfig extends NodeConfig {
  provider: 'openai' | 'anthropic';
  model: string;
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  outputFormat?: 'text' | 'json';
  apiKey?: string;
}

export class AiNodeExecutor extends BaseNodeExecutor {
  type = NodeType.AI;

  async execute(context: NodeExecutionContext, config: AiNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults, credentials } = context;

    const variables = {
      ...previousResults,
      ...context.inputs,
    };

    const prompt = this.interpolateVariables(config.prompt, variables);
    const systemPrompt = config.systemPrompt ? this.interpolateVariables(config.systemPrompt, variables) : undefined;

    logger.info(`AI execution with ${config.provider}/${config.model}`);

    const apiKey = config.apiKey || credentials[`${config.provider}_api_key`];

    if (!apiKey) {
      return {
        success: false,
        error: `Missing API key for ${config.provider}`,
      };
    }

    try {
      let result: string;

      if (config.provider === 'openai') {
        result = await this.callOpenAI(apiKey, config, prompt, systemPrompt);
      } else {
        result = await this.callAnthropic(apiKey, config, prompt, systemPrompt);
      }

      let output = result;
      if (config.outputFormat === 'json') {
        try {
          output = JSON.parse(result);
        } catch (e) {
          logger.warn('Failed to parse AI response as JSON');
        }
      }

      return {
        success: true,
        output: {
          content: output,
          raw: result,
          model: config.model,
          provider: config.provider,
        },
      };
    } catch (error) {
      logger.error(`AI execution failed: ${(error as Error).message}`);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private async callOpenAI(
    apiKey: string,
    config: AiNodeConfig,
    prompt: string,
    systemPrompt?: string,
  ): Promise<string> {
    const openai = new OpenAI({ apiKey });

    const messages: any[] = [];
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

    const response = await openai.chat.completions.create({
      model: config.model || 'gpt-4o-mini',
      messages,
      temperature: config.temperature ?? 0.7,
      max_tokens: config.maxTokens,
    });

    return response.choices[0]?.message?.content || '';
  }

  private async callAnthropic(
    apiKey: string,
    config: AiNodeConfig,
    prompt: string,
    systemPrompt?: string,
  ): Promise<string> {
    const anthropic = new Anthropic({ apiKey });

    const response = await anthropic.messages.create({
      model: config.model || 'claude-3-sonnet-20240229',
      max_tokens: config.maxTokens || 4096,
      temperature: config.temperature ?? 0.7,
      system: systemPrompt,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    return content.type === 'text' ? content.text : '';
  }
}
