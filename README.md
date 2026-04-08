# AI AutoFlow - 智能自动化工作流平台

企业级AI自动化工作流系统，支持可视化编排、定时调度、AI分析和多渠道通知。

## 功能特性

- **可视化编排** - 拖拽式节点编辑器，支持8种节点类型
- **定时调度** - Cron表达式触发，支持时区配置
- **Webhook触发** - HTTP请求触发工作流执行
- **AI分析** - 集成OpenAI/Claude LLM进行智能分析
- **数据管道** - HTTP请求、数据库操作、脚本转换
- **通知渠道** - 飞书/钉钉/企业微信/Slack/邮件
- **监控面板** - 实时执行状态、日志查看、数据统计
- **凭证管理** - AES-256加密存储API密钥

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | NestJS + TypeScript + Prisma + PostgreSQL + Redis + Bull Queue |
| 前端 | React + TypeScript + Vite + Ant Design + ReactFlow |
| 部署 | Docker Compose |

## 快速启动

```bash
# 1. 克隆项目
cd AiAutoFlow

# 2. 配置环境变量
cp backend/.env.example backend/.env
# 编辑 .env 文件配置数据库和Redis连接

# 3. Docker Compose 启动
docker-compose up -d

# 4. 初始化数据库
cd backend
npm install
npx prisma migrate dev
npx prisma generate
```

访问 http://localhost 打开前端，API服务在 http://localhost:3000

## 项目结构

```
AiAutoFlow/
├── backend/              # NestJS 后端
│   ├── src/
│   │   ├── config/       # 数据库配置
│   │   ├── workflow/     # 工作流CRUD
│   │   ├── execution/    # 执行引擎 + 队列处理器
│   │   ├── nodes/        # 节点执行器
│   │   ├── scheduler/    # 定时任务
│   │   ├── webhook/      # Webhook接收
│   │   └── credentials/  # 凭证管理
│   ├── prisma/           # 数据库模型
│   └── Dockerfile
├── frontend/             # React 前端
│   ├── src/
│   │   ├── pages/        # Dashboard/工作流/日志/凭证
│   │   ├── components/   # 布局组件
│   │   ├── stores/       # Zustand状态管理
│   │   └── api/          # API客户端
│   └── Dockerfile
└── docker-compose.yml    # 完整部署配置
```

## 支持的节点类型

| 节点 | 功能 |
|------|------|
| Trigger | 工作流触发器（手动/定时/Webhook） |
| HTTP | 发送HTTP请求，支持变量插值 |
| AI | 调用OpenAI/Claude进行智能分析 |
| Database | MySQL/PostgreSQL SQL操作 |
| Script | JavaScript代码执行（沙箱） |
| Condition | 条件分支判断 |
| Notify | 多渠道消息推送 |
| Delay | 延时等待 |
| Merge | 数据合并 |

## 环境变量

```env
# 数据库
DATABASE_URL=postgresql://user:pass@localhost:5432/autoflow

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# 安全
ENCRYPTION_KEY=your-32-char-secret-key
JWT_SECRET=your-jwt-secret

# AI (可选)
OPENAI_API_KEY=sk-xxx
ANTHROPIC_API_KEY=sk-ant-xxx
```

## 开发模式

```bash
# 后端
cd backend
npm install
npm run dev

# 前端
cd frontend
npm install
npm run dev
```

## API 文档

启动后访问 http://localhost:3000/api 查看 Swagger 文档

## 许可证

MIT
