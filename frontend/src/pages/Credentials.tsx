import React, { useEffect, useState } from 'react'
import { Table, Button, Space, Tag, Modal, Form, Input, Select, message, Popconfirm } from 'antd'
import { PlusOutlined, DeleteOutlined, EditOutlined, EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons'
import { credentialApi } from '../api/client'
import type { Credential } from '../types'

const { Option } = Select

export const Credentials: React.FC = () => {
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form] = Form.useForm()
  const [showValues, setShowValues] = useState<Record<string, boolean>>({})

  const fetchCredentials = async () => {
    setLoading(true)
    try {
      const response = await credentialApi.list(localStorage.getItem('userId') || 'anonymous')
      setCredentials(response.data)
    } catch (error) {
      message.error('获取凭证失败')
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchCredentials()
  }, [])

  const handleSave = async (values: any) => {
    try {
      if (editingId) {
        await credentialApi.update(editingId, localStorage.getItem('userId') || 'anonymous', values)
        message.success('更新成功')
      } else {
        await credentialApi.create({ ...values, ownerId: localStorage.getItem('userId') || 'anonymous' })
        message.success('创建成功')
      }
      setModalOpen(false)
      form.resetFields()
      fetchCredentials()
    } catch (error) {
      message.error('保存失败')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await credentialApi.delete(id, localStorage.getItem('userId') || 'anonymous')
      message.success('删除成功')
      fetchCredentials()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const getTypeTag = (type: string) => {
    const typeMap: Record<string, string> = {
      API_KEY: 'blue',
      DATABASE: 'green',
      HTTP_HEADER: 'orange',
      OAUTH_TOKEN: 'purple',
      SMTP: 'cyan',
    }
    return <Tag color={typeMap[type] || 'default'}>{type}</Tag>
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: getTypeTag,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (text: string) => new Date(text).toLocaleString(),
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
      render: (_: any, record: Credential) => (
        <Space>
          <Button
            type="text"
            icon={showValues[record.id] ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            onClick={() => setShowValues({ ...showValues, [record.id]: !showValues[record.id] })}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingId(record.id)
              form.setFieldsValue(record)
              setModalOpen(true)
            }}
          />
          <Popconfirm title="确定删除?" onConfirm={() => handleDelete(record.id)}>
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>凭证管理</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingId(null)
            form.resetFields()
            setModalOpen(true)
          }}
        >
          新建凭证
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={credentials}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title={editingId ? '编辑凭证' : '新建凭证'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input placeholder="例如: OpenAI API Key" />
          </Form.Item>

          <Form.Item
            name="type"
            label="类型"
            rules={[{ required: true, message: '请选择类型' }]}
          >
            <Select placeholder="选择凭证类型">
              <Option value="API_KEY">API Key</Option>
              <Option value="DATABASE">数据库连接</Option>
              <Option value="HTTP_HEADER">HTTP Header</Option>
              <Option value="OAUTH_TOKEN">OAuth Token</Option>
              <Option value="SMTP">SMTP</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="value"
            label="值"
            rules={[{ required: true, message: '请输入值' }]}
          >
            <Input.TextArea
              rows={3}
              placeholder="凭证值将被加密存储"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
