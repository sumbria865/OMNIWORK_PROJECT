import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { formatTime, formatDate, getCurrentMonth, getCurrentYear } from '../../utils/formatDate'
import { getAvatarUrl } from '../../utils/helpers'
import {
  Clock, CheckCircle, XCircle, AlertCircle, Calendar,
  TrendingUp, Loader2, Users, ChevronLeft, ChevronRight,
  Pencil, X, Check
} from 'lucide-react'
import toast from 'react-hot-toast'

/* ── Types ──────────────────────────────────────────────────── */
interface AttendanceRecord {
  id: string
  date: string
  checkIn: string | null
  checkOut: string | null
  status: string
  workHours: number | null
}

interface AttendanceSummary {
  present: number
  absent: number
  late: number
  halfDay: number
  onLeave: number
  totalWorkHours: string
  avgWorkHours: string
  workingDays: number
  totalDays: number
  attendancePercentage: number
}

interface TodayStatus {
  attendance: AttendanceRecord | null
  isCheckedIn: boolean
  isCheckedOut: boolean
}

interface EmployeeOverview {
  employee: { id: string; user: { id: string; name: string; avatar: string | null; email: string }; department?: string }
  attendance: AttendanceRecord | null
  status: string
}

const STATUS_BADGE: Record<string, string> = {
  PRESENT:    'badge-green',
  ABSENT:     'badge-red',
  LATE:       'badge-yellow',
  HALF_DAY:   'badge-yellow',
  ON_LEAVE:   'badge-blue',
  HOLIDAY:    'badge-purple',
  NOT_MARKED: 'badge-gray',
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
]

const STATUS_OPTIONS = ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY']

