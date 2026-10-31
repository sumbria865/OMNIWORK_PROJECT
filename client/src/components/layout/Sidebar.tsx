import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Logo from '../common/Logo'
import {
  LayoutDashboard,
  FolderKanban,
  MessageSquare,
  Clock,
  Calendar,
  Receipt,
  BarChart2,
  CreditCard,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'

type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE'
const ALL: Role[] = ['ADMIN', 'MANAGER', 'EMPLOYEE']

// Only routes that actually exist. Settings lives in the bottom group.
const sections: { title: string; items: { label: string; path: string; icon: any; roles: Role[] }[] }[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ALL },
      { label: 'Projects',  path: '/projects',  icon: FolderKanban,    roles: ALL },
      { label: 'Chat',      path: '/chat',      icon: MessageSquare,   roles: ALL },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Attendance', path: '/attendance', icon: Clock,    roles: ALL },
      { label: 'Leaves',     path: '/leaves',     icon: Calendar, roles: ALL },
      { label: 'Expenses',   path: '/expenses',   icon: Receipt,  roles: ALL },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Analytics', path: '/analytics', icon: BarChart2,  roles: ['ADMIN', 'MANAGER'] },
      { label: 'Payments',  path: '/payments',  icon: CreditCard, roles: ALL },
    ],
  },
]

export default function Sidebar() {
  const { user } = useAuth()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/')

  const renderLink = (item: { label: string; path: string; icon: any }) => {
    const Icon = item.icon
    const active = isActive(item.path)
    return (
      <Link
        key={item.path}
        to={item.path}
        title={collapsed ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
          ${collapsed ? 'justify-center' : ''}
          ${active
            ? 'bg-brand-500/10 text-brand-500 dark:text-brand-400'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'}`}
      >
        {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-brand-500" />}
        <Icon size={18} className="flex-shrink-0" />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    )
  }

  return (
    <aside
      className={`flex flex-col h-screen border-r transition-all duration-300 ease-in-out flex-shrink-0 ${collapsed ? 'w-[68px]' : 'w-60'}`}
      style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
    >
      <div
        className="flex items-center justify-center h-14 border-b flex-shrink-0 px-3"
        style={{ borderColor: 'var(--surface-border)' }}
      >
        <div className={collapsed ? '' : 'w-full'}>
          <Logo collapsed={collapsed} />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4 no-scrollbar">
        {sections.map(section => {
          const items = section.items.filter(i => user && i.roles.includes(user.role as Role))
          if (items.length === 0) return null
          return (
            <div key={section.title} className="space-y-0.5">
              {!collapsed && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-hint)' }}>
                  {section.title}
                </p>
              )}
              {items.map(renderLink)}
            </div>
          )
        })}
      </nav>

      <div className="flex-shrink-0 border-t p-2 space-y-0.5" style={{ borderColor: 'var(--surface-border)' }}>
        {renderLink({ label: 'Settings', path: '/settings', icon: Settings })}
        <button
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] ${collapsed ? 'justify-center' : ''}`}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  )
}
