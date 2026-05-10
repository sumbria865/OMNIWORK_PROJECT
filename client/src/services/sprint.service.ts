import api from './api'

export interface Sprint {
  id: string
  projectId: string
  name: string
  goal: string | null
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  startDate: string
  endDate: string
  createdAt: string
  tasks: SprintTask[]
  _count: { tasks: number }
}

export interface SprintTask {
  id: string
  title: string
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'BLOCKED'
  priority: string
  assignee: { id: string; name: string; avatar: string | null } | null
}

export interface SprintStats {
  total: number
  todo: number
  inProgress: number
  inReview: number
  done: number
  blocked: number
  progress: number
}

export interface CreateSprintPayload {
  projectId: string
  name: string
  goal?: string
  startDate: string
  endDate: string
}

export interface UpdateSprintPayload {
  name?: string
  goal?: string
  status?: Sprint['status']
  startDate?: string
  endDate?: string
}

const sprintService = {
  getByProject: async (projectId: string): Promise<Sprint[]> => {
    const res = await api.get(`/sprints/project/${projectId}`)
    return res.data.data.sprints
  },

  getById: async (id: string): Promise<Sprint> => {
    const res = await api.get(`/sprints/${id}`)
    return res.data.data.sprint
  },

  getStats: async (id: string): Promise<SprintStats> => {
    const res = await api.get(`/sprints/${id}/stats`)
    return res.data.data.stats
  },

  create: async (payload: CreateSprintPayload): Promise<Sprint> => {
    const res = await api.post('/sprints', payload)
    return res.data.data.sprint
  },

  update: async (id: string, payload: UpdateSprintPayload): Promise<Sprint> => {
    const res = await api.put(`/sprints/${id}`, payload)
    return res.data.data.sprint
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/sprints/${id}`)
  },

  addTask: async (sprintId: string, taskId: string): Promise<void> => {
    await api.post(`/sprints/${sprintId}/tasks`, { taskId })
  },

  removeTask: async (sprintId: string, taskId: string): Promise<void> => {
    await api.delete(`/sprints/${sprintId}/tasks/${taskId}`)
  },
}

export default sprintService