/* ── Component ──────────────────────────────────────────────── */
export default function AttendanceDashboard() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const [todayStatus, setTodayStatus]   = useState<TodayStatus | null>(null)
  const [summary, setSummary]           = useState<AttendanceSummary | null>(null)
  const [records, setRecords]           = useState<AttendanceRecord[]>([])
  const [overview, setOverview]         = useState<EmployeeOverview[]>([])
  const [overviewStats, setOverviewStats] = useState<any>(null)
  const [isLoading, setIsLoading]       = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [currentTime, setCurrentTime]   = useState(new Date())
  const [activeTab, setActiveTab]       = useState<'today' | 'history'>('today')

  // Month/year navigation
  const [month, setMonth] = useState(getCurrentMonth())
  const [year, setYear]   = useState(getCurrentYear())

  // Manual mark modal
  const [markModal, setMarkModal] = useState<{ employeeId: string; name: string } | null>(null)
  const [markDate, setMarkDate]   = useState(new Date().toISOString().slice(0, 10))
  const [markStatus, setMarkStatus] = useState('PRESENT')
  const [marking, setMarking]     = useState(false)

  useEffect(() => {
    fetchData()
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [month, year])

  // FIX: use correct socket events, not task events
  useEffect(() => {
    if (!socket) return
    const handler = () => fetchData()
    socket.on('attendance_updated', handler)
    socket.on('employee_attendance_updated', handler)
    return () => {
      socket.off('attendance_updated', handler)
      socket.off('employee_attendance_updated', handler)
    }
  }, [socket])

  const fetchData = async () => {
    try {
      setIsLoading(true)
      if (isAdminOrManager) {
        const [overviewRes, allRes] = await Promise.allSettled([
          api.get('/attendance/overview/today'),
          api.get(`/attendance?limit=50`)
        ])
        if (overviewRes.status === 'fulfilled') {
          setOverview(overviewRes.value.data.data.overview || [])
          setOverviewStats(overviewRes.value.data.data.stats)
        }
        if (allRes.status === 'fulfilled') {
          setRecords(allRes.value.data.data.records || [])
        }
      } else {
        const [todayRes, summaryRes, recordsRes] = await Promise.allSettled([
          api.get('/attendance/today'),
          api.get(`/attendance/me/summary?month=${month}&year=${year}`),
          api.get(`/attendance/me?limit=30`)
        ])
        if (todayRes.status === 'fulfilled')   setTodayStatus(todayRes.value.data.data)
        if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data.data.summary)
        if (recordsRes.status === 'fulfilled') setRecords(recordsRes.value.data.data.records || [])
      }
    } catch {
      toast.error('Failed to fetch attendance data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckIn = async () => {
    setActionLoading(true)
    try {
      await api.post('/attendance/checkin')
      toast.success('Checked in successfully!')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to check in')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCheckOut = async () => {
    setActionLoading(true)
    try {
      await api.post('/attendance/checkout')
      toast.success('Checked out successfully!')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to check out')
    } finally {
      setActionLoading(false)
    }
  }

  const handleManualMark = async () => {
    if (!markModal) return
    setMarking(true)
    try {
      await api.post('/attendance/manual', {
        employeeId: markModal.employeeId,
        date: markDate,
        status: markStatus
      })
      toast.success(`Marked ${markStatus} for ${markModal.name}`)
      setMarkModal(null)
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to mark attendance')
    } finally {
      setMarking(false)
    }
  }

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-brand-400" />
      </div>
    )
  }

  /* ── Admin / Manager view ────────────────────────────────── */
  if (isAdminOrManager) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h2 className="page-title">Attendance Management</h2>
          <p className="text-gray-500 text-sm mt-1">Monitor and manage employee attendance</p>
        </div>

        {/* Today's stats */}
        {overviewStats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Employees', value: overviewStats.total,   color: 'text-gray-300',  bg: 'bg-surface-muted' },
              { label: 'Present Today',   value: overviewStats.present + overviewStats.late, color: 'text-green-400', bg: 'bg-green-500/10' },
              { label: 'Absent / N/A',    value: overviewStats.absent,  color: 'text-red-400',   bg: 'bg-red-500/10' },
              { label: 'On Leave',        value: overviewStats.onLeave, color: 'text-blue-400',  bg: 'bg-blue-500/10' },
            ].map((s, i) => (
              <div key={i} className="card space-y-2">
                <div className={`w-8 h-8 ${s.bg} rounded-lg flex items-center justify-center`}>
                  <Users size={14} className={s.color} />
                </div>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-gray-600 text-xs">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tab switcher */}
        <div className="border-b border-surface-border">
          <div className="flex gap-1">
            {(['today', 'history'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px capitalize ${
                  activeTab === tab
                    ? 'text-brand-400 border-brand-500'
                    : 'text-gray-500 border-transparent hover:text-gray-300'
                }`}
              >
                {tab === 'today' ? "Today's Overview" : 'All Records'}
              </button>
            ))}
          </div>
        </div>

        {/* Today's employee overview */}
        {activeTab === 'today' && (
          <div className="card">
            <h3 className="section-title mb-4">
              {new Date().toDateString()} — All Employees
            </h3>
            {overview.length === 0 ? (
              <p className="text-gray-600 text-sm text-center py-8">No employee records found</p>
            ) : (
              <div className="space-y-2">
                {overview.map(({ employee, attendance, status }) => (
                  <div key={employee.id} className="flex items-center justify-between p-3 bg-surface-hover border border-surface-border rounded-xl">
                    <div className="flex items-center gap-3">
                      <img
                        src={getAvatarUrl(employee.user.avatar, employee.user.name)}
                        alt={employee.user.name}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-gray-200 text-sm font-medium">{employee.user.name}</p>
                        <p className="text-gray-600 text-xs">{employee.user.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {attendance?.checkIn && (
                        <span className="text-gray-500 text-xs">
                          In: {formatTime(attendance.checkIn)}
                          {attendance.checkOut ? ` · Out: ${formatTime(attendance.checkOut)}` : ' · Active'}
                        </span>
                      )}
                      {attendance?.workHours != null && (
                        <span className="text-gray-500 text-xs">{attendance.workHours}h</span>
                      )}
                      <span className={`badge ${STATUS_BADGE[status] || 'badge-gray'}`}>
                        {status.replace('_', ' ')}
                      </span>
                      <button
                        onClick={() => {
                          setMarkModal({ employeeId: employee.id, name: employee.user.name })
                          setMarkDate(new Date().toISOString().slice(0, 10))
                          setMarkStatus(status !== 'NOT_MARKED' ? status : 'PRESENT')
                        }}
                        className="p-1.5 text-gray-600 hover:text-brand-400 hover:bg-brand-500/10 rounded-lg transition-colors"
                        title="Mark attendance"
                      >
                        <Pencil size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* All records table */}
        {activeTab === 'history' && (
          <div className="card">
            <h3 className="section-title mb-4">Recent Attendance Records</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-surface-border">
                    {['Employee', 'Date', 'Check In', 'Check Out', 'Hours', 'Status', ''].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map((record: any) => (
                    <tr key={record.id} className="hover:bg-surface-hover transition-colors">
                      <td className="table-cell">
                        {record.employee ? (
                          <div className="flex items-center gap-2">
                            <img src={getAvatarUrl(record.employee.user.avatar, record.employee.user.name)} alt="" className="w-6 h-6 rounded-full object-cover" />
                            <span className="text-gray-300 text-sm">{record.employee.user.name}</span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="table-cell">{formatDate(record.date)}</td>
                      <td className="table-cell">{record.checkIn  ? formatTime(record.checkIn)  : '—'}</td>
                      <td className="table-cell">{record.checkOut ? formatTime(record.checkOut) : '—'}</td>
                      <td className="table-cell">{record.workHours != null ? `${record.workHours}h` : '—'}</td>
                      <td className="table-cell">
                        <span className={`badge ${STATUS_BADGE[record.status]}`}>{record.status.replace('_', ' ')}</span>
                      </td>
                      <td className="table-cell">
                        {record.employee && (
                          <button
                            onClick={() => {
                              setMarkModal({ employeeId: record.employee.id, name: record.employee.user.name })
                              setMarkDate(new Date(record.date).toISOString().slice(0, 10))
                              setMarkStatus(record.status)
                            }}
                            className="p-1 text-gray-600 hover:text-brand-400 rounded transition-colors"
                          >
                            <Pencil size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Manual mark modal */}
        {markModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-sm shadow-card animate-slide-up">
              <div className="flex items-center justify-between p-5 border-b border-surface-border">
                <h3 className="text-gray-100 font-semibold">Mark Attendance</h3>
                <button onClick={() => setMarkModal(null)} className="p-1.5 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg">
                  <X size={16} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-gray-400 text-sm">
                  Marking attendance for <span className="text-gray-200 font-medium">{markModal.name}</span>
                </p>
                <div className="space-y-1.5">
                  <label className="block text-gray-400 text-xs">Date</label>
                  <input type="date" className="input-field" value={markDate} onChange={e => setMarkDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-gray-400 text-xs">Status</label>
                  <select className="input-field" value={markStatus} onChange={e => setMarkStatus(e.target.value)}>
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 p-5 border-t border-surface-border">
                <button onClick={() => setMarkModal(null)} className="btn-secondary" disabled={marking}>Cancel</button>
                <button onClick={handleManualMark} className="btn-primary" disabled={marking}>
                  {marking ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  /* ── Employee view ───────────────────────────────────────── */
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="page-title">Attendance</h2>
        <p className="text-gray-500 text-sm mt-1">Track your daily attendance</p>
      </div>

      {/* Today check-in card */}
      <div className="card bg-gradient-to-br from-brand-500/10 to-purple-500/5 border-brand-500/20">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-brand-400" />
              <span className="text-gray-400 text-sm font-medium">Today</span>
              <span className="text-gray-600 text-xs">{formatDate(new Date().toISOString())}</span>
            </div>
            <div className="text-4xl font-bold text-white font-mono tracking-tight">
              {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="flex items-center gap-4 text-sm flex-wrap">
              {todayStatus?.attendance?.checkIn && (
                <div className="flex items-center gap-1.5 text-green-400">
                  <CheckCircle size={14} />
                  <span>In: {formatTime(todayStatus.attendance.checkIn)}</span>
                </div>
              )}
              {todayStatus?.attendance?.checkOut && (
                <div className="flex items-center gap-1.5 text-blue-400">
                  <CheckCircle size={14} />
                  <span>Out: {formatTime(todayStatus.attendance.checkOut)}</span>
                </div>
              )}
              {todayStatus?.attendance?.workHours != null && (
                <div className="flex items-center gap-1.5 text-gray-400">
                  <Clock size={14} />
                  <span>{todayStatus.attendance.workHours}h worked</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {!todayStatus?.isCheckedIn && !todayStatus?.isCheckedOut && (
              <button onClick={handleCheckIn} disabled={actionLoading} className="btn-primary px-8 py-3">
                {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                Check In
              </button>
            )}
            {todayStatus?.isCheckedIn && !todayStatus?.isCheckedOut && (
              <button onClick={handleCheckOut} disabled={actionLoading} className="btn-danger px-8 py-3">
                {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                Check Out
              </button>
            )}
            {todayStatus?.isCheckedOut && (
              <div className="flex items-center gap-2 px-6 py-3 bg-green-500/10 border border-green-500/20 rounded-xl">
                <CheckCircle size={16} className="text-green-400" />
                <span className="text-green-400 text-sm font-medium">Day Complete</span>
              </div>
            )}
            {todayStatus?.attendance && (
              <span className={`badge ${STATUS_BADGE[todayStatus.attendance.status]} self-center`}>
                {todayStatus.attendance.status.replace('_', ' ')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Month selector + summary */}
      <div className="flex items-center justify-between">
        <h3 className="section-title">Monthly Summary</h3>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-surface-hover rounded-lg transition-colors">
            <ChevronLeft size={16} />
          </button>
          <span className="text-gray-300 text-sm font-medium w-32 text-center">
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <button onClick={nextMonth} className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-surface-hover rounded-lg transition-colors">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {summary && (
        <>
          {/* Attendance % bar */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm">Attendance Rate</span>
              <span className={`text-lg font-bold ${
                summary.attendancePercentage >= 85 ? 'text-green-400' :
                summary.attendancePercentage >= 70 ? 'text-yellow-400' : 'text-red-400'
              }`}>{summary.attendancePercentage}%</span>
            </div>
            <div className="h-2.5 bg-surface-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  summary.attendancePercentage >= 85 ? 'bg-green-500' :
                  summary.attendancePercentage >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${summary.attendancePercentage}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>{summary.present + summary.late} of {summary.workingDays} working days</span>
              <span>Avg {summary.avgWorkHours}h/day</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Present',    value: summary.present,        color: 'text-green-400',  bg: 'bg-green-500/10' },
              { label: 'Late',       value: summary.late,           color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
              { label: 'Half Day',   value: summary.halfDay,        color: 'text-orange-400', bg: 'bg-orange-500/10' },
              { label: 'Absent',     value: summary.absent,         color: 'text-red-400',    bg: 'bg-red-500/10' },
              { label: 'On Leave',   value: summary.onLeave,        color: 'text-blue-400',   bg: 'bg-blue-500/10' },
              { label: 'Total Hours',value: summary.totalWorkHours, color: 'text-brand-400',  bg: 'bg-brand-500/10' },
            ].map((item, i) => (
              <div key={i} className="card text-center space-y-2">
                <div className={`w-10 h-10 ${item.bg} rounded-xl flex items-center justify-center mx-auto`}>
                  <TrendingUp size={16} className={item.color} />
                </div>
                <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                <p className="text-gray-600 text-xs">{item.label}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Attendance history table */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="section-title">Attendance History</h3>
            <p className="text-gray-600 text-xs mt-1">{MONTH_NAMES[month - 1]} {year}</p>
          </div>
          <Calendar size={16} className="text-gray-600" />
        </div>

        {records.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle size={32} className="text-gray-700 mx-auto mb-3" />
            <p className="text-gray-600 text-sm">No attendance records for this month</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-border">
                  {['Date', 'Check In', 'Check Out', 'Hours', 'Status'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map(record => (
                  <tr key={record.id} className="hover:bg-surface-hover transition-colors">
                    <td className="table-cell">{formatDate(record.date)}</td>
                    <td className="table-cell">{record.checkIn  ? formatTime(record.checkIn)  : '—'}</td>
                    <td className="table-cell">{record.checkOut ? formatTime(record.checkOut) : '—'}</td>
                    <td className="table-cell">{record.workHours != null ? `${record.workHours}h` : '—'}</td>
                    <td className="table-cell">
                      <span className={`badge ${STATUS_BADGE[record.status]}`}>
                        {record.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}