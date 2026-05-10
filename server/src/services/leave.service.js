const prisma = require('../config/database')
const { getPagination, getPaginationMeta } = require('../utils/pagination.utils')

const createLeaveRequest = async (data, userId) => {
  console.log("Incoming userId:", userId)

  if (!userId) {
    const error = new Error('User not authenticated')
    error.statusCode = 401
    throw error
  }

  const normalizedUserId = String(userId)

  const employee = await prisma.employee.findUnique({
    where: { userId: normalizedUserId }
  })

  console.log("Employee found:", employee)

  if (!employee) {
    const error = new Error('Employee profile not found')
    error.statusCode = 404
    throw error
  }

  const startDate = new Date(data.startDate)
  const endDate   = new Date(data.endDate)

  if (isNaN(startDate) || isNaN(endDate)) {
    const error = new Error('Invalid date format')
    error.statusCode = 400
    throw error
  }

  if (endDate < startDate) {
    const error = new Error('End date cannot be before start date')
    error.statusCode = 400
    throw error
  }

  const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1

  const overlapping = await prisma.leave.findFirst({
    where: {
      employeeId: employee.id,
      status: { in: ['PENDING', 'APPROVED'] },
      OR: [{ startDate: { lte: endDate }, endDate: { gte: startDate } }]
    }
  })

  if (overlapping) {
    const error = new Error('You already have a leave request for this period')
    error.statusCode = 400
    throw error
  }

  const leave = await prisma.leave.create({
    data: {
      employeeId: employee.id,
      userId:     normalizedUserId,
      leaveType:  data.leaveType,
      startDate,
      endDate,
      totalDays,
      reason: data.reason,
      status: 'PENDING'
    },
    include: {
      employee: {
        include: {
          user: { select: { id: true, name: true, email: true, avatar: true } }
        }
      }
    }
  })

  return leave
}

const getAllLeaves = async (query) => {
  const { page, limit, skip } = getPagination(query)

  const where = {
    AND: [
      query.status     ? { status:     query.status                         } : {},
      query.leaveType  ? { leaveType:  query.leaveType                      } : {},
      query.employeeId ? { employeeId: query.employeeId                     } : {},
      query.startDate  ? { startDate:  { gte: new Date(query.startDate) }   } : {},
      query.endDate    ? { endDate:    { lte: new Date(query.endDate)   }   } : {}
    ]
  }

  const [leaves, total] = await Promise.all([
    prisma.leave.findMany({
      where,
      skip,
      take: limit,
      include: {
        employee: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.leave.count({ where })
  ])

  return { leaves, meta: getPaginationMeta(total, page, limit) }
}

const getMyLeaves = async (userId, query) => {
  const { page, limit, skip } = getPagination(query)

  const where = {
    userId,
    AND: [
      query.status    ? { status:    query.status    } : {},
      query.leaveType ? { leaveType: query.leaveType } : {}
    ]
  }

  const [leaves, total] = await Promise.all([
    prisma.leave.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.leave.count({ where })
  ])

  return { leaves, meta: getPaginationMeta(total, page, limit) }
}

const updateLeaveStatus = async (leaveId, status, approverId, remarks) => {
  const leave = await prisma.leave.findUnique({ where: { id: leaveId } })

  if (!leave) {
    const error = new Error('Leave request not found')
    error.statusCode = 404
    throw error
  }

  if (leave.status !== 'PENDING') {
    const error = new Error('Only pending leave requests can be updated')
    error.statusCode = 400
    throw error
  }

  const updated = await prisma.leave.update({
    where: { id: leaveId },
    data: {
      status,
      approvedBy: status === 'APPROVED' ? approverId : null,
      approvedAt: status === 'APPROVED' ? new Date()  : null,
      rejectedBy: status === 'REJECTED' ? approverId  : null,
      rejectedAt: status === 'REJECTED' ? new Date()  : null,
      remarks:    remarks || null
    },
    include: {
      employee: {
        include: {
          user: { select: { id: true, name: true, email: true } }
        }
      }
    }
  })

  // ── Create ON_LEAVE attendance records when approved ──────────────────────
  // MongoDB's Prisma adapter does NOT support skipDuplicates in createMany.
  // We upsert each day individually instead.
  if (status === 'APPROVED') {
    const attendanceDays = Array.from({ length: updated.totalDays }, (_, i) => {
      const date = new Date(updated.startDate)
      date.setDate(date.getDate() + i)
      // Zero out time so the date is consistent with how attendance is stored
      date.setUTCHours(0, 0, 0, 0)
      return date
    })

    // Run upserts concurrently — if a record for that employee+date already
    // exists we update it to ON_LEAVE, otherwise we create it.
    await Promise.all(
      attendanceDays.map(date =>
        prisma.attendance.upsert({
          where: {
            // Assumes a @@unique([employeeId, date]) compound index in schema.
            // If your schema uses a different unique constraint name, adjust below.
            employeeId_date: {
              employeeId: updated.employeeId,
              date
            }
          },
          update: { status: 'ON_LEAVE' },
          create: {
            employeeId: updated.employeeId,
            date,
            status: 'ON_LEAVE'
          }
        })
      )
    )
  }

  return updated
}

const cancelLeave = async (leaveId, userId) => {
  const leave = await prisma.leave.findUnique({ where: { id: leaveId } })

  if (!leave) {
    const error = new Error('Leave request not found')
    error.statusCode = 404
    throw error
  }
  if (leave.userId !== userId) {
    const error = new Error('You can only cancel your own leave requests')
    error.statusCode = 403
    throw error
  }
  if (leave.status !== 'PENDING') {
    const error = new Error('Only pending leave requests can be cancelled')
    error.statusCode = 400
    throw error
  }

  return prisma.leave.update({
    where: { id: leaveId },
    data:  { status: 'CANCELLED' }
  })
}

const getLeaveBalance = async (userId) => {
  const startOfYear = new Date(new Date().getFullYear(), 0, 1)

  const leaves = await prisma.leave.findMany({
    where: { userId, status: 'APPROVED', startDate: { gte: startOfYear } }
  })

  const used = { CASUAL: 0, SICK: 0, EARNED: 0, MATERNITY: 0, PATERNITY: 0, UNPAID: 0 }
  leaves.forEach(l => { used[l.leaveType] = (used[l.leaveType] || 0) + l.totalDays })

  const allocated = { CASUAL: 12, SICK: 10, EARNED: 15, MATERNITY: 90, PATERNITY: 15, UNPAID: 0 }

  const balance = {}
  Object.keys(allocated).forEach(type => {
    balance[type] = {
      allocated: allocated[type],
      used:      used[type] || 0,
      remaining: Math.max(0, allocated[type] - (used[type] || 0))
    }
  })

  return balance
}

module.exports = {
  createLeaveRequest,
  getAllLeaves,
  getMyLeaves,
  updateLeaveStatus,
  cancelLeave,
  getLeaveBalance
}