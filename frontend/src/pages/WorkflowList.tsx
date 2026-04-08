import React, { useEffect } from 'react'
import { Table, Button, Space, Tag, Popconfirm, message } from 'antd'
import { PlusOutlined, PlayCircleOutlined, PauseCircleOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { useWorkflowStore } from '../stores/workflowStore'
import { Link, useNavigate } from 'react-router-dom'
import type { Workflow } from '../types'

export const WorkflowList: React.FC = () => {
  const { workflows, loading, fetchWorkflows, deleteWorkflow, activateWorkflow, pauseWorkflow } = useWorkflowStore()
  const navigate = useNavigate()

  useEffect(() => {
    fetchWorkflows()
  }, [])

  const handleDelete = async (id: string) => {
    try {
      await deleteWorkflow(id)
      message.success('删除成功')
    } catch {
      message.error('删除失败')
    }
  }

  const handleCreate = async () => {
    // Navigate to editor with new workflow
    navigate('/workflows/new')
  }

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, string> = {
      ACTIVE: 'success',
      PAUSED: 'warning',
      DRAFT: 'default',
      ARCHIVED: 'error',
    }
    return <Tag color={statusMap[status] || 'default'}>{status}</Tag>
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Workflow) => <Link to={`/workflows/${record.id}`}>{text}</Link>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: getStatusTag,
    },
    {
      title: '触发方式',
      dataIndex: 'triggerType',
      key: 'triggerType',
    },
    {
      title: '执行次数',
      dataIndex: ['_count', 'executions'],
      key: 'executions',
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Workflow) => (
        <Space>
          <Link to={`/workflows/${record.id}`}>
            <Button type="text" icon={<EditOutlined />} />
          </Link>
          {record.status === 'ACTIVE' ? (
            <Button type="text" icon={<PauseCircleOutlined />} onClick={() => pauseWorkflow(record.id)} />
          ) : (
            <Button type="text" icon={<PlayCircleOutlined />} onClick={() => activateWorkflow(record.id)} />
          )}
          <Popconfirm
            title="确定删除?"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>工作流管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建工作流
        </Button>
      </div>
      <Table
        columns={columns}
        dataSource={workflows}
        rowKey="id"
        loading={loading}
      />
    </div>
  )
}
