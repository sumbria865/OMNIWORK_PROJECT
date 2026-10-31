import { Link } from 'react-router-dom'

interface LogoProps {
  collapsed?: boolean
  to?: string
}

export default function Logo({ collapsed = false, to = '/dashboard' }: LogoProps) {
  return (
    <Link to={to} className="flex items-center gap-2.5 select-none" aria-label="OmniWork home">
      <span
        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
        style={{ background: 'linear-gradient(135deg, #635bff 0%, #00c3a0 100%)' }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" fill="#fff" stroke="none" />
        </svg>
      </span>
      {!collapsed && (
        <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Omni<span className="text-brand-500">Work</span>
        </span>
      )}
    </Link>
  )
}
