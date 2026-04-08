import React, { useCallback, useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
  Panel,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Button,
  Card,
  Form,
  Input,
  Select,
  Space,
  Drawer,
  Tabs,
  message,
  Descriptions,
} from 'antd'
import {
  SaveOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  DeleteOutlined,
  GlobalOutlined,
  RobotOutlined,
  DatabaseOutlined,
  CodeOutlined,
  ForkOutlined,
  NotificationOutlined,
  ClockCircleOutlined,
  MergeCellsOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { useParams, useNavigate } from 'react-router-dom'
import { useWorkflowStore } from '../stores/workflowStore'
import { executionApi } from '../api/client'
import type { WorkflowNode, WorkflowEdge } from '../types'

const { Option } = Select
const { TextArea } = Input

interface NodeTypeConfig {
  type: string
  name: string
  icon: React.ReactNode
  description: string
  defaultConfig: Record<string, any>
}

const nodeTypes: NodeTypeConfig[] = [
  { type: 'http', name: 'HTTP请求', icon: <GlobalOutlined />, description: '发送HTTP请求', defaultConfig: { method: 'GET', url: '', headers: {} } },
  { type: 'ai', name: 'AI分析', icon: <RobotOutlined />, description: 'LLM智能分析', defaultConfig: { provider: 'openai', model: 'gpt-4o-mini', prompt: '' } },
  { type: 'database', name: '数据库', icon: <DatabaseOutlined />, description: 'SQL操作', defaultConfig: { connectionType: 'mysql', query: '' } },
  { type: 'script', name: '脚本', icon: <CodeOutlined />, description: 'JS代码处理', defaultConfig: { language: 'javascript', code: '' } },
  { type: 'condition', name: '条件分支', icon: <ForkOutlined />, description: '条件判断', defaultConfig: { conditions: [], logic: 'and' } },
  { type: 'notify', name: '通知', icon: <NotificationOutlined />, description: '消息推送', defaultConfig: { channel: 'webhook', content: '' } },
  { type: 'delay', name: '延时', icon: <ClockCircleOutlined />, description: '延时执行', defaultConfig: { delayType: 'fixed', duration: 1000 } },
  { type: 'merge', name: '合并', icon: <MergeCellsOutlined />, description: '数据合并', defaultConfig: { mergeType: 'object' } },
]

const triggerNode: NodeTypeConfig = {
  type: 'trigger',
  name: '触发器',
  icon: <ThunderboltOutlined />,
  description: '工作流触发',
  defaultConfig: { triggerType: 'manual' },
}

export const WorkflowEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { currentWorkflow, fetchWorkflow, createWorkflow, updateWorkflow, loading } = useWorkflowStore()
  const [form] = Form.useForm()
  const [nodeForm] = Form.useForm()

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [workflowName, setWorkflowName] = useState('新建工作流')
  const [workflowDesc, setWorkflowDesc] = useState('')
  const [triggerType, setTriggerType] = useState('MANUAL')
  const [activeTab, setActiveTab] = useState('nodes')

  const isNew = id === 'new'

  useEffect(() => {
    if (id && !isNew) {
      fetchWorkflow(id)
    }
  }, [id])

  useEffect(() => {
    if (currentWorkflow) {
      setWorkflowName(currentWorkflow.name)
      setWorkflowDesc(currentWorkflow.description || '')
      setTriggerType(currentWorkflow.triggerType)

      // Convert workflow nodes to ReactFlow nodes
      const flowNodes: Node[] = (currentWorkflow.nodes as unknown as WorkflowNode[]).map((n) => ({
        id: n.id,
        type: 'default',
        position: n.position || { x: 100, y: 100 },
        data: { label: n.name || n.type, type: n.type, config: n.config },
      }))

      // Add trigger node if not exists
      if (!flowNodes.find(n => n.data.type === 'trigger')) {
        flowNodes.unshift({
          id: 'trigger',
          type: 'input',
          position: { x: 100, y: 50 },
          data: { label: '触发器', type: 'trigger', config: currentWorkflow.triggerConfig },
        })
      }

      const flowEdges: Edge[] = (currentWorkflow.edges as unknown as WorkflowEdge[]).map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.condition,
      }))

      setNodes(flowNodes)
      setEdges(flowEdges)
    }
  }, [currentWorkflow])

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  )

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node)
    nodeForm.setFieldsValue(node.data.config)
    setDrawerOpen(true)
  }, [nodeForm])

  const addNode = (typeConfig: NodeTypeConfig) => {
    const newNode: Node = {
      id: `node_${Date.now()}`,
      type: typeConfig.type === 'trigger' ? 'input' : 'default',
      position: { x: 100 + Math.random() * 200, y: 150 + Math.random() * 200 },
      data: {
        label: typeConfig.name,
        type: typeConfig.type,
        config: { ...typeConfig.defaultConfig },
      },
    }
    setNodes((nds) => [...nds, newNode])
  }

  const deleteNode = (nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId))
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId))
    setDrawerOpen(false)
    setSelectedNode(null)
  }

  const updateNodeConfig = (values: any) => {
    if (selectedNode) {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === selectedNode.id
            ? { ...n, data: { ...n.data, config: values } }
            : n
        )
      )
      message.success('节点配置已更新')
    }
  }

  const saveWorkflow = async () => {
    const workflowData = {
      name: workflowName,
      description: workflowDesc,
      triggerType,
      triggerConfig: triggerType === 'SCHEDULE' ? { expression: '0 9 * * *' } : {},
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.data.type,
        name: n.data.label,
        config: n.data.config,
        position: n.position,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        condition: e.label,
      })),
    }

    try {
      if (isNew) {
        const result = await createWorkflow({ ...workflowData, ownerId: localStorage.getItem('userId') || 'anonymous' })
        message.success('创建成功')
        navigate(`/workflows/${result.id}`)
      } else {
        await updateWorkflow(id!, workflowData)
        message.success('保存成功')
      }
    } catch (error: any) {
      message.error(error.message || '保存失败')
    }
  }

  const runWorkflow = async () => {
    if (isNew) {
      message.error('请先保存工作流')
      return
    }
    try {
      await executionApi.trigger(id!)
      message.success('执行已触发')
    } catch (error: any) {
      message.error(error.message || '执行失败')
    }
  }

  return (
    <div style={{ height: 'calc(100vh - 140px)' }}>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Input
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            style={{ width: 200, fontSize: 18, fontWeight: 'bold' }}
          />
          <Input
            placeholder="描述"
            value={workflowDesc}
            onChange={(e) => setWorkflowDesc(e.target.value)}
            style={{ width: 300 }}
          />
        </Space>
        <Space>
          <Select value={triggerType} onChange={setTriggerType} style={{ width: 120 }}>
            <Option value="MANUAL">手动触发</Option>
            <Option value="SCHEDULE">定时触发</Option>
            <Option value="WEBHOOK">Webhook</Option>
          </Select>
          <Button icon={<PlayCircleOutlined />} onClick={runWorkflow}>运行</Button>
          <Button type="primary" icon={<SaveOutlined />} onClick={saveWorkflow} loading={loading}>
            保存
          </Button>
        </Space>
      </div>

      <div style={{ display: 'flex', height: '100%' }}>
        <Card style={{ width: 200, marginRight: 16 }} bodyStyle={{ padding: 8 }}>
          <div style={{ fontWeight: 'bold', marginBottom: 8 }}>节点类型</div>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button
              icon={triggerNode.icon}
              onClick={() => addNode(triggerNode)}
              style={{ width: '100%', textAlign: 'left' }}
              disabled={nodes.some(n => n.data.type === 'trigger')}
            >
              {triggerNode.name}
            </Button>
            {nodeTypes.map((type) => (
              <Button
                key={type.type}
                icon={type.icon}
                onClick={() => addNode(type)}
                style={{ width: '100%', textAlign: 'left' }}
              >
                {type.name}
              </Button>
            ))}
          </Space>
        </Card>

        <div style={{ flex: 1, border: '1px solid #d9d9d9', borderRadius: 8 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
          >
            <Background />
            <Controls />
            <MiniMap />
            <Panel position="bottom-center">
              <div style={{ background: '#fff', padding: '4px 12px', borderRadius: 4, fontSize: 12, color: '#666' }}>
                拖拽节点 · 点击配置 · 连线执行
              </div>
            </Panel>
          </ReactFlow>
        </div>
      </div>

      <Drawer
        title="节点配置"
        placement="right"
        width={500}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          selectedNode && selectedNode.id !== 'trigger' && (
            <Button danger icon={<DeleteOutlined />} onClick={() => deleteNode(selectedNode.id)}>
              删除
            </Button>
          )
        }
      >
        {selectedNode && (
          <Form form={nodeForm} layout="vertical" onFinish={updateNodeConfig}>
            <Tabs activeKey={activeTab} onChange={setActiveTab}>
              <Tabs.TabPane tab="配置" key="config">
                {selectedNode.data.type === 'http' && (
                  <>
                    <Form.Item name="method" label="请求方法">
                      <Select>
                        <Option value="GET">GET</Option>
                        <Option value="POST">POST</Option>
                        <Option value="PUT">PUT</Option>
                        <Option value="DELETE">DELETE</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="url" label="URL">
                      <Input placeholder="https://api.example.com/data" />
                    </Form.Item>
                    <Form.Item name="headers" label="Headers (JSON)">
                      <TextArea rows={3} placeholder='{"Authorization": "Bearer xxx"}' />
                    </Form.Item>
                    <Form.Item name="body" label="Body (JSON)">
                      <TextArea rows={4} placeholder='{"key": "value"}' />
                    </Form.Item>
                  </>
                )}

                {selectedNode.data.type === 'ai' && (
                  <>
                    <Form.Item name="provider" label="AI提供商">
                      <Select>
                        <Option value="openai">OpenAI</Option>
                        <Option value="anthropic">Anthropic</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="model" label="模型">
                      <Input placeholder="gpt-4o-mini" />
                    </Form.Item>
                    <Form.Item name="prompt" label="Prompt">
                      <TextArea rows={6} placeholder="输入提示词，可用 {{variable}} 引用变量" />
                    </Form.Item>
                    <Form.Item name="temperature" label="Temperature">
                      <Input type="number" min={0} max={2} step={0.1} />
                    </Form.Item>
                  </>
                )}

                {selectedNode.data.type === 'notify' && (
                  <>
                    <Form.Item name="channel" label="通知渠道">
                      <Select>
                        <Option value="webhook">Webhook</Option>
                        <Option value="feishu">飞书</Option>
                        <Option value="dingtalk">钉钉</Option>
                        <Option value="wecom">企业微信</Option>
                        <Option value="email">邮件</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="title" label="标题">
                      <Input />
                    </Form.Item>
                    <Form.Item name="content" label="内容">
                      <TextArea rows={4} placeholder="可用 {{variable}} 引用变量" />
                    </Form.Item>
                    <Form.Item name="webhookUrl" label="Webhook URL">
                      <Input placeholder="https://open.feishu.cn/..." />
                    </Form.Item>
                  </>
                )}

                {selectedNode.data.type === 'database' && (
                  <>
                    <Form.Item name="connectionType" label="数据库类型">
                      <Select>
                        <Option value="mysql">MySQL</Option>
                        <Option value="postgresql">PostgreSQL</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="host" label="主机">
                      <Input />
                    </Form.Item>
                    <Form.Item name="port" label="端口">
                      <Input type="number" />
                    </Form.Item>
                    <Form.Item name="database" label="数据库">
                      <Input />
                    </Form.Item>
                    <Form.Item name="query" label="SQL">
                      <TextArea rows={4} placeholder="SELECT * FROM users WHERE id = {{userId}}" />
                    </Form.Item>
                  </>
                )}

                {selectedNode.data.type === 'script' && (
                  <>
                    <Form.Item name="language" label="语言">
                      <Select>
                        <Option value="javascript">JavaScript</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="code" label="代码">
                      <TextArea rows={10} placeholder="// 可用变量: input, previousResults
return input.map(x => x * 2);" />
                    </Form.Item>
                  </>
                )}

                {selectedNode.data.type === 'condition' && (
                  <>
                    <Form.Item name="logic" label="逻辑">
                      <Select>
                        <Option value="and">全部满足 (AND)</Option>
                        <Option value="or">任一满足 (OR)</Option>
                      </Select>
                    </Form.Item>
                    {/* Simplified - would need dynamic form for conditions */}
                    <Form.Item name="expression" label="条件表达式">
                      <TextArea rows={3} placeholder="{{status}} === 'success'" />
                    </Form.Item>
                  </>
                )}

                {selectedNode.data.type === 'delay' && (
                  <>
                    <Form.Item name="delayType" label="延时类型">
                      <Select>
                        <Option value="fixed">固定时长</Option>
                        <Option value="until">直到指定时间</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="duration" label="时长 (毫秒)">
                      <Input type="number" />
                    </Form.Item>
                  </>
                )}
              </Tabs.TabPane>

              <Tabs.TabPane tab="预览" key="preview">
                <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                  {JSON.stringify(selectedNode.data.config, null, 2)}
                </pre>
              </Tabs.TabPane>
            </Tabs>

            <Form.Item>
              <Button type="primary" htmlType="submit">更新配置</Button>
            </Form.Item>
          </Form>
        )}
      </Drawer>
    </div>
  )
}
