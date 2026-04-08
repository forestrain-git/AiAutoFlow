import React, { useEffect } from 'react'
import { Row, Col, Card, Statistic, List, Tag, Button } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, ReloadOutlined } from '@ant-design/icons'
import { useWorkflowStore } from '../stores/workflowStore'
import { Link } from 'react-router-dom'

export const Dashboard: React.FC = () => {
  const { executionStats, executions, fetchExecutionStats, fetchExecutions, loading } = useWorkflowStore()

  useEffect(() => {
    fetchExecutionStats()
    fetchExecutions()
  }, [])

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; icon: React.ReactNode }> = {
      SUCCESS: { color: 'success', icon: <CheckCircleOutlined /> },
      FAILED: { color: 'error', icon: <CloseCircleOutlined /> },
      RUNNING: { color: 'processing', icon: <ClockCircleOutlined /> },
      PENDING: { color: 'default', icon: <ClockCircleOutlined /> },
    }
    const { color, icon } = statusMap[status] || { color: 'default', icon: null }
    return <Tag icon={icon} color={color}>{status}</Tag>
  }

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>系统概览</h1>
        <Button icon={<ReloadOutlined />} onClick={() => { fetchExecutionStats(); fetchExecutions() }} loading={loading}>
          刷新
        </Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={4}>
          <Card>
            <Statistic title="总执行次数" value={executionStats?.total || 0} />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic title="成功" value={executionStats?.success || 0} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic title="失败" value={executionStats?.failed || 0} valueStyle={{ color: '#cf1322' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic title="运行中" value={executionStats?.running || 0} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic title="等待中" value={executionStats?.pending || 0} />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic title="成功率" value={executionStats?.successRate || 0} suffix="%" />
          </Card>
        </Col>
      </Row>

      <Card title="最近执行记录" extra={<Link to="/executions">查看全部</Link>}>
        <List
          loading={loading}
          dataSource={executions.slice(0, 5)}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                title={<Link to={`/workflows/${item.workflowId}`}>{item.workflow?.name || item.workflowId}</Link>}
                description={new Date(item.startedAt).toLocaleString()}
              />
              <div>{getStatusTag(item.status)}</div>
            </List.Item>
          )}
        />
      </Card>
    </div>
  )
}
