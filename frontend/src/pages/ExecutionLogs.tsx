import React, { useEffect, useState } from 'react'
import { Table, Tag, Button, Space, Drawer, Descriptions, Timeline, Select } from 'antd'
import { ReloadOutlined, EyeOutlined } from '@ant-design/icons'
import { useWorkflowStore } from '../stores/workflowStore'
import type { Execution, ExecutionLog } from '../types'

export const ExecutionLogs: React.FC = () => {
  const { executions, workflows, fetchExecutions, fetchWorkflows, loading } = useWorkflowStore()
  const [selectedExecution, setSelectedExecution] = useState<Execution | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [filterWorkflow, setFilterWorkflow] = useState<string>()

  useEffect(() => {
    fetchExecutions(filterWorkflow)
    fetchWorkflows()
  }, [filterWorkflow])

  const viewDetails = async (execution: Execution) => {
    setSelectedExecution(execution)
    setDrawerOpen(true)
    // In a real app, fetch logs separately
    setLogs([])
  }

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      SUCCESS: { color: 'success', text: '成功' },
      FAILED: { color: 'error', text: '失败' },
      RUNNING: { color: 'processing', text: '运行中' },
      PENDING: { color: 'default', text: '等待中' },
      CANCELLED: { color: 'warning', text: '已取消' },
      TIMEOUT: { color: 'error', text: '超时' },
    }
    const { color, text } = statusMap[status] || { color: 'default', text: status }
    return <Tag color={color}>{text}</Tag>
  }

  const columns = [
    {
      title: '工作流',
      dataIndex: ['workflow', 'name'],
      key: 'workflow',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: getStatusTag,
    },
    {
      title: '触发方式',
      dataIndex: 'triggeredBy',
      key: 'triggeredBy',
    },
    {
      title: '开始时间',
      dataIndex: 'startedAt',
      key: 'startedAt',
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: '耗时',
      dataIndex: 'duration',
      key: 'duration',
      render: (ms?: number) => ms ? `${ms}ms` : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Execution) => (
        <Button type="text" icon={<EyeOutlined />} onClick={() => viewDetails(record)}>
          详情
        </Button>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>执行记录</h1>
        <Space>
          <Select
            placeholder="筛选工作流"
            allowClear
            style={{ width: 200 }}
            value={filterWorkflow}
            onChange={setFilterWorkflow}
            options={workflows.map(w => ({ label: w.name, value: w.id }))}
          />
          <Button icon={<ReloadOutlined />} onClick={() => fetchExecutions(filterWorkflow)} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={executions}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20 }}
      />

      <Drawer
        title="执行详情"
        placement="right"
        width={700}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        {selectedExecution && (
          <>
            <Descriptions bordered column={2} style={{ marginBottom: 24 }}>
              <Descriptions.Item label="执行ID">{selectedExecution.id}</Descriptions.Item>
              <Descriptions.Item label="状态">{getStatusTag(selectedExecution.status)}</Descriptions.Item>
              <Descriptions.Item label="触发方式">{selectedExecution.triggeredBy}</Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {new Date(selectedExecution.startedAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="完成时间">
                {selectedExecution.completedAt
                  ? new Date(selectedExecution.completedAt).toLocaleString()
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="耗时">
                {selectedExecution.duration ? `${selectedExecution.duration}ms` : '-'}
              </Descriptions.Item>
            </Descriptions>

            {selectedExecution.error && (
              <div style={{ marginBottom: 24 }}>
                <div style={{ color: '#cf1322', fontWeight: 'bold', marginBottom: 8 }}>错误信息</div>
                <pre style={{ background: '#fff1f0', padding: 12, borderRadius: 4, color: '#cf1322' }}>
                  {selectedExecution.error}
                </pre>
              </div>
            )}

            <div>
              <div style={{ fontWeight: 'bold', marginBottom: 16 }}>执行日志</div>
              <Timeline
                items={logs.map(log => ({
                  color: log.level === 'ERROR' ? 'red' : log.level === 'WARN' ? 'orange' : 'blue',
                  children: (
                    <div>
                      <div style={{ fontSize: 12, color: '#666' }}>
                        {new Date(log.timestamp).toLocaleTimeString()} · {log.nodeId}
                      </div>
                      <div>{log.message}</div>
                    </div>
                  ),
                }))}
              />
            </div>

            {selectedExecution.output && (
              <div style={{ marginTop: 24 }}>
                <div style={{ fontWeight: 'bold', marginBottom: 8 }}>输出结果</div>
                <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 4, overflow: 'auto' }}>
                  {JSON.stringify(selectedExecution.output, null, 2)}
                </pre>
              </div>
            )}
          </>
        )}
      </Drawer>
    </div>
  )
}
