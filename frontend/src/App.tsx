import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { WorkflowList } from './pages/WorkflowList'
import { WorkflowEditor } from './pages/WorkflowEditor'
import { ExecutionLogs } from './pages/ExecutionLogs'
import { Credentials } from './pages/Credentials'

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="workflows" element={<WorkflowList />} />
          <Route path="workflows/:id" element={<WorkflowEditor />} />
          <Route path="executions" element={<ExecutionLogs />} />
          <Route path="credentials" element={<Credentials />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
