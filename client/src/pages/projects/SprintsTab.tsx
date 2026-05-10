import { useState, useEffect, JSX } from 'react'
import { useAuth } from '../../context/AuthContext'
import sprintService, { Sprint, SprintStats } from '../../services/sprint.service'
import { formatDate } from '../../utils/formatDate'
import { getAvatarUrl } from '../../utils/helpers'
import {
  Plus,
  Loader2,
  X,
  ChevronDown,
  ChevronRight,
  Calendar,
  Target,
  Trash2,
  Pencil,
  CheckCircle2,
  Circle,
  Clock,
  Ban,
  PlayCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Props {
  projectId: string
}

const STATUS_STYLES: Record<Sprint['status'], string> = {
  PLANNED:   'badge-gray',
  ACTIVE:    'badge-green',
  COMPLETED: 'badge-blue',
  CANCELLED: 'badge-red',
}

const STATUS_ICONS: Record<Sprint['status'], JSX.Element> = {
  PLANNED:   <Circle size={13} className="text-gray-400" />,
  ACTIVE:    <PlayCircle size={13} className="text-green-400" />,
  COMPLETED: <CheckCircle2 size={13} className="text-blue-400" />,
  CANCELLED: <Ban size={13} className="text-red-400" />,
}

const TASK_STATUS_COLORS: Record<string, string> = {
  TODO:        'bg-gray-500',
  IN_PROGRESS: 'bg-brand-500',
  IN_REVIEW:   'bg-yellow-500',
  DONE:        'bg-green-500',
  BLOCKED:     'bg-red-500',
}

const PRIORITY_BADGE: Record<string, string> = {
  LOW:      'badge-gray',
  MEDIUM:   'badge-blue',
  HIGH:     'badge-yellow',
  CRITICAL: 'badge-red',
}

const EMPTY_FORM = {
  name: '',
  goal: '',
  startDate: '',
  endDate: '',
  status: 'PLANNED' as Sprint['status'],
}

export default function SprintsTab({ projectId }: Props) {
  const { user } = useAuth()
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const [sprints, setSprints]             = useState<Sprint[]>([])
  const [stats, setStats]                 = useState<Record<string, SprintStats>>({})
  const [loading, setLoading]             = useState(true)
  const [expanded, setExpanded]           = useState<Record<string, boolean>>({})
  const [showModal, setShowModal]         = useState(false)
  const [editSprint, setEditSprint]       = useState<Sprint | null>(null)
  const [form, setForm]                   = useState(EMPTY_FORM)
  const [saving, setSaving]               = useState(false)
  const [deletingId, setDeletingId]       = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Sprint | null>(null)

  useEffect(() => { fetchSprints() }, [projectId])

  const fetchSprints = async () => {
    try {
      setLoading(true)
      const data = await sprintService.getByProject(projectId)
      setSprints(data)
      // fetch stats for each sprint in parallel
      const statsArr = await Promise.allSettled(data.map(s => sprintService.getStats(s.id)))
      const statsMap: Record<string, SprintStats> = {}
      statsArr.forEach((r, i) => {
        if (r.status === 'fulfilled') statsMap[data[i].id] = r.value
      })
      setStats(statsMap)
    } catch {
      toast.error('Failed to load sprints')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditSprint(null)
    setForm(EMPTY_FORM)
    setShowModal(true)
  }

  const openEdit = (sprint: Sprint) => {
    setEditSprint(sprint)
    setForm({
      name: sprint.name,
      goal: sprint.goal ?? '',
      startDate: sprint.startDate.slice(0, 10),
      endDate: sprint.endDate.slice(0, 10),
      status: sprint.status,
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name.trim())      { toast.error('Sprint name is required'); return }
    if (!form.startDate)        { toast.error('Start date is required'); return }
    if (!form.endDate)          { toast.error('End date is required'); return }
    if (form.endDate < form.startDate) { toast.error('End date must be after start date'); return }

    setSaving(true)
    try {
      if (editSprint) {
        await sprintService.update(editSprint.id, {
          name: form.name,
          goal: form.goal || undefined,
          status: form.status,
          startDate: form.startDate,
          endDate: form.endDate,
        })
        toast.success('Sprint updated')
      } else {
        await sprintService.create({
          projectId,
          name: form.name,
          goal: form.goal || undefined,
          startDate: form.startDate,
          endDate: form.endDate,
        })
        toast.success('Sprint created')
      }
      setShowModal(false)
      fetchSprints()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save sprint')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (sprint: Sprint) => {
    setDeletingId(sprint.id)
    try {
      await sprintService.delete(sprint.id)
      toast.success('Sprint deleted')
      setConfirmDelete(null)
      fetchSprints()
    } catch {
      toast.error('Failed to delete sprint')
    } finally {
      setDeletingId(null)
    }
  }

  const toggleExpand = (id: string) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 size={22} className="animate-spin text-brand-400" />
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="section-title">Sprints</h3>
        {isAdminOrManager && (
          <button onClick={openCreate} className="btn-primary">
            <Plus size={16} /> New Sprint
          </button>
        )}
      </div>

      {/* Empty state */}
      {sprints.length === 0 && (
        <div className="card text-center py-14 space-y-3">
          <Target size={36} className="text-gray-700 mx-auto" />
          <p className="text-gray-400 font-medium">No sprints yet</p>
          <p className="text-gray-600 text-sm">
            {isAdminOrManager
              ? 'Create your first sprint to start tracking work.'
              : 'No sprints have been created for this project.'}
          </p>
          {isAdminOrManager && (
            <button onClick={openCreate} className="btn-primary mx-auto mt-2">
              <Plus size={16} /> Create Sprint
            </button>
          )}
        </div>
      )}

      {/* Sprint list */}
      {sprints.map(sprint => {
        const s = stats[sprint.id]
        const isOpen = expanded[sprint.id]

        return (
          <div key={sprint.id} className="card overflow-hidden">
            {/* Sprint header row */}
            <div
              className="flex items-center gap-3 cursor-pointer select-none"
              onClick={() => toggleExpand(sprint.id)}
            >
              <span className="text-gray-500 transition-transform duration-200" style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>
                <ChevronRight size={16} />
              </span>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {STATUS_ICONS[sprint.status]}
                  <span className="text-gray-200 font-medium text-sm">{sprint.name}</span>
                  <span className={`badge ${STATUS_STYLES[sprint.status]}`}>
                    {sprint.status}
                  </span>
                </div>
                {sprint.goal && (
                  <p className="text-gray-600 text-xs mt-0.5 truncate">{sprint.goal}</p>
                )}
              </div>

              {/* Dates */}
              <div className="hidden sm:flex items-center gap-1 text-gray-600 text-xs flex-shrink-0">
                <Calendar size={12} />
                {formatDate(sprint.startDate)} — {formatDate(sprint.endDate)}
              </div>

              {/* Progress pill */}
              {s && (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="w-20 h-1.5 bg-surface-muted rounded-full overflow-hidden hidden sm:block">
                    <div
                      className="h-full bg-brand-500 rounded-full transition-all duration-500"
                      style={{ width: `${s.progress}%` }}
                    />
                  </div>
                  <span className="text-gray-400 text-xs w-8 text-right">{s.progress}%</span>
                </div>
              )}

              {/* Task count */}
              <span className="text-gray-600 text-xs flex-shrink-0">
                {sprint._count.tasks} task{sprint._count.tasks !== 1 ? 's' : ''}
              </span>

              {/* Actions — stop propagation so clicks don't toggle expand */}
              {isAdminOrManager && (
                <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => openEdit(sprint)}
                    className="p-1.5 text-gray-600 hover:text-gray-300 hover:bg-surface-hover rounded-lg transition-colors"
                    title="Edit sprint"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(sprint)}
                    className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Delete sprint"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>

            {/* Expanded: stats + task list */}
            {isOpen && (
              <div className="mt-4 pt-4 border-t border-surface-border space-y-4">

                {/* Stats bar */}
                {s && s.total > 0 && (
                  <div className="space-y-2">
                    <div className="flex gap-1 h-2 rounded-full overflow-hidden">
                      {s.done        > 0 && <div className="bg-green-500  transition-all" style={{ width: `${(s.done / s.total) * 100}%` }} title={`Done: ${s.done}`} />}
                      {s.inReview    > 0 && <div className="bg-yellow-500 transition-all" style={{ width: `${(s.inReview / s.total) * 100}%` }} title={`In Review: ${s.inReview}`} />}
                      {s.inProgress  > 0 && <div className="bg-brand-500  transition-all" style={{ width: `${(s.inProgress / s.total) * 100}%` }} title={`In Progress: ${s.inProgress}`} />}
                      {s.blocked     > 0 && <div className="bg-red-500    transition-all" style={{ width: `${(s.blocked / s.total) * 100}%` }} title={`Blocked: ${s.blocked}`} />}
                      {s.todo        > 0 && <div className="bg-gray-600   transition-all" style={{ width: `${(s.todo / s.total) * 100}%` }} title={`Todo: ${s.todo}`} />}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-600 flex-wrap">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" />Done {s.done}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" />Review {s.inReview}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-brand-500 inline-block" />In Progress {s.inProgress}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />Blocked {s.blocked}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-600 inline-block" />Todo {s.todo}</span>
                    </div>
                  </div>
                )}

                {/* Tasks */}
                {sprint.tasks.length === 0 ? (
                  <p className="text-gray-600 text-sm text-center py-4">No tasks in this sprint</p>
                ) : (
                  <div className="space-y-2">
                    {sprint.tasks.map(task => (
                      <div key={task.id} className="flex items-center gap-3 p-3 bg-surface-muted rounded-xl">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${TASK_STATUS_COLORS[task.status] ?? 'bg-gray-500'}`} />
                        <span className="text-gray-300 text-sm flex-1 min-w-0 truncate">{task.title}</span>
                        <span className={`badge ${PRIORITY_BADGE[task.priority] ?? 'badge-gray'} flex-shrink-0`}>
                          {task.priority}
                        </span>
                        {task.assignee && (
                          <img
                            src={getAvatarUrl(task.assignee.avatar, task.assignee.name)}
                            alt={task.assignee.name}
                            title={task.assignee.name}
                            className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}

      {/* ── Create / Edit Modal ─────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-md shadow-card animate-slide-up">
            {/* Modal header */}
            <div className="flex items-center justify-between p-5 border-b border-surface-border">
              <h3 className="text-gray-100 font-semibold">
                {editSprint ? 'Edit Sprint' : 'New Sprint'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-gray-400 text-xs mb-1.5">Sprint Name *</label>
                <input
                  className="input-field"
                  placeholder="e.g. Sprint 1 — Auth & Onboarding"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-gray-400 text-xs mb-1.5">Goal</label>
                <input
                  className="input-field"
                  placeholder="What should this sprint achieve?"
                  value={form.goal}
                  onChange={e => setForm(f => ({ ...f, goal: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 text-xs mb-1.5">Start Date *</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.startDate}
                    onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1.5">End Date *</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.endDate}
                    onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                  />
                </div>
              </div>

              {editSprint && (
                <div>
                  <label className="block text-gray-400 text-xs mb-1.5">Status</label>
                  <select
                    className="input-field"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as Sprint['status'] }))}
                  >
                    <option value="PLANNED">Planned</option>
                    <option value="ACTIVE">Active</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-3 p-5 border-t border-surface-border">
              <button
                onClick={() => setShowModal(false)}
                className="btn-secondary"
                disabled={saving}
              >
                Cancel
              </button>
              <button onClick={handleSave} className="btn-primary" disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : null}
                {editSprint ? 'Save Changes' : 'Create Sprint'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ────────────────────────────── */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-sm shadow-card animate-slide-up">
            <div className="p-5 space-y-3">
              <h3 className="text-gray-100 font-semibold">Delete Sprint</h3>
              <p className="text-gray-500 text-sm">
                Are you sure you want to delete <span className="text-gray-300 font-medium">"{confirmDelete.name}"</span>?
                All tasks will be unlinked from this sprint.
              </p>
            </div>
            <div className="flex justify-end gap-3 p-5 border-t border-surface-border">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                className="btn-danger"
                disabled={!!deletingId}
              >
                {deletingId ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}