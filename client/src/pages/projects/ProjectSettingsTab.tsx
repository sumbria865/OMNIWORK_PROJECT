import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import {
  Save,
  Loader2,
  Trash2,
  AlertTriangle,
  X,
  Flag,
  Tag,
  Plus,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Project {
  id: string
  name: string
  description: string | null
  status: string
  priority: string
  startDate: string | null
  endDate: string | null
  tags: string[]
}

interface Props {
  project: Project
  onProjectUpdated: () => void
}

const STATUS_OPTIONS = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED', 'ARCHIVED']
const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

export default function ProjectSettingsTab({ project, onProjectUpdated }: Props) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'ADMIN'
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const [form, setForm] = useState({
    name:        project.name,
    description: project.description ?? '',
    status:      project.status,
    priority:    project.priority,
    startDate:   project.startDate ? project.startDate.slice(0, 10) : '',
    endDate:     project.endDate   ? project.endDate.slice(0, 10)   : '',
  })
  const [tags, setTags]               = useState<string[]>(project.tags)
  const [tagInput, setTagInput]       = useState('')
  const [saving, setSaving]           = useState(false)
  const [showDelete, setShowDelete]   = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const [deleting, setDeleting]       = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Project name is required'); return }
    if (form.endDate && form.startDate && form.endDate < form.startDate) {
      toast.error('End date must be after start date'); return
    }
    setSaving(true)
    try {
      await api.put(`/projects/${project.id}`, {
        name:        form.name,
        description: form.description || null,
        status:      form.status,
        priority:    form.priority,
        startDate:   form.startDate || null,
        endDate:     form.endDate   || null,
        tags,
      })
      toast.success('Project updated successfully')
      onProjectUpdated()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update project')
    } finally {
      setSaving(false)
    }
  }

  const addTag = () => {
    const t = tagInput.trim().toLowerCase()
    if (!t) return
    if (tags.includes(t)) { toast.error('Tag already exists'); return }
    setTags(prev => [...prev, t])
    setTagInput('')
  }

  const removeTag = (tag: string) => setTags(prev => prev.filter(t => t !== tag))

  const handleDelete = async () => {
    if (deleteInput !== project.name) {
      toast.error('Project name does not match'); return
    }
    setDeleting(true)
    try {
      await api.delete(`/projects/${project.id}`)
      toast.success('Project deleted')
      navigate('/projects')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete project')
      setDeleting(false)
    }
  }

  if (!isAdminOrManager) {
    return (
      <div className="card text-center py-14 space-y-2">
        <Flag size={32} className="text-gray-700 mx-auto" />
        <p className="text-gray-500 text-sm">Only Admins and Managers can edit project settings.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">

      {/* ── General settings ───────────────────────────────── */}
      <form onSubmit={handleSave} className="card space-y-5">
        <div>
          <h3 className="section-title">General</h3>
          <p className="text-gray-600 text-xs mt-1">Update project details and configuration</p>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <label className="label">Project Name *</label>
          <input
            className="input-field"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            required
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="label">Description</label>
          <textarea
            rows={3}
            className="input-field resize-none"
            placeholder="What is this project about?"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </div>

        {/* Status + Priority */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="label">Status</label>
            <select
              className="input-field"
              value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="label">Priority</label>
            <select
              className="input-field"
              value={form.priority}
              onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
            >
              {PRIORITY_OPTIONS.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="label">Start Date</label>
            <input
              type="date"
              className="input-field"
              value={form.startDate}
              onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <label className="label">End Date</label>
            <input
              type="date"
              className="input-field"
              value={form.endDate}
              onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
            />
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <label className="label">Tags</label>
          <div className="flex gap-2">
            <input
              className="input-field flex-1"
              placeholder="Add a tag and press Enter"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
            />
            <button
              type="button"
              onClick={addTag}
              className="btn-secondary flex-shrink-0"
            >
              <Plus size={15} />
            </button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-1">
              {tags.map(tag => (
                <span
                  key={tag}
                  className="flex items-center gap-1.5 badge badge-purple"
                >
                  <Tag size={10} />
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="ml-0.5 hover:text-red-400 transition-colors"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* ── Danger Zone (Admin only) ────────────────────────── */}
      {isAdmin && (
        <div className="card border-red-500/20 space-y-4">
          <div>
            <h3 className="text-red-400 font-semibold text-sm">Danger Zone</h3>
            <p className="text-gray-600 text-xs mt-1">
              These actions are irreversible. Please be certain.
            </p>
          </div>

          <div className="flex items-center justify-between p-4 bg-red-500/5 border border-red-500/20 rounded-xl">
            <div>
              <p className="text-gray-200 text-sm font-medium">Delete this project</p>
              <p className="text-gray-600 text-xs mt-0.5">
                Permanently deletes the project, all tasks, sprints, and files.
              </p>
            </div>
            <button
              onClick={() => setShowDelete(true)}
              className="btn-danger flex-shrink-0"
            >
              <Trash2 size={14} /> Delete Project
            </button>
          </div>
        </div>
      )}

      {/* ── Delete confirm modal ────────────────────────────── */}
      {showDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-md shadow-card animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-border">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="text-red-400" />
                <h3 className="text-gray-100 font-semibold">Delete Project</h3>
              </div>
              <button
                onClick={() => { setShowDelete(false); setDeleteInput('') }}
                className="p-1.5 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-gray-400 text-sm">
                This will permanently delete <span className="text-gray-200 font-medium">"{project.name}"</span> along
                with all its tasks, sprints, comments, and files. This cannot be undone.
              </p>

              <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-xl">
                <p className="text-red-400 text-xs">
                  Type <span className="font-mono font-bold">{project.name}</span> to confirm
                </p>
              </div>

              <input
                className="input-field"
                placeholder={`Type "${project.name}" to confirm`}
                value={deleteInput}
                onChange={e => setDeleteInput(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-3 p-5 border-t border-surface-border">
              <button
                onClick={() => { setShowDelete(false); setDeleteInput('') }}
                className="btn-secondary"
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="btn-danger"
                disabled={deleting || deleteInput !== project.name}
              >
                {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                {deleting ? 'Deleting…' : 'Delete Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}