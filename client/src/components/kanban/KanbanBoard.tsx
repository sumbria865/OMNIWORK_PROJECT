import { useState, useEffect, useRef } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverlay
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import api from '../../services/api'
import { Task, KanbanBoard as KanbanBoardType } from '../../types/project.types'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import KanbanColumn from './KanbanColumn'
import TaskCard from './TaskCard'
import { KANBAN_COLUMNS } from '../../utils/constants'
import toast from 'react-hot-toast'
import { X, Loader2, Plus, Brain } from 'lucide-react'
import { formatDate } from '../../utils/formatDate'

interface KanbanBoardProps {
  projectId: string
}

export default function KanbanBoard({ projectId }: KanbanBoardProps) {
  const { user } = useAuth()
  const { onTaskUpdate, offTaskUpdate } = useSocket()

  const [board, setBoard] = useState<KanbanBoardType>({
    TODO: [], IN_PROGRESS: [], IN_REVIEW: [], DONE: [], BLOCKED: []
  })
  const [isLoading, setIsLoading]           = useState(true)
  const [activeTask, setActiveTask]         = useState<Task | null>(null)
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [defaultStatus, setDefaultStatus]   = useState('TODO')
  const [creating, setCreating]             = useState(false)
  const [selectedTask, setSelectedTask]     = useState<Task | null>(null)
  const [users, setUsers]                   = useState<any[]>([])
  const [mlInsight, setMlInsight]           = useState<any | null>(null)

  // Track drag source column separately so handleDragEnd always knows where it started
  const dragSourceCol = useRef<keyof KanbanBoardType | null>(null)

  // Flag: suppress socket-triggered refetch while a drag is in flight
  const isDragging = useRef(false)

  const [taskForm, setTaskForm] = useState({
    title: '', description: '', priority: 'MEDIUM',
    type: 'feature', assigneeId: '', dueDate: '', estimatedHrs: '', tags: ''
  })

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  useEffect(() => {
    fetchKanban()
    fetchUsers()
  }, [projectId])

  useEffect(() => {
    const handleTaskUpdate = (data: any) => {
      // Don't refetch mid-drag — it would reset the board visually
      if (isDragging.current) return
      if (data.task?.projectId === projectId) {
        fetchKanban()
      }
    }
    onTaskUpdate(handleTaskUpdate)
    return () => { offTaskUpdate(handleTaskUpdate) }
  }, [onTaskUpdate, offTaskUpdate, projectId])

  const fetchKanban = async () => {
    try {
      setIsLoading(true)
      const res = await api.get(`/tasks/project/${projectId}/kanban`)
      setBoard(res.data.data.kanban)
    } catch {
      toast.error('Failed to load Kanban board')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users')
      setUsers(res.data.data.users)
    } catch {
      console.error('Failed to fetch users')
    }
  }

  // Find which column a task lives in
  const findColumnOfTask = (taskId: string, currentBoard: KanbanBoardType): keyof KanbanBoardType | null => {
    for (const col of Object.keys(currentBoard) as (keyof KanbanBoardType)[]) {
      if (currentBoard[col].find(t => t.id === taskId)) return col
    }
    return null
  }

  const handleDragStart = (event: DragStartEvent) => {
    isDragging.current = true
    const { active } = event
    // Capture the source column at drag-start time, before any over-events mutate the board
    setBoard(currentBoard => {
      const col = findColumnOfTask(active.id as string, currentBoard)
      dragSourceCol.current = col
      const task = col ? currentBoard[col].find(t => t.id === active.id) : null
      if (task) setActiveTask(task)
      return currentBoard // no change
    })
  }

  // handleDragOver: ONLY moves task between columns for visual preview
  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return

    setBoard(currentBoard => {
      const activeCol = findColumnOfTask(active.id as string, currentBoard)
      const overCol = (
        Object.keys(currentBoard).includes(over.id as string)
          ? over.id
          : findColumnOfTask(over.id as string, currentBoard)
      ) as keyof KanbanBoardType | null

      // Only act on cross-column moves
      if (!activeCol || !overCol || activeCol === overCol) return currentBoard

      const activeTask = currentBoard[activeCol].find(t => t.id === active.id)!
      return {
        ...currentBoard,
        [activeCol]: currentBoard[activeCol].filter(t => t.id !== active.id),
        [overCol]:   [...currentBoard[overCol], { ...activeTask, status: overCol }]
      }
    })
  }

  // handleDragEnd: persists to backend using the ref (never searches stale board state)
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    isDragging.current = false
    setActiveTask(null)

    if (!over) {
      // Drag cancelled — refetch to restore original state
      fetchKanban()
      return
    }

    // Use the ref captured at drag-start — immune to board mutations during drag
    const sourceCol = dragSourceCol.current

    // Determine destination column from final board state
    let destCol: keyof KanbanBoardType | null = null
    setBoard(currentBoard => {
      destCol = (
        Object.keys(currentBoard).includes(over.id as string)
          ? over.id
          : findColumnOfTask(over.id as string, currentBoard)
      ) as keyof KanbanBoardType | null
      return currentBoard
    })

    // Give setState a tick to resolve
    await new Promise(r => setTimeout(r, 0))

    if (!sourceCol || !destCol) {
      fetchKanban()
      return
    }

    if (sourceCol === destCol) {
      // Same-column reorder
      setBoard(currentBoard => {
        const oldIndex = currentBoard[sourceCol].findIndex(t => t.id === active.id)
        const newIndex = currentBoard[sourceCol].findIndex(t => t.id === over.id)
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return currentBoard
        return {
          ...currentBoard,
          [sourceCol]: arrayMove(currentBoard[sourceCol], oldIndex, newIndex)
        }
      })
      try {
        await api.patch(`/tasks/${active.id}/status`, { status: sourceCol, position: 0 })
      } catch {
        fetchKanban()
      }
    } else {
      // Cross-column move — board already looks correct from handleDragOver
      // Just persist to backend
      try {
        await api.patch(`/tasks/${active.id}/status`, { status: destCol, position: 0 })
        toast.success(`Moved to ${(destCol as string).replace('_', ' ')}`)
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to update task')
        // Roll back by refetching
        fetchKanban()
      }
    }

    dragSourceCol.current = null
  }

  const handleAddTask = (status: string) => {
    setDefaultStatus(status)
    setMlInsight(null)
    setShowCreateTask(true)
  }

  const resetForm = () => {
    setTaskForm({
      title: '', description: '', priority: 'MEDIUM',
      type: 'feature', assigneeId: '', dueDate: '', estimatedHrs: '', tags: ''
    })
    setMlInsight(null)
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await api.post('/tasks', {
        projectId,
        title:        taskForm.title,
        description:  taskForm.description || undefined,
        priority:     taskForm.priority,
        type:         taskForm.type,
        status:       defaultStatus,
        assigneeId:   taskForm.assigneeId || undefined,
        dueDate:      taskForm.dueDate || undefined,
        estimatedHrs: taskForm.estimatedHrs ? parseFloat(taskForm.estimatedHrs) : undefined,
        tags:         taskForm.tags ? taskForm.tags.split(',').map(t => t.trim()) : []
      })

      const insight = res.data.data.task?.mlInsight
      if (insight) {
        setMlInsight(insight)
        toast.success('Task created — AI priority assigned!')
      } else {
        toast.success('Task created successfully')
        setShowCreateTask(false)
        resetForm()
      }

      fetchKanban()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create task')
    } finally {
      setCreating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-brand-400" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Board header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {KANBAN_COLUMNS.map(col => (
            <div key={col.id} className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-2 h-2 rounded-full" style={{ background: col.color }} />
              {board[col.id as keyof KanbanBoardType]?.length || 0}
            </div>
          ))}
        </div>
        <button onClick={() => handleAddTask('TODO')} className="btn-primary text-xs py-1.5 px-3">
          <Plus size={14} /> Add Task
        </button>
      </div>

      {/* Kanban columns */}
      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {KANBAN_COLUMNS.map(col => (
            <KanbanColumn
              key={col.id}
              id={col.id}
              title={col.label}
              color={col.color}
              tasks={board[col.id as keyof KanbanBoardType] || []}
              onAddTask={handleAddTask}
              onTaskClick={setSelectedTask}
            />
          ))}
          <DragOverlay>
            {activeTask && <TaskCard task={activeTask} onClick={() => {}} />}
          </DragOverlay>
        </DndContext>
      </div>

      {/* ── Create Task Modal ──────────────────────────────── */}
      {showCreateTask && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-lg shadow-card animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-surface-border">
              <div>
                <h3 className="text-gray-100 font-semibold">Create New Task</h3>
                <p className="text-gray-600 text-xs mt-1">
                  Adding to <span className="text-brand-400">{defaultStatus.replace('_', ' ')}</span>
                </p>
              </div>
              <button
                onClick={() => { setShowCreateTask(false); resetForm() }}
                className="p-2 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {mlInsight ? (
              <div className="p-6 space-y-4">
                <div
                  className="rounded-xl border p-4 space-y-3"
                  style={{ backgroundColor: `${mlInsight.priority_color}12`, borderColor: `${mlInsight.priority_color}50` }}
                >
                  <div className="flex items-center gap-2">
                    <Brain size={18} style={{ color: mlInsight.priority_color }} />
                    <span className="text-sm font-semibold text-gray-200">AI Priority Prediction</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold" style={{ color: mlInsight.priority_color }}>{mlInsight.priority_label}</span>
                    <span className="text-sm text-gray-400">{mlInsight.confidence_pct.toFixed(0)}% confidence</span>
                  </div>
                  <div className="space-y-2">
                    {Object.entries(mlInsight.all_probabilities as Record<string, number>).map(([label, pct]) => (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">{label}</span>
                          <span className="text-gray-400">{pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 bg-surface-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: mlInsight.priority_color, opacity: label === mlInsight.priority_label ? 1 : 0.35 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">{mlInsight.recommendation}</p>
                </div>
                <p className="text-xs text-gray-600 text-center">Task saved with AI-assigned priority. You can change it manually anytime.</p>
                <button onClick={() => { setShowCreateTask(false); resetForm() }} className="btn-primary w-full justify-center">Got it, close</button>
              </div>
            ) : (
              <form onSubmit={handleCreateTask} className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="label">Task title</label>
                  <input type="text" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="Enter task title" required className="input-field" autoFocus />
                </div>
                <div className="space-y-2">
                  <label className="label">Description</label>
                  <textarea value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} placeholder="Optional description" rows={2} className="input-field resize-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="label">Priority</label>
                    <select value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })} className="input-field">
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">Type <span className="ml-1 text-brand-400 text-xs">(AI uses this)</span></label>
                    <select value={taskForm.type} onChange={e => setTaskForm({ ...taskForm, type: e.target.value })} className="input-field">
                      <option value="feature">Feature</option>
                      <option value="bug">Bug</option>
                      <option value="research">Research</option>
                      <option value="devops">DevOps</option>
                      <option value="qa">QA</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="label">Assignee</label>
                  <select value={taskForm.assigneeId} onChange={e => setTaskForm({ ...taskForm, assigneeId: e.target.value })} className="input-field">
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="label">Due date</label>
                    <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })} className="input-field" />
                  </div>
                  <div className="space-y-2">
                    <label className="label">Estimated hours</label>
                    <input type="number" value={taskForm.estimatedHrs} onChange={e => setTaskForm({ ...taskForm, estimatedHrs: e.target.value })} placeholder="0" min="0" step="0.5" className="input-field" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="label">Tags (comma separated)</label>
                  <input type="text" value={taskForm.tags} onChange={e => setTaskForm({ ...taskForm, tags: e.target.value })} placeholder="urgent, frontend, api" className="input-field" />
                </div>
                <div className="flex items-center gap-2 p-3 bg-brand-500/5 border border-brand-500/20 rounded-lg">
                  <Brain size={14} className="text-brand-400 flex-shrink-0" />
                  <p className="text-xs text-gray-500">AI will predict priority from type, deadline & estimated hours</p>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button type="button" onClick={() => { setShowCreateTask(false); resetForm() }} className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" disabled={creating} className="btn-primary flex-1 justify-center">
                    {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                    {creating ? 'Creating...' : 'Create Task'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── Task Detail Modal ──────────────────────────────── */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-lg shadow-card animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-surface-border">
              <h3 className="text-gray-100 font-semibold">Task Details</h3>
              <button onClick={() => setSelectedTask(null)} className="p-2 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg transition-colors">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h4 className="text-gray-100 font-semibold text-lg">{selectedTask.title}</h4>
                {selectedTask.description && <p className="text-gray-500 text-sm mt-2">{selectedTask.description}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="label mb-1">Status</p>
                  <span className="badge badge-blue">{selectedTask.status.replace('_', ' ')}</span>
                </div>
                <div>
                  <p className="label mb-1">Priority</p>
                  <span className={`badge ${selectedTask.priority === 'HIGH' ? 'badge-yellow' : selectedTask.priority === 'CRITICAL' ? 'badge-red' : selectedTask.priority === 'LOW' ? 'badge-gray' : 'badge-blue'}`}>{selectedTask.priority}</span>
                </div>
                {selectedTask.assignee && (
                  <div>
                    <p className="label mb-1">Assignee</p>
                    <p className="text-gray-300 text-sm">{selectedTask.assignee.name}</p>
                  </div>
                )}
                {selectedTask.dueDate && (
                  <div>
                    <p className="label mb-1">Due Date</p>
                    <p className="text-gray-300 text-sm">{formatDate(selectedTask.dueDate)}</p>
                  </div>
                )}
              </div>
              {selectedTask.tags.length > 0 && (
                <div>
                  <p className="label mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTask.tags.map((tag, i) => <span key={i} className="badge badge-purple">{tag}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}