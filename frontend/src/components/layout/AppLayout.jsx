import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import AiPanel from './AiPanel'

export default function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0d1117' }}>
      {/* Left Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      {/* Right AI Panel */}
      <AiPanel />
    </div>
  )
}
