import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';
import axios from 'axios';
import * as nodemailer from 'nodemailer';

interface NotifyNodeConfig extends NodeConfig {
  channel: 'webhook' | 'email' | 'feishu' | 'dingtalk' | 'wecom' | 'slack';
  title?: string;
  content: string;
  recipients?: string[];
  webhookUrl?: string;
  smtpConfig?: {
    host: string;
    port: number;
    user: string;
    pass: string;
  };
}

export class NotifyNodeExecutor extends BaseNodeExecutor {
  type = NodeType.NOTIFY;

  async execute(context: NodeExecutionContext, config: NotifyNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults, inputs } = context;

    const variables = {
      ...inputs,
      ...previousResults,
    };

    const title = config.title ? this.interpolateVariables(config.title, variables) : 'AI AutoFlow Notification';
    const content = this.interpolateVariables(config.content, variables);

    logger.info(`Sending notification via ${config.channel}`);

    try {
      switch (config.channel) {
        case 'webhook':
          await this.sendWebhook(config, title, content);
          break;
        case 'email':
          await this.sendEmail(config, title, content);
          break;
        case 'feishu':
          await this.sendFeishu(config, title, content);
          break;
        case 'dingtalk':
          await this.sendDingTalk(config, title, content);
          break;
        case 'wecom':
          await this.sendWeCom(config, title, content);
          break;
        case 'slack':
          await this.sendSlack(config, title, content);
          break;
        default:
          return {
            success: false,
            error: `Unsupported notification channel: ${config.channel}`,
          };
      }

      logger.info('Notification sent successfully');

      return {
        success: true,
        output: {
          channel: config.channel,
          sentAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      logger.error(`Notification failed: ${(error as Error).message}`);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private async sendWebhook(config: NotifyNodeConfig, title: string, content: string): Promise<void> {
    await axios.post(config.webhookUrl!, {
      title,
      content,
      timestamp: new Date().toISOString(),
    });
  }

  private async sendEmail(config: NotifyNodeConfig, title: string, content: string): Promise<void> {
    if (!config.smtpConfig || !config.recipients) {
      throw new Error('SMTP config and recipients are required for email notifications');
    }

    const transporter = nodemailer.createTransporter({
      host: config.smtpConfig.host,
      port: config.smtpConfig.port,
      auth: {
        user: config.smtpConfig.user,
        pass: config.smtpConfig.pass,
      },
    });

    await transporter.sendMail({
      from: config.smtpConfig.user,
      to: config.recipients.join(','),
      subject: title,
      text: content,
    });
  }

  private async sendFeishu(config: NotifyNodeConfig, title: string, content: string): Promise<void> {
    const message = {
      msg_type: 'post',
      content: {
        post: {
          zh_cn: {
            title,
            content: [[{ tag: 'text', text: content }]],
          },
        },
      },
    };

    await axios.post(config.webhookUrl!, message);
  }

  private async sendDingTalk(config: NotifyNodeConfig, title: string, content: string): Promise<void> {
    const message = {
      msgtype: 'markdown',
      markdown: {
        title,
        text: `### ${title}\n${content}`,
      },
    };

    await axios.post(config.webhookUrl!, message);
  }

  private async sendWeCom(config: NotifyNodeConfig, title: string, content: string): Promise<void> {
    const message = {
      msgtype: 'markdown',
      markdown: {
        content: `**${title}**\n>${content}`,
      },
    };

    await axios.post(config.webhookUrl!, message);
  }

  private async sendSlack(config: NotifyNodeConfig, title: string, content: string): Promise<void> {
    const message = {
      text: title,
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: title,
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: content,
          },
        },
      ],
    };

    await axios.post(config.webhookUrl!, message);
  }
}
