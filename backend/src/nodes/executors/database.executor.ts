import { BaseNodeExecutor, NodeType, NodeExecutionContext, NodeConfig, NodeExecutionResult } from '../types/node-types';
import { createConnection } from 'mysql2/promise';
import { Client as PgClient } from 'pg';

interface DatabaseNodeConfig extends NodeConfig {
  connectionType: 'mysql' | 'postgresql';
  host?: string;
  port?: number;
  database: string;
  username?: string;
  password?: string;
  query: string;
  parameters?: any[];
  operation: 'select' | 'insert' | 'update' | 'delete' | 'execute';
}

export class DatabaseNodeExecutor extends BaseNodeExecutor {
  type = NodeType.DATABASE;

  async execute(context: NodeExecutionContext, config: DatabaseNodeConfig): Promise<NodeExecutionResult> {
    const { logger, previousResults } = context;

    // 安全检查：禁止在 query 中使用变量插值
    if (config.query.includes('{{') || config.query.includes('}}')) {
      return {
        success: false,
        error: 'Security: Variable interpolation in SQL query is not allowed. Use parameterized queries instead.',
      };
    }

    // 仅允许在 parameters 中进行变量插值
    const parameters = config.parameters?.map(p =>
      typeof p === 'string' ? this.interpolateVariables(p, { ...previousResults, ...context.inputs }) : p
    );

    logger.info(`Database ${config.operation} on ${config.connectionType}/${config.database}`);

    try {
      let result: any;

      if (config.connectionType === 'mysql') {
        result = await this.executeMySQL(config, config.query, parameters);
      } else if (config.connectionType === 'postgresql') {
        result = await this.executePostgreSQL(config, config.query, parameters);
      } else {
        return {
          success: false,
          error: `Unsupported database type: ${config.connectionType}`,
        };
      }

      logger.info(`Database operation completed: ${result.rowCount || result.length} rows`);

      return {
        success: true,
        output: {
          data: result.data || result,
          rowCount: result.rowCount || result.length,
        },
      };
    } catch (error) {
      logger.error(`Database operation failed: ${(error as Error).message}`);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private async executeMySQL(config: DatabaseNodeConfig, query: string, parameters?: any[]): Promise<any> {
    const connection = await createConnection({
      host: config.host || 'localhost',
      port: config.port || 3306,
      user: config.username,
      password: config.password,
      database: config.database,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
    });

    try {
      const [rows] = await connection.execute(query, parameters);
      return rows;
    } finally {
      await connection.end();
    }
  }

  private async executePostgreSQL(config: DatabaseNodeConfig, query: string, parameters?: any[]): Promise<any> {
    const client = new PgClient({
      host: config.host || 'localhost',
      port: config.port || 5432,
      user: config.username,
      password: config.password,
      database: config.database,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
    });

    await client.connect();
    try {
      const result = await client.query(query, parameters);
      return {
        data: result.rows,
        rowCount: result.rowCount,
      };
    } finally {
      await client.end();
    }
  }
}
