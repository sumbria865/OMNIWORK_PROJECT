import { useState, useEffect, JSX, useCallback } from 'react'
import api from '../../services/api'
import { formatDate } from '../../utils/formatDate'
import { useAuth } from '../../context/AuthContext'
import {
  Calendar, Plus, X, Loader2, CheckCircle, XCircle, Clock,
  AlertCircle, Brain, ThumbsUp, ThumbsDown, AlertTriangle,
  TrendingUp, Ban, Users, MessageSquare, Search, Filter,
  ChevronDown, ChevronUp, Check, RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Leave {
  id: string
  leaveType: string
  startDate: string
  endDate: string
  totalDays: number
  reason: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  remarks: string | null
  createdAt: string
  employee?: {
    id: string
    department?: string
    user?: { id: string; name: string; email: string; avatar?: string }
  }
}

interface LeaveBalance {
  [key: string]: { allocated: number; used: number; remaining: number }
}

interface MLSuggestion {
  suggestion_label: string
  suggestion_color: string
  confidence_pct: number
  recommendation: string
  conditions: string[]
  team_availability: number
  all_probabilities: Record<string, number>
}

// ─── Meta ─────────────────────────────────────────────────────────────────────

const STATUS_META: Record<string, { badge: string; icon: JSX.Element; dot: string; label: string }> = {
  PENDING:   { badge: 'badge-yellow', icon: <Clock size={11} />,       dot: '#f59e0b', label: 'Pending'   },
  APPROVED:  { badge: 'badge-green',  icon: <CheckCircle size={11} />, dot: '#10b981', label: 'Approved'  },
  REJECTED:  { badge: 'badge-red',    icon: <XCircle size={11} />,     dot: '#ef4444', label: 'Rejected'  },
  CANCELLED: { badge: 'badge-gray',   icon: <AlertCircle size={11} />, dot: '#6b7280', label: 'Cancelled' },
}

const TYPE_META: Record<string, { badge: string; dot: string }> = {
  CASUAL:    { badge: 'badge-blue',   dot: '#3b82f6' },
  SICK:      { badge: 'badge-red',    dot: '#ef4444' },
  EARNED:    { badge: 'badge-green',  dot: '#10b981' },
  MATERNITY: { badge: 'badge-purple', dot: '#8b5cf6' },
  PATERNITY: { badge: 'badge-purple', dot: '#8b5cf6' },
  UNPAID:    { badge: 'badge-gray',   dot: '#6b7280' },
}

const BALANCE_ACCENT: Record<string, { bg: string; bar: string; text: string }> = {
  CASUAL:    { bg: 'bg-blue-500/10',   bar: 'bg-blue-500',   text: 'text-blue-400'   },
  SICK:      { bg: 'bg-red-500/10',    bar: 'bg-red-500',    text: 'text-red-400'    },
  EARNED:    { bg: 'bg-green-500/10',  bar: 'bg-green-500',  text: 'text-green-400'  },
  MATERNITY: { bg: 'bg-purple-500/10', bar: 'bg-purple-500', text: 'text-purple-400' },
  PATERNITY: { bg: 'bg-purple-500/10', bar: 'bg-purple-500', text: 'text-purple-400' },
  UNPAID:    { bg: 'bg-gray-500/10',   bar: 'bg-gray-500',   text: 'text-gray-400'   },
}

// ─── Admin Leave Row ──────────────────────────────────────────────────────────

function AdminLeaveRow({ leave, onRefresh }: { leave: Leave; onRefresh: () => void }) {
  const [expanded,   setExpanded]   = useState(false)
  const [remarks,    setRemarks]    = useState('')
  const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null)

  const statusMeta = STATUS_META[leave.status]
  const typeMeta   = TYPE_META[leave.leaveType] ?? TYPE_META.CASUAL

  const name     = leave.employee?.user?.name ?? 'Unknown'
  const email    = leave.employee?.user?.email ?? ''
  const dept     = leave.employee?.department ?? ''
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const handleApprove = async () => {
    setActionLoading('approve')
    try {
      await api.patch(`/leaves/${leave.id}/approve`, { remarks: remarks.trim() || undefined })
      toast.success(`✓ Leave approved for ${name}`)
      await onRefresh()
      setExpanded(false)
      setRemarks('')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to approve')
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!remarks.trim()) {
      toast.error('Rejection reason is required')
      return
    }
    setActionLoading('reject')
    try {
      await api.patch(`/leaves/${leave.id}/reject`, { remarks: remarks.trim() })
      toast.success(`Leave rejected for ${name}`)
      await onRefresh()
      setExpanded(false)
      setRemarks('')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to reject')
    } finally {
      setActionLoading(null)
    }
  }

  const isPending = leave.status === 'PENDING'

  return (
    <div className={`rounded-xl border overflow-hidden transition-all ${
      isPending
        ? 'border-yellow-500/25 bg-yellow-500/5'
        : 'border-surface-border bg-surface-hover'
    }`}>
      {/* ── Main row ── */}
      <div className="flex items-center gap-3 p-4">

        {/* Avatar */}
        <div className="w-9 h-9 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0 border border-brand-500/30">
          <span className="text-brand-400 text-xs font-bold">{initials}</span>
        </div>

        {/* Employee info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-gray-200 text-sm font-semibold">{name}</span>
            {dept && <span className="text-gray-600 text-xs">&middot; {dept}</span>}
          </div>
          <p className="text-gray-600 text-xs truncate">{email}</p>
        </div>

        {/* Type + days */}
        <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
          <span className="w-2 h-2 rounded-full" style={{ background: typeMeta.dot }} />
          <span className="text-gray-400 text-xs font-medium">{leave.leaveType}</span>
          <span className="text-gray-600 text-xs">&middot; {leave.totalDays}d</span>
        </div>

        {/* Dates */}
        <div className="hidden md:block text-right flex-shrink-0">
          <p className="text-gray-400 text-xs">{formatDate(leave.startDate)}</p>
          <p className="text-gray-600 text-xs">&ndash; {formatDate(leave.endDate)}</p>
        </div>

        {/* Status */}
        <span className={`badge ${statusMeta.badge} flex items-center gap-1 flex-shrink-0`}>
          {statusMeta.icon}
          {statusMeta.label}
        </span>

        {/* Action buttons — only PENDING */}
        {isPending && (
          <div className="flex items-center gap-1 flex-shrink-0">
            {/* Quick approve button */}
            <button
              onClick={handleApprove}
              disabled={actionLoading !== null}
              title="Approve"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-medium hover:bg-green-500/20 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'approve'
                ? <Loader2 size={12} className="animate-spin" />
                : <Check size={12} />
              }
              <span className="hidden sm:inline">Approve</span>
            </button>

            {/* Expand for remarks / reject */}
            <button
              onClick={() => setExpanded(e => !e)}
              title="Add remarks or reject"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium hover:bg-red-500/20 transition-colors"
            >
              <XCircle size={12} />
              <span className="hidden sm:inline">Reject</span>
              {expanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
            </button>
          </div>
        )}
      </div>

      {/* ── Expanded panel (remarks + actions) ── */}
      {isPending && expanded && (
        <div className="border-t border-surface-border px-4 pb-4 pt-3 space-y-3">

          {/* Reason */}
          <div className="p-3 bg-surface rounded-lg border border-surface-border">
            <p className="text-gray-600 text-xs font-medium mb-1.5">Employee&apos;s reason:</p>
            <p className="text-gray-300 text-sm">{leave.reason}</p>
          </div>

          {/* Remarks input */}
          <div className="space-y-1.5">
            <label className="text-gray-500 text-xs flex items-center gap-1.5 font-medium">
              <MessageSquare size={11} />
              Your remarks
              <span className="text-red-400 font-normal">(required for rejection)</span>
            </label>
            <textarea
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="Write a note for the employee — e.g. 'Approved, enjoy your time off' or 'Rejected due to project deadline'"
              rows={2}
              className="input-field resize-none text-sm"
            />
          </div>

          {/* Confirm buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleApprove}
              disabled={actionLoading !== null}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-sm font-semibold hover:bg-green-500/20 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'approve'
                ? <Loader2 size={14} className="animate-spin" />
                : <ThumbsUp size={14} />
              }
              Confirm Approve
            </button>
            <button
              onClick={handleReject}
              disabled={actionLoading !== null}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold hover:bg-red-500/20 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'reject'
                ? <Loader2 size={14} className="animate-spin" />
                : <ThumbsDown size={14} />
              }
              Confirm Reject
            </button>
          </div>
        </div>
      )}

      {/* ── Show manager remarks on actioned leaves ── */}
      {!isPending && leave.remarks && (
        <div className="border-t border-surface-border px-4 py-2.5 flex items-start gap-2">
          <MessageSquare size={11} className="text-gray-600 mt-0.5 flex-shrink-0" />
          <p className="text-gray-500 text-xs italic">&ldquo;{leave.remarks}&rdquo;</p>
        </div>
      )}
    </div>
  )
}

// ─── Admin Panel ──────────────────────────────────────────────────────────────

function AdminPanel() {
  const [allLeaves,    setAllLeaves]    = useState<Leave[]>([])
  const [isLoading,    setIsLoading]    = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('PENDING')
  const [filterType,   setFilterType]   = useState<string>('ALL')
  const [search,       setSearch]       = useState('')

  const fetchAll = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await api.get('/leaves')
      setAllLeaves(res.data?.data?.leaves ?? [])
    } catch {
      toast.error('Failed to fetch leave requests')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const counts = {
    ALL:       allLeaves.length,
    PENDING:   allLeaves.filter(l => l.status === 'PENDING').length,
    APPROVED:  allLeaves.filter(l => l.status === 'APPROVED').length,
    REJECTED:  allLeaves.filter(l => l.status === 'REJECTED').length,
    CANCELLED: allLeaves.filter(l => l.status === 'CANCELLED').length,
  }

  const filtered = allLeaves
    .filter(l => filterStatus === 'ALL' || l.status === filterStatus)
    .filter(l => filterType   === 'ALL' || l.leaveType === filterType)
    .filter(l => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        (l.employee?.user?.name?.toLowerCase() ?? '').includes(q) ||
        (l.employee?.user?.email?.toLowerCase() ?? '').includes(q) ||
        l.leaveType.toLowerCase().includes(q)
      )
    })

  return (
    <div className="space-y-4">

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {([
          { key: 'ALL',       label: 'Total',     color: 'text-gray-300',   bg: 'bg-surface-hover'  },
          { key: 'PENDING',   label: 'Pending',   color: 'text-yellow-400', bg: 'bg-yellow-500/10'  },
          { key: 'APPROVED',  label: 'Approved',  color: 'text-green-400',  bg: 'bg-green-500/10'   },
          { key: 'REJECTED',  label: 'Rejected',  color: 'text-red-400',    bg: 'bg-red-500/10'     },
          { key: 'CANCELLED', label: 'Cancelled', color: 'text-gray-400',   bg: 'bg-gray-500/10'    },
        ] as const).map(s => (
          <button
            key={s.key}
            onClick={() => setFilterStatus(s.key)}
            className={`card text-left transition-all hover:border-surface-muted ${
              filterStatus === s.key ? 'border-brand-500/50 bg-brand-500/5' : ''
            }`}
          >
            <p className={`text-2xl font-bold ${s.color}`}>{counts[s.key]}</p>
            <p className="text-gray-600 text-xs mt-1">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Table card */}
      <div className="card space-y-4">

        {/* Search + filters row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email or leave type..."
              className="input-field pl-9 text-sm w-full"
            />
          </div>

          {/* Leave type filter */}
          <div className="flex items-center gap-2">
            <Filter size={13} className="text-gray-600 flex-shrink-0" />
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="input-field text-sm py-1.5"
            >
              <option value="ALL">All Types</option>
              {['CASUAL','SICK','EARNED','MATERNITY','PATERNITY','UNPAID'].map(t => (
                <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
              ))}
            </select>
          </div>

          <button
            onClick={fetchAll}
            className="p-2 text-gray-500 hover:text-gray-300 hover:bg-surface-muted rounded-lg transition-colors flex-shrink-0"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap gap-2 pb-3 border-b border-surface-border">
          {(['ALL','PENDING','APPROVED','REJECTED','CANCELLED'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                filterStatus === f
                  ? 'bg-brand-500/20 border-brand-500/50 text-brand-400'
                  : 'border-surface-border text-gray-500 hover:border-surface-muted hover:text-gray-400'
              }`}
            >
              {f === 'ALL' ? `All (${counts.ALL})` : `${f.charAt(0)+f.slice(1).toLowerCase()} (${counts[f]})`}
            </button>
          ))}
        </div>

        {/* Column headers */}
        <div className="hidden md:grid grid-cols-[1fr_120px_160px_100px_200px] gap-4 px-4 text-gray-600 text-xs uppercase tracking-wider font-medium">
          <span>Employee</span>
          <span>Type</span>
          <span>Duration</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-surface-hover rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Users size={36} className="text-gray-700 mx-auto mb-3" />
            <p className="text-gray-400 text-sm font-medium">
              {filterStatus === 'PENDING' ? 'No pending leave requests 🎉' : 'No leave requests found'}
            </p>
            {search && (
              <button onClick={() => setSearch('')} className="text-brand-400 text-xs mt-2 hover:underline">
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(leave => (
              <AdminLeaveRow key={leave.id} leave={leave} onRefresh={fetchAll} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function LeaveRequest() {
  const { user } = useAuth()
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const [activeTab,     setActiveTab]     = useState<'my' | 'admin'>('my')
  const [leaves,        setLeaves]        = useState<Leave[]>([])
  const [balance,       setBalance]       = useState<LeaveBalance | null>(null)
  const [isLoading,     setIsLoading]     = useState(true)
  const [showModal,     setShowModal]     = useState(false)
  const [submitting,    setSubmitting]    = useState(false)
  const [mlSuggestion,  setMlSuggestion]  = useState<MLSuggestion | null>(null)
  const [activeFilter,  setActiveFilter]  = useState<string>('ALL')
  const [form, setForm] = useState({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' })

  useEffect(() => { fetchMyData() }, [])
  useEffect(() => { if (!showModal) setMlSuggestion(null) }, [showModal])

  const fetchMyData = async () => {
    try {
      setIsLoading(true)
      const [lRes, bRes] = await Promise.all([
        api.get('/leaves/me').catch(() => null),
        api.get('/leaves/balance').catch(() => null),
      ])
      if (lRes?.data?.data?.leaves)   setLeaves(lRes.data.data.leaves)
      if (bRes?.data?.data?.balance)  setBalance(bRes.data.data.balance)
    } catch {
      toast.error('Failed to fetch leave data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await api.post('/leaves', form)
      if (res.data.data.leave?.mlSuggestion) {
        setMlSuggestion(res.data.data.leave.mlSuggestion)
      } else {
        toast.success('Leave request submitted!')
        setShowModal(false)
        setForm({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' })
      }
      fetchMyData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (id: string) => {
    try {
      await api.patch(`/leaves/${id}/cancel`)
      toast.success('Leave cancelled')
      fetchMyData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to cancel')
    }
  }

  const handleCloseMl = () => {
    setMlSuggestion(null)
    setShowModal(false)
    setForm({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' })
    toast.success('Leave request submitted!')
  }

  const getSuggestionIcon = (label: string) => {
    if (label === 'Approve') return <ThumbsUp size={16} />
    if (label === 'Reject')  return <ThumbsDown size={16} />
    return <AlertTriangle size={16} />
  }

  const getDays = (s: string, e: string) => {
    if (!s || !e) return 0
    return Math.round((new Date(e).getTime() - new Date(s).getTime()) / 86400000) + 1
  }

  const counts = {
    PENDING:   leaves.filter(l => l.status === 'PENDING').length,
    APPROVED:  leaves.filter(l => l.status === 'APPROVED').length,
    REJECTED:  leaves.filter(l => l.status === 'REJECTED').length,
    CANCELLED: leaves.filter(l => l.status === 'CANCELLED').length,
  }

  // How many team pending leaves — shown on admin tab badge
  const [adminPendingCount, setAdminPendingCount] = useState(0)
  useEffect(() => {
    if (!isAdminOrManager) return
    api.get('/leaves?status=PENDING').then(res => {
      setAdminPendingCount(res.data?.data?.meta?.total ?? res.data?.data?.leaves?.length ?? 0)
    }).catch(() => {})
  }, [isAdminOrManager])

  const filteredLeaves = activeFilter === 'ALL'
    ? leaves
    : leaves.filter(l => l.status === activeFilter)

  const totalDaysUsed = leaves
    .filter(l => l.status === 'APPROVED')
    .reduce((acc, l) => acc + l.totalDays, 0)

  if (isLoading && activeTab === 'my') {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-brand-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="page-title">Leave Management</h2>
          <p className="text-gray-500 text-sm mt-1">
            {activeTab === 'my'
              ? 'Track and manage your time-off requests'
              : 'Review and action all employee leave requests'}
          </p>
        </div>
        {activeTab === 'my' && (
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus size={16} /> Request Leave
          </button>
        )}
      </div>

      {/* ── Tabs — Admin/Manager only ───────────────────────────── */}
      {isAdminOrManager && (
        <div className="flex gap-1 p-1 bg-surface border border-surface-border rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('my')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'my'
                ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Calendar size={14} />
            My Leaves
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'admin'
                ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Users size={14} />
            All Requests
            {adminPendingCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-yellow-500 text-black text-xs font-bold rounded-full leading-none">
                {adminPendingCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* ADMIN PANEL                                               */}
      {/* ══════════════════════════════════════════════════════════ */}
      {activeTab === 'admin' && isAdminOrManager && <AdminPanel />}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* EMPLOYEE VIEW                                             */}
      {/* ══════════════════════════════════════════════════════════ */}
      {activeTab === 'my' && (
        <>
          {/* Quick stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Pending',   value: counts.PENDING,   icon: <Clock size={16} className="text-yellow-400" />,     bg: 'bg-yellow-500/10', val: 'text-yellow-400', filter: 'PENDING'  },
              { label: 'Approved',  value: counts.APPROVED,  icon: <CheckCircle size={16} className="text-green-400" />, bg: 'bg-green-500/10',  val: 'text-green-400',  filter: 'APPROVED' },
              { label: 'Rejected',  value: counts.REJECTED,  icon: <XCircle size={16} className="text-red-400" />,       bg: 'bg-red-500/10',    val: 'text-red-400',    filter: 'REJECTED' },
              { label: 'Days Used', value: totalDaysUsed,    icon: <TrendingUp size={16} className="text-brand-400" />,  bg: 'bg-brand-500/10',  val: 'text-brand-400',  filter: null       },
            ].map(s => (
              <button
                key={s.label}
                onClick={() => s.filter && setActiveFilter(p => p === s.filter ? 'ALL' : s.filter!)}
                className={`card text-left transition-all hover:border-surface-muted ${
                  s.filter && activeFilter === s.filter ? 'border-brand-500/50 bg-brand-500/5' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-lg ${s.bg}`}>{s.icon}</div>
                  {s.filter && activeFilter === s.filter && (
                    <span className="text-xs text-brand-400 font-medium">active</span>
                  )}
                </div>
                <p className={`text-2xl font-bold ${s.val}`}>{s.value}</p>
                <p className="text-gray-600 text-xs mt-1">{s.label}</p>
              </button>
            ))}
          </div>

          {/* Leave Balance */}
          {balance && (
            <div className="card">
              <div className="flex items-center justify-between mb-5">
                <h3 className="section-title">Leave Balance</h3>
                <span className="text-xs text-gray-600">Remaining / Allocated</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {Object.entries(balance).map(([type, data]) => {
                  const accent = BALANCE_ACCENT[type] ?? { bg: 'bg-brand-500/10', bar: 'bg-brand-500', text: 'text-brand-400' }
                  const pct = data.allocated > 0 ? (data.remaining / data.allocated) * 100 : 0
                  return (
                    <div key={type} className={`rounded-xl p-4 ${accent.bg} space-y-3 border border-surface-border`}>
                      <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider capitalize">
                        {type.toLowerCase()}
                      </p>
                      <div className="flex items-baseline gap-1">
                        <span className={`text-2xl font-bold ${accent.text}`}>{data.remaining}</span>
                        <span className="text-gray-600 text-xs">/ {data.allocated}</span>
                      </div>
                      <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                        <div className={`h-full ${accent.bar} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-gray-600 text-xs">{data.used} used</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* My Leave Requests */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title">My Leave Requests</h3>
              <div className="flex items-center gap-2">
                <button onClick={fetchMyData} className="p-1.5 text-gray-600 hover:text-gray-400 hover:bg-surface-muted rounded-lg transition-colors" title="Refresh">
                  <RefreshCw size={13} />
                </button>
                <span className="text-gray-600 text-xs">{leaves.length} total</span>
              </div>
            </div>

            {/* Filter pills */}
            {leaves.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b border-surface-border">
                {(['ALL','PENDING','APPROVED','REJECTED','CANCELLED'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                      activeFilter === f
                        ? 'bg-brand-500/20 border-brand-500/50 text-brand-400'
                        : 'border-surface-border text-gray-500 hover:border-surface-muted hover:text-gray-400'
                    }`}
                  >
                    {f === 'ALL'
                      ? `All (${leaves.length})`
                      : `${f.charAt(0)+f.slice(1).toLowerCase()} (${counts[f as keyof typeof counts] ?? 0})`
                    }
                  </button>
                ))}
              </div>
            )}

            {filteredLeaves.length === 0 ? (
              <div className="text-center py-12">
                <Calendar size={32} className="text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm font-medium">
                  {activeFilter === 'ALL' ? 'No leave requests yet' : `No ${activeFilter.toLowerCase()} leaves`}
                </p>
                {activeFilter === 'ALL' && (
                  <button onClick={() => setShowModal(true)} className="btn-primary mt-4 mx-auto">
                    <Plus size={16} /> Request Leave
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredLeaves.map(leave => {
                  const sm = STATUS_META[leave.status] ?? STATUS_META.PENDING
                  const tm = TYPE_META[leave.leaveType] ?? TYPE_META.CASUAL
                  return (
                    <div
                      key={leave.id}
                      className={`flex items-center justify-between p-4 border rounded-xl transition-all ${
                        leave.status === 'APPROVED' ? 'border-green-500/20 bg-green-500/5' :
                        leave.status === 'REJECTED' ? 'border-red-500/20 bg-red-500/5' :
                        leave.status === 'PENDING'  ? 'border-yellow-500/20 bg-yellow-500/5' :
                        'border-surface-border bg-surface-hover'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {/* Icon + type dot */}
                        <div className="relative flex-shrink-0">
                          <div className="w-10 h-10 bg-surface-muted rounded-xl flex items-center justify-center">
                            <Calendar size={16} className="text-gray-500" />
                          </div>
                          <span
                            className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-surface"
                            style={{ background: tm.dot }}
                          />
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`badge ${tm.badge}`}>{leave.leaveType}</span>
                            <span className="text-gray-300 text-sm font-semibold">
                              {leave.totalDays} {leave.totalDays === 1 ? 'day' : 'days'}
                            </span>
                          </div>
                          <p className="text-gray-500 text-xs">
                            {formatDate(leave.startDate)} &ndash; {formatDate(leave.endDate)}
                          </p>
                          <p className="text-gray-600 text-xs line-clamp-1">{leave.reason}</p>

                          {/* Manager remarks shown to employee */}
                          {leave.remarks && (
                            <div className={`flex items-start gap-1.5 text-xs px-2 py-1.5 rounded-lg border ${
                              leave.status === 'APPROVED'
                                ? 'bg-green-500/10 border-green-500/20 text-green-400'
                                : leave.status === 'REJECTED'
                                  ? 'bg-red-500/10 border-red-500/20 text-red-400'
                                  : 'bg-surface border-surface-border text-gray-500'
                            }`}>
                              <MessageSquare size={10} className="flex-shrink-0 mt-0.5" />
                              <span className="italic">&ldquo;{leave.remarks}&rdquo;</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right side: status + cancel */}
                      <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                        <span className={`badge ${sm.badge} flex items-center gap-1`}>
                          {sm.icon} {sm.label}
                        </span>
                        {leave.status === 'PENDING' && (
                          <button
                            onClick={() => handleCancel(leave.id)}
                            className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Cancel this request"
                          >
                            <Ban size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Apply Leave Modal ───────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-md shadow-card animate-slide-up">

            <div className="flex items-center justify-between p-6 border-b border-surface-border">
              <div>
                <h3 className="text-gray-100 font-semibold">Request Leave</h3>
                <p className="text-gray-600 text-xs mt-1">Submit a new leave request</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* ML Suggestion screen */}
            {mlSuggestion ? (
              <div className="p-6 space-y-4">
                <div className="rounded-xl border p-4 space-y-3" style={{ backgroundColor: `${mlSuggestion.suggestion_color}12`, borderColor: `${mlSuggestion.suggestion_color}50` }}>
                  <div className="flex items-center gap-2">
                    <Brain size={18} style={{ color: mlSuggestion.suggestion_color }} />
                    <span className="text-sm font-semibold text-gray-200">AI Approval Prediction</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span style={{ color: mlSuggestion.suggestion_color }}>{getSuggestionIcon(mlSuggestion.suggestion_label)}</span>
                      <span className="text-lg font-bold" style={{ color: mlSuggestion.suggestion_color }}>{mlSuggestion.suggestion_label}</span>
                    </div>
                    <span className="text-sm text-gray-400">{mlSuggestion.confidence_pct.toFixed(0)}% confidence</span>
                  </div>
                  <div className="space-y-2">
                    {Object.entries(mlSuggestion.all_probabilities).map(([label, pct]) => (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">{label}</span>
                          <span className="text-gray-400">{pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: mlSuggestion.suggestion_color, opacity: label === mlSuggestion.suggestion_label ? 1 : 0.35 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Team availability</span>
                    <span className="text-gray-300 font-medium">{mlSuggestion.team_availability.toFixed(0)}%</span>
                  </div>
                  <p className="text-xs text-gray-400">{mlSuggestion.recommendation}</p>
                  {mlSuggestion.conditions.length > 0 && mlSuggestion.conditions[0] !== 'No conditions – proceed with approval' && (
                    <div className="space-y-1">
                      <p className="text-xs text-gray-500 font-medium">Conditions:</p>
                      {mlSuggestion.conditions.map((c, i) => <p key={i} className="text-xs text-gray-400">&bull; {c}</p>)}
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-600 text-center">Your request is submitted. AI prediction only — manager makes the final call.</p>
                <button onClick={handleCloseMl} className="btn-primary w-full justify-center">Got it, close</button>
              </div>

            ) : (
              /* Normal form */
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Leave type selector */}
                <div className="space-y-2">
                  <label className="label">Leave type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['CASUAL','SICK','EARNED','MATERNITY','PATERNITY','UNPAID'] as const).map(t => {
                      const m = TYPE_META[t]
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, leaveType: t }))}
                          className={`px-2 py-2.5 rounded-xl border text-xs font-medium transition-all flex items-center gap-1.5 ${
                            form.leaveType === t
                              ? 'border-brand-500/60 bg-brand-500/10 text-brand-400'
                              : 'border-surface-border text-gray-500 hover:border-surface-muted hover:text-gray-400'
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.dot }} />
                          {t.charAt(0)+t.slice(1).toLowerCase()}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="label">Start date</label>
                    <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} required className="input-field" min={new Date().toISOString().split('T')[0]} />
                  </div>
                  <div className="space-y-2">
                    <label className="label">End date</label>
                    <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} required className="input-field" min={form.startDate || new Date().toISOString().split('T')[0]} />
                  </div>
                </div>

                {/* Live day counter */}
                {form.startDate && form.endDate && getDays(form.startDate, form.endDate) > 0 && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-brand-500/5 border border-brand-500/20 rounded-lg">
                    <Calendar size={13} className="text-brand-400" />
                    <span className="text-xs text-brand-300 font-medium">
                      {getDays(form.startDate, form.endDate)} day{getDays(form.startDate, form.endDate) > 1 ? 's' : ''} requested
                    </span>
                  </div>
                )}

                {/* Reason */}
                <div className="space-y-2">
                  <label className="label">Reason</label>
                  <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="Briefly explain the reason for leave (min 10 characters)" required rows={3} className="input-field resize-none" minLength={10} />
                </div>

                {/* AI hint */}
                <div className="flex items-center gap-2 p-3 bg-brand-500/5 border border-brand-500/20 rounded-lg">
                  <Brain size={14} className="text-brand-400 flex-shrink-0" />
                  <p className="text-xs text-gray-500">AI will predict approval likelihood when you submit</p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                    {submitting ? 'Analysing...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

