import { Injectable, OnModuleInit } from '@nestjs/common';
import { BaseNodeExecutor, NodeType } from './types/node-types';
import { HttpNodeExecutor } from './executors/http.executor';
import { AiNodeExecutor } from './executors/ai.executor';
import { DatabaseNodeExecutor } from './executors/database.executor';
import { ScriptNodeExecutor } from './executors/script.executor';
import { ConditionNodeExecutor } from './executors/condition.executor';
import { NotifyNodeExecutor } from './executors/notify.executor';
import { DelayNodeExecutor } from './executors/delay.executor';
import { MergeNodeExecutor } from './executors/merge.executor';

@Injectable()
export class NodeRegistryService implements OnModuleInit {
  private executors = new Map<NodeType, BaseNodeExecutor>();

  constructor(
    private httpExecutor: HttpNodeExecutor,
    private aiExecutor: AiNodeExecutor,
    private databaseExecutor: DatabaseNodeExecutor,
    private scriptExecutor: ScriptNodeExecutor,
    private conditionExecutor: ConditionNodeExecutor,
    private notifyExecutor: NotifyNodeExecutor,
    private delayExecutor: DelayNodeExecutor,
    private mergeExecutor: MergeNodeExecutor,
  ) {}

  onModuleInit() {
    this.executors.set(NodeType.HTTP, this.httpExecutor);
    this.executors.set(NodeType.AI, this.aiExecutor);
    this.executors.set(NodeType.DATABASE, this.databaseExecutor);
    this.executors.set(NodeType.SCRIPT, this.scriptExecutor);
    this.executors.set(NodeType.CONDITION, this.conditionExecutor);
    this.executors.set(NodeType.NOTIFY, this.notifyExecutor);
    this.executors.set(NodeType.DELAY, this.delayExecutor);
    this.executors.set(NodeType.MERGE, this.mergeExecutor);
  }

  getExecutor(type: NodeType): BaseNodeExecutor | undefined {
    return this.executors.get(type);
  }

  getAllNodeTypes(): Array<{ type: NodeType; name: string; description: string; icon: string }> {
    return [
      { type: NodeType.HTTP, name: 'HTTP请求', description: '发送HTTP请求获取数据', icon: 'GlobalOutlined' },
      { type: NodeType.AI, name: 'AI分析', description: '使用大语言模型进行智能分析', icon: 'RobotOutlined' },
      { type: NodeType.DATABASE, name: '数据库', description: '执行SQL查询或操作', icon: 'DatabaseOutlined' },
      { type: NodeType.SCRIPT, name: '脚本', description: '运行JavaScript代码处理数据', icon: 'CodeOutlined' },
      { type: NodeType.CONDITION, name: '条件分支', description: '根据条件选择执行路径', icon: 'ForkOutlined' },
      { type: NodeType.NOTIFY, name: '通知', description: '发送消息到各种渠道', icon: 'NotificationOutlined' },
      { type: NodeType.DELAY, name: '延时', description: '暂停执行一段时间', icon: 'ClockCircleOutlined' },
      { type: NodeType.MERGE, name: '合并', description: '合并多个数据源', icon: 'MergeCellsOutlined' },
    ];
  }
}
