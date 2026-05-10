import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { formatDate } from '../../utils/formatDate'
import { formatCurrency, getAvatarUrl } from '../../utils/helpers'
import {
  Receipt, Plus, X, Loader2, CheckCircle, Upload,
  DollarSign, Check, Ban, CreditCard, Filter, RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Expense {
  id: string
  title: string
  description: string | null
  amount: number
  category: string
  receiptUrl: string | null
  status: string
  remarks: string | null
  createdAt: string
  reimbursedAt: string | null
  user?: { id: string; name: string; email: string; avatar: string | null }
}

interface ExpenseSummary {
  total: number
  pending: number
  approved: number
  rejected: number
  reimbursed: number
  totalAmount: number
  approvedAmount: number
  reimbursedAmount: number
}

const STATUS_BADGE: Record<string, string> = {
  PENDING:    'badge-yellow',
  APPROVED:   'badge-green',
  REJECTED:   'badge-red',
  REIMBURSED: 'badge-blue',
}

const CATEGORY_BADGE: Record<string, string> = {
  TRAVEL:        'badge-blue',
  FOOD:          'badge-green',
  ACCOMMODATION: 'badge-purple',
  EQUIPMENT:     'badge-yellow',
  SOFTWARE:      'badge-red',
  TRAINING:      'badge-gray',
  OTHER:         'badge-gray',
}

export default function ExpenseForm() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const [expenses, setExpenses]     = useState<Expense[]>([])
  const [summary, setSummary]       = useState<ExpenseSummary | null>(null)
  const [isLoading, setIsLoading]   = useState(true)
  const [showModal, setShowModal]   = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [actionId, setActionId]     = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState('')

  // Remarks modal state
  const [remarksModal, setRemarksModal] = useState<{
    id: string; action: 'approve' | 'reject' | 'reimburse'
  } | null>(null)
  const [remarks, setRemarks] = useState('')
  const [actioning, setActioning] = useState(false)

  const [form, setForm] = useState({
    title: '', description: '', amount: '', category: 'TRAVEL',
  })

  useEffect(() => { fetchData() }, [filterStatus])

  // Real-time: refresh when any expense is updated via socket
  useEffect(() => {
    if (!socket) return
    const handler = () => fetchData()
    socket.on('expense_updated', handler)
    socket.on('expense_reimbursed', handler)
    return () => {
      socket.off('expense_updated', handler)
      socket.off('expense_reimbursed', handler)
    }
  }, [socket])

  const fetchData = async () => {
    try {
      setIsLoading(true)
      if (isAdminOrManager) {
        const params = filterStatus ? `?status=${filterStatus}` : ''
        const res = await api.get(`/expenses${params}`)
        setExpenses(res.data.data.expenses || [])
      } else {
        const [expensesRes, summaryRes] = await Promise.allSettled([
          api.get('/expenses/me'),
          api.get('/expenses/summary')
        ])
        if (expensesRes.status === 'fulfilled')
          setExpenses(expensesRes.value.data.data.expenses || [])
        if (summaryRes.status === 'fulfilled')
          setSummary(summaryRes.value.data.data.summary)
      }
    } catch {
      toast.error('Failed to fetch expense data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/expenses', {
        title: form.title,
        description: form.description || undefined,
        amount: parseFloat(form.amount),
        category: form.category
      })
      toast.success('Expense submitted successfully')
      setShowModal(false)
      setForm({ title: '', description: '', amount: '', category: 'TRAVEL' })
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit expense')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (expenseId: string) => {
    setActionId(expenseId)
    try {
      await api.delete(`/expenses/${expenseId}`)
      toast.success('Expense deleted')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete expense')
    } finally {
      setActionId(null)
    }
  }

  const handleAction = async () => {
    if (!remarksModal) return
    setActioning(true)
    try {
      const { id, action } = remarksModal
      if (action === 'approve') {
        await api.patch(`/expenses/${id}/approve`, { remarks })
        toast.success('Expense approved — employee notified')
      } else if (action === 'reject') {
        await api.patch(`/expenses/${id}/reject`, { remarks })
        toast.success('Expense rejected — employee notified')
      } else if (action === 'reimburse') {
        await api.patch(`/expenses/${id}/reimburse`, { remarks })
        toast.success('Expense marked as reimbursed — employee notified by email! 💸')
      }
      setRemarksModal(null)
      setRemarks('')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed')
    } finally {
      setActioning(false)
    }
  }

  const openAction = (id: string, action: 'approve' | 'reject' | 'reimburse') => {
    setRemarks('')
    setRemarksModal({ id, action })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-brand-400" />
      </div>
    )
  }

  // ── Admin / Manager view ──────────────────────────────────────────────────
  if (isAdminOrManager) {
    const pending    = expenses.filter(e => e.status === 'PENDING').length
    const approved   = expenses.filter(e => e.status === 'APPROVED').length
    const reimbursed = expenses.filter(e => e.status === 'REIMBURSED').length
    const totalPaid  = expenses
      .filter(e => e.status === 'REIMBURSED')
      .reduce((s, e) => s + e.amount, 0)

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="page-title">Expense Management</h2>
            <p className="text-gray-500 text-sm mt-1">Review, approve, and reimburse employee expenses</p>
          </div>
          <button onClick={fetchData} className="btn-secondary">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Pending Review', value: pending,    color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
            { label: 'Approved',       value: approved,   color: 'text-green-400',  bg: 'bg-green-500/10' },
            { label: 'Reimbursed',     value: reimbursed, color: 'text-blue-400',   bg: 'bg-blue-500/10' },
            { label: 'Total Paid Out', value: formatCurrency(totalPaid), color: 'text-brand-400', bg: 'bg-brand-500/10' },
          ].map((item, i) => (
            <div key={i} className="card space-y-2">
              <div className={`w-8 h-8 ${item.bg} rounded-lg flex items-center justify-center`}>
                <Receipt size={14} className={item.color} />
              </div>
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-gray-600 text-xs">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex items-center gap-3">
          <Filter size={14} className="text-gray-500" />
          {['', 'PENDING', 'APPROVED', 'REJECTED', 'REIMBURSED'].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterStatus === s
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-surface-hover'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>

        {/* Expense list */}
        <div className="card">
          <h3 className="section-title mb-4">
            {filterStatus || 'All'} Expenses
            <span className="ml-2 text-gray-600 font-normal text-sm">({expenses.length})</span>
          </h3>

          {expenses.length === 0 ? (
            <div className="text-center py-12">
              <Receipt size={32} className="text-gray-700 mx-auto mb-3" />
              <p className="text-gray-600 text-sm">No expenses found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map(expense => (
                <div key={expense.id} className="p-4 bg-surface-hover border border-surface-border rounded-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Employee avatar */}
                      {expense.user && (
                        <img
                          src={getAvatarUrl(expense.user.avatar, expense.user.name)}
                          alt={expense.user.name}
                          className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5"
                        />
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-gray-200 text-sm font-medium">{expense.title}</p>
                          <span className={`badge ${CATEGORY_BADGE[expense.category]}`}>{expense.category}</span>
                          <span className={`badge ${STATUS_BADGE[expense.status]}`}>{expense.status}</span>
                        </div>
                        {expense.user && (
                          <p className="text-gray-500 text-xs">
                            {expense.user.name} · {expense.user.email}
                          </p>
                        )}
                        {expense.description && (
                          <p className="text-gray-600 text-xs">{expense.description}</p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-gray-600">
                          <span>{formatDate(expense.createdAt)}</span>
                          {expense.reimbursedAt && (
                            <span className="text-blue-400">
                              Reimbursed {formatDate(expense.reimbursedAt)}
                            </span>
                          )}
                        </div>
                        {expense.remarks && (
                          <p className="text-gray-600 text-xs italic">"{expense.remarks}"</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-gray-100 font-bold text-sm">
                        {formatCurrency(expense.amount)}
                      </span>
                      {expense.receiptUrl && (
                        <button
                          onClick={() => window.open(expense.receiptUrl!, '_blank')}
                          className="p-1.5 text-gray-600 hover:text-brand-400 rounded-lg transition-colors"
                          title="View receipt"
                        >
                          <Upload size={14} />
                        </button>
                      )}
                      {/* Action buttons */}
                      {expense.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => openAction(expense.id, 'approve')}
                            className="flex items-center gap-1 px-2.5 py-1.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded-lg text-xs hover:bg-green-500/20 transition-colors"
                          >
                            <Check size={12} /> Approve
                          </button>
                          <button
                            onClick={() => openAction(expense.id, 'reject')}
                            className="flex items-center gap-1 px-2.5 py-1.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg text-xs hover:bg-red-500/20 transition-colors"
                          >
                            <Ban size={12} /> Reject
                          </button>
                        </>
                      )}
                      {expense.status === 'APPROVED' && (
                        <button
                          onClick={() => openAction(expense.id, 'reimburse')}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded-lg text-xs hover:bg-brand-500/20 transition-colors font-medium"
                        >
                          <CreditCard size={12} /> Pay / Reimburse
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action modal (approve / reject / reimburse) */}
        {remarksModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-sm shadow-card animate-slide-up">
              <div className="flex items-center justify-between p-5 border-b border-surface-border">
                <h3 className="text-gray-100 font-semibold capitalize">
                  {remarksModal.action === 'reimburse' ? '💸 Mark as Reimbursed' : remarksModal.action + ' Expense'}
                </h3>
                <button onClick={() => setRemarksModal(null)} className="p-1.5 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg">
                  <X size={16} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                {remarksModal.action === 'reimburse' && (
                  <div className="p-3 bg-brand-500/5 border border-brand-500/20 rounded-xl">
                    <p className="text-brand-400 text-xs">
                      ✓ The employee will receive an email notification confirming payment.
                      The expense status will update to <strong>REIMBURSED</strong> on their dashboard immediately.
                    </p>
                  </div>
                )}
                <div>
                  <label className="block text-gray-400 text-xs mb-1.5">
                    {remarksModal.action === 'reject' ? 'Reason for rejection' : 'Remarks (optional)'}
                  </label>
                  <textarea
                    rows={3}
                    className="input-field resize-none"
                    placeholder={
                      remarksModal.action === 'reimburse'
                        ? 'e.g. Paid via NEFT on 10 May 2026'
                        : remarksModal.action === 'reject'
                        ? 'Reason for rejection...'
                        : 'Optional remarks...'
                    }
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 p-5 border-t border-surface-border">
                <button onClick={() => setRemarksModal(null)} className="btn-secondary" disabled={actioning}>
                  Cancel
                </button>
                <button
                  onClick={handleAction}
                  disabled={actioning || (remarksModal.action === 'reject' && !remarks.trim())}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors disabled:opacity-50 ${
                    remarksModal.action === 'approve'
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20'
                      : remarksModal.action === 'reject'
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20'
                      : 'bg-brand-500/10 text-brand-400 border border-brand-500/20 hover:bg-brand-500/20'
                  }`}
                >
                  {actioning ? <Loader2 size={14} className="animate-spin" /> : null}
                  {remarksModal.action === 'approve'   ? 'Approve' :
                   remarksModal.action === 'reject'    ? 'Reject'  : 'Confirm Payment'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── Employee view ─────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">Expenses</h2>
          <p className="text-gray-500 text-sm mt-1">Submit and track expense reimbursements</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus size={16} /> New Expense
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Submitted', value: summary.total,      color: 'text-gray-300',  bg: 'bg-surface-muted' },
            { label: 'Pending',         value: summary.pending,    color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
            { label: 'Approved',        value: summary.approved,   color: 'text-green-400',  bg: 'bg-green-500/10' },
            { label: 'Reimbursed',      value: summary.reimbursed, color: 'text-blue-400',   bg: 'bg-blue-500/10' },
          ].map((item, i) => (
            <div key={i} className="card space-y-2">
              <div className={`w-8 h-8 ${item.bg} rounded-lg flex items-center justify-center`}>
                <Receipt size={14} className={item.color} />
              </div>
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-gray-600 text-xs">{item.label}</p>
            </div>
          ))}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-brand-500/10 rounded-xl">
              <DollarSign size={20} className="text-brand-400" />
            </div>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wider">Total Submitted</p>
              <p className="text-2xl font-bold text-gray-100 mt-1">{formatCurrency(summary.totalAmount)}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-green-500/10 rounded-xl">
              <CheckCircle size={20} className="text-green-400" />
            </div>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wider">Approved Amount</p>
              <p className="text-2xl font-bold text-green-400 mt-1">{formatCurrency(summary.approvedAmount)}</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="p-3 bg-blue-500/10 rounded-xl">
              <CreditCard size={20} className="text-blue-400" />
            </div>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wider">Amount Received</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">{formatCurrency(summary.reimbursedAmount || 0)}</p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h3 className="section-title">My Expenses</h3>
          <Receipt size={16} className="text-gray-600" />
        </div>

        {expenses.length === 0 ? (
          <div className="text-center py-12">
            <Receipt size={32} className="text-gray-700 mx-auto mb-3" />
            <p className="text-gray-600 text-sm">No expenses submitted yet</p>
            <button onClick={() => setShowModal(true)} className="btn-primary mt-4 mx-auto">
              <Plus size={16} /> Submit Expense
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.map(expense => (
              <div key={expense.id} className={`
                flex items-center justify-between p-4 border rounded-xl transition-all
                ${expense.status === 'REIMBURSED'
                  ? 'bg-blue-500/5 border-blue-500/20'
                  : 'bg-surface-hover border-surface-border hover:border-surface-muted'}
              `}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    expense.status === 'REIMBURSED' ? 'bg-blue-500/10' : 'bg-brand-500/10'
                  }`}>
                    {expense.status === 'REIMBURSED'
                      ? <CreditCard size={16} className="text-blue-400" />
                      : <Receipt size={16} className="text-brand-400" />
                    }
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-gray-200 text-sm font-medium">{expense.title}</p>
                      <span className={`badge ${CATEGORY_BADGE[expense.category]}`}>{expense.category}</span>
                    </div>
                    {expense.description && (
                      <p className="text-gray-500 text-xs line-clamp-1">{expense.description}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <span>{formatDate(expense.createdAt)}</span>
                      {expense.reimbursedAt && (
                        <span className="text-blue-400">· Paid {formatDate(expense.reimbursedAt)}</span>
                      )}
                    </div>
                    {expense.remarks && (
                      <p className="text-gray-600 text-xs italic">"{expense.remarks}"</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-gray-100 font-semibold text-sm">{formatCurrency(expense.amount)}</span>
                  <span className={`badge ${STATUS_BADGE[expense.status]}`}>{expense.status}</span>
                  {expense.receiptUrl && (
                    <button
                      onClick={() => window.open(expense.receiptUrl!, '_blank')}
                      className="p-1.5 text-gray-600 hover:text-brand-400 rounded-lg transition-colors"
                      title="View receipt"
                    >
                      <Upload size={14} />
                    </button>
                  )}
                  {expense.status === 'PENDING' && (
                    <button
                      onClick={() => handleDelete(expense.id)}
                      disabled={actionId === expense.id}
                      className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      {actionId === expense.id
                        ? <Loader2 size={14} className="animate-spin" />
                        : <X size={14} />}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit expense modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-md shadow-card animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-surface-border">
              <div>
                <h3 className="text-gray-100 font-semibold">Submit Expense</h3>
                <p className="text-gray-600 text-xs mt-1">Add a new expense reimbursement request</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg transition-colors">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="label">Title</label>
                <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Flight to Delhi" required className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="label">Amount (INR)</label>
                  <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0.00" required min="1" step="0.01" className="input-field" />
                </div>
                <div className="space-y-2">
                  <label className="label">Category</label>
                  <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field">
                    <option value="TRAVEL">Travel</option>
                    <option value="FOOD">Food</option>
                    <option value="ACCOMMODATION">Accommodation</option>
                    <option value="EQUIPMENT">Equipment</option>
                    <option value="SOFTWARE">Software</option>
                    <option value="TRAINING">Training</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="label">Description (optional)</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Additional details" rows={2} className="input-field resize-none" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  {submitting ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}