const prisma = require('../config/database')
const { getPagination, getPaginationMeta } = require('../utils/pagination.utils')
const { getIO } = require('../config/socket')

const checkIn = async (employeeId) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const existing = await prisma.attendance.findFirst({
    where: { employeeId, date: { gte: today } }
  })

  if (existing) {
    const error = new Error('Already checked in today')
    error.statusCode = 400
    throw error
  }

  const now = new Date()
  const lateThreshold = new Date()
  lateThreshold.setHours(9, 30, 0, 0)
  const status = now > lateThreshold ? 'LATE' : 'PRESENT'

  const attendance = await prisma.attendance.create({
    data: { employeeId, date: new Date(), checkIn: now, status },
    include: {
      employee: {
        include: { user: { select: { id: true, name: true, avatar: true } } }
      }
    }
  })

  try {
    const io = getIO()
    io.to(`user_${attendance.employee.user.id}`).emit('attendance_updated', { attendance, action: 'check_in' })
    io.emit('employee_attendance_updated', { employeeId, attendance, action: 'check_in' })
  } catch (e) { console.warn('Socket emit failed:', e.message) }

  return attendance
}

const checkOut = async (employeeId) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // FIX: include employee so we can emit to the right user
  const attendance = await prisma.attendance.findFirst({
    where: { employeeId, date: { gte: today }, checkOut: null },
    include: {
      employee: {
        include: { user: { select: { id: true, name: true } } }
      }
    }
  })

  if (!attendance) {
    const error = new Error('No active check-in found for today')
    error.statusCode = 400
    throw error
  }

  const now = new Date()
  const workHours = (now - new Date(attendance.checkIn)) / (1000 * 60 * 60)

  // Auto-set HALF_DAY if worked less than 4.5 hours
  let finalStatus = attendance.status
  if (workHours < 4.5 && attendance.status === 'PRESENT') finalStatus = 'HALF_DAY'

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      checkOut: now,
      workHours: parseFloat(workHours.toFixed(2)),
      status: finalStatus
    }
  })

  try {
    const io = getIO()
    const userId = attendance.employee.user.id
    io.to(`user_${userId}`).emit('attendance_updated', { attendance: updated, action: 'check_out' })
    io.emit('employee_attendance_updated', { employeeId, attendance: updated, action: 'check_out' })
  } catch (e) { console.warn('Socket emit failed:', e.message) }

  return updated
}

const getAttendanceByEmployee = async (employeeId, query) => {
  const { page, limit, skip } = getPagination(query)

  const where = {
    employeeId,
    AND: [
      query.startDate ? { date: { gte: new Date(query.startDate) } } : {},
      query.endDate   ? { date: { lte: new Date(query.endDate) } }   : {},
      query.status    ? { status: query.status }                     : {}
    ]
  }

  const [records, total] = await Promise.all([
    prisma.attendance.findMany({ where, skip, take: limit, orderBy: { date: 'desc' } }),
    prisma.attendance.count({ where })
  ])

  return { records, meta: getPaginationMeta(total, page, limit) }
}

const getAllAttendance = async (query) => {
  const { page, limit, skip } = getPagination(query)

  const where = {
    AND: [
      query.startDate  ? { date: { gte: new Date(query.startDate) } } : {},
      query.endDate    ? { date: { lte: new Date(query.endDate) } }   : {},
      query.status     ? { status: query.status }                     : {},
      query.employeeId ? { employeeId: query.employeeId }             : {}
    ]
  }

  const [records, total] = await Promise.all([
    prisma.attendance.findMany({
      where, skip, take: limit,
      include: {
        employee: {
          include: { user: { select: { id: true, name: true, avatar: true } } }
        }
      },
      orderBy: { date: 'desc' }
    }),
    prisma.attendance.count({ where })
  ])

  return { records, meta: getPaginationMeta(total, page, limit) }
}

const getAttendanceSummary = async (employeeId, month, year) => {
  const startDate = new Date(year, month - 1, 1)
  const endDate   = new Date(year, month, 0)

  // Working days in the month (Mon–Sat, exclude Sun)
  let workingDays = 0
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0) workingDays++ // exclude Sunday
  }

  const records = await prisma.attendance.findMany({
    where: { employeeId, date: { gte: startDate, lte: endDate } }
  })

  const present  = records.filter(r => r.status === 'PRESENT').length
  const late     = records.filter(r => r.status === 'LATE').length
  const halfDay  = records.filter(r => r.status === 'HALF_DAY').length
  const onLeave  = records.filter(r => r.status === 'ON_LEAVE').length
  const absent   = records.filter(r => r.status === 'ABSENT').length
  const totalWorkHours = records.reduce((s, r) => s + (r.workHours || 0), 0)
  const effectiveDays  = present + late + (halfDay * 0.5)
  const attendancePct  = workingDays > 0 ? Math.round((effectiveDays / workingDays) * 100) : 0

  return {
    present, late, halfDay, onLeave, absent,
    totalDays: records.length,
    workingDays,
    totalWorkHours: totalWorkHours.toFixed(2),
    avgWorkHours: records.length > 0 ? (totalWorkHours / records.length).toFixed(2) : '0.00',
    attendancePercentage: attendancePct
  }
}

// Admin: manually set attendance status for an employee on a specific date
const manualAttendance = async (employeeId, date, status, adminId) => {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  const dayEnd = new Date(day)
  dayEnd.setHours(23, 59, 59, 999)

  const existing = await prisma.attendance.findFirst({
    where: { employeeId, date: { gte: day, lte: dayEnd } }
  })

  let record
  if (existing) {
    record = await prisma.attendance.update({
      where: { id: existing.id },
      data: { status }
    })
  } else {
    record = await prisma.attendance.create({
      data: { employeeId, date: day, status }
    })
  }

  try {
    const io = getIO()
    io.emit('employee_attendance_updated', { employeeId, attendance: record, action: 'manual_update' })
  } catch (e) { console.warn('Socket emit failed:', e.message) }

  return record
}

// Admin: today's attendance overview for all employees
const getTodayOverview = async () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [allEmployees, todayRecords] = await Promise.all([
    prisma.employee.findMany({ include: { user: { select: { id: true, name: true, avatar: true, email: true } } } }),
    prisma.attendance.findMany({
      where: { date: { gte: today } },
      include: {
        employee: { include: { user: { select: { id: true, name: true, avatar: true } } } }
      }
    })
  ])

  const recordMap = new Map(todayRecords.map(r => [r.employeeId, r]))

  const overview = allEmployees.map(emp => ({
    employee: emp,
    attendance: recordMap.get(emp.id) || null,
    status: recordMap.get(emp.id)?.status || 'NOT_MARKED'
  }))

  const stats = {
    total:     allEmployees.length,
    present:   overview.filter(o => o.status === 'PRESENT').length,
    late:      overview.filter(o => o.status === 'LATE').length,
    absent:    overview.filter(o => o.status === 'ABSENT' || o.status === 'NOT_MARKED').length,
    onLeave:   overview.filter(o => o.status === 'ON_LEAVE').length,
  }

  return { overview, stats }
}

module.exports = {
  checkIn,
  checkOut,
  getAttendanceByEmployee,
  getAllAttendance,
  getAttendanceSummary,
  manualAttendance,
  getTodayOverview
}