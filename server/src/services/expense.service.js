const prisma = require('../config/database')
const { getPagination, getPaginationMeta } = require('../utils/pagination.utils')
const emailService = require('./email.service')
const { getIO } = require('../config/socket')

const createExpense = async (data, userId, receiptUrl) => {
  const expense = await prisma.expense.create({
    data: {
      userId,
      title: data.title,
      description: data.description || null,
      amount: parseFloat(data.amount),
      category: data.category,
      receiptUrl: receiptUrl || null,
      status: 'PENDING'
    },
    include: {
      user: { select: { id: true, name: true, avatar: true } }
    }
  })
  return expense
}

const getAllExpenses = async (query) => {
  const { page, limit, skip } = getPagination(query)

  const where = {
    AND: [
      query.status   ? { status: query.status }             : {},
      query.category ? { category: query.category }         : {},
      query.userId   ? { userId: query.userId }             : {},
      query.startDate ? { createdAt: { gte: new Date(query.startDate) } } : {},
      query.endDate   ? { createdAt: { lte: new Date(query.endDate) } }   : {}
    ]
  }

  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.expense.count({ where })
  ])

  const totalAmount = await prisma.expense.aggregate({
    where,
    _sum: { amount: true }
  })

  return {
    expenses,
    meta: getPaginationMeta(total, page, limit),
    totalAmount: totalAmount._sum.amount || 0
  }
}

const getMyExpenses = async (userId, query) => {
  const { page, limit, skip } = getPagination(query)

  const where = {
    userId,
    AND: [
      query.status   ? { status: query.status }   : {},
      query.category ? { category: query.category } : {}
    ]
  }

  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.expense.count({ where })
  ])

  return { expenses, meta: getPaginationMeta(total, page, limit) }
}

const getExpenseById = async (id) => {
  const expense = await prisma.expense.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, avatar: true } }
    }
  })
  if (!expense) {
    const error = new Error('Expense not found')
    error.statusCode = 404
    throw error
  }
  return expense
}

const updateExpenseStatus = async (expenseId, status, approverId, remarks) => {
  const expense = await prisma.expense.findUnique({ where: { id: expenseId } })
  if (!expense) {
    const error = new Error('Expense not found')
    error.statusCode = 404
    throw error
  }
  if (expense.status !== 'PENDING') {
    const error = new Error('Only pending expenses can be updated')
    error.statusCode = 400
    throw error
  }

  const updated = await prisma.expense.update({
    where: { id: expenseId },
    data: {
      status,
      approvedBy: status === 'APPROVED' ? approverId : null,
      approvedAt: status === 'APPROVED' ? new Date() : null,
      rejectedBy: status === 'REJECTED' ? approverId : null,
      rejectedAt: status === 'REJECTED' ? new Date() : null,
      remarks: remarks || null
    },
    include: {
      user: { select: { id: true, name: true, email: true } }
    }
  })

  // Send email notification (non-fatal)
  try {
    await emailService.sendExpenseStatusEmail(updated.user, updated, status)
  } catch (emailErr) {
    console.warn('Expense status email failed (non-fatal):', emailErr.message)
  }

  // Real-time update to the expense owner
  try {
    const io = getIO()
    io.to(`user_${updated.userId}`).emit('expense_updated', {
      expense: updated,
      action: status === 'APPROVED' ? 'approved' : 'rejected'
    })
  } catch (socketErr) {
    console.warn('Socket emit failed (non-fatal):', socketErr.message)
  }

  return updated
}

// ── NEW: Mark an approved expense as reimbursed (payment made) ──────────────
const reimburseExpense = async (expenseId, reimbursedById, remarks) => {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: { user: { select: { id: true, name: true, email: true } } }
  })

  if (!expense) {
    const error = new Error('Expense not found')
    error.statusCode = 404
    throw error
  }

  if (expense.status !== 'APPROVED') {
    const error = new Error('Only approved expenses can be reimbursed')
    error.statusCode = 400
    throw error
  }

  const updated = await prisma.expense.update({
    where: { id: expenseId },
    data: {
      status: 'REIMBURSED',
      reimbursedBy: reimbursedById,
      reimbursedAt: new Date(),
      remarks: remarks || expense.remarks || null
    },
    include: {
      user: { select: { id: true, name: true, email: true } }
    }
  })

  // Send reimbursement email to the employee
  try {
    await emailService.sendExpenseReimbursedEmail(updated.user, updated)
  } catch (emailErr) {
    console.warn('Reimbursement email failed (non-fatal):', emailErr.message)
  }

  // Real-time notification to the expense owner
  try {
    const io = getIO()
    io.to(`user_${updated.userId}`).emit('expense_updated', {
      expense: updated,
      action: 'reimbursed'
    })
    // Also broadcast so admin/manager dashboards refresh
    io.emit('expense_reimbursed', {
      expenseId: updated.id,
      userId: updated.userId,
      amount: updated.amount
    })
  } catch (socketErr) {
    console.warn('Socket emit failed (non-fatal):', socketErr.message)
  }

  return updated
}

const deleteExpense = async (id, userId, userRole) => {
  const expense = await prisma.expense.findUnique({ where: { id } })
  if (!expense) {
    const error = new Error('Expense not found')
    error.statusCode = 404
    throw error
  }
  if (expense.userId !== userId && userRole !== 'ADMIN') {
    const error = new Error('You can only delete your own expenses')
    error.statusCode = 403
    throw error
  }
  if (expense.status !== 'PENDING') {
    const error = new Error('Only pending expenses can be deleted')
    error.statusCode = 400
    throw error
  }
  await prisma.expense.delete({ where: { id } })
  return { message: 'Expense deleted successfully' }
}

const getExpenseSummary = async (userId) => {
  const currentYear = new Date().getFullYear()
  const startOfYear = new Date(currentYear, 0, 1)

  const expenses = await prisma.expense.findMany({
    where: { userId, createdAt: { gte: startOfYear } }
  })

  return {
    total:          expenses.length,
    pending:        expenses.filter(e => e.status === 'PENDING').length,
    approved:       expenses.filter(e => e.status === 'APPROVED').length,
    rejected:       expenses.filter(e => e.status === 'REJECTED').length,
    reimbursed:     expenses.filter(e => e.status === 'REIMBURSED').length,
    totalAmount:    expenses.reduce((sum, e) => sum + e.amount, 0),
    approvedAmount: expenses
      .filter(e => e.status === 'APPROVED' || e.status === 'REIMBURSED')
      .reduce((sum, e) => sum + e.amount, 0),
    reimbursedAmount: expenses
      .filter(e => e.status === 'REIMBURSED')
      .reduce((sum, e) => sum + e.amount, 0)
  }
}

module.exports = {
  createExpense,
  getAllExpenses,
  getMyExpenses,
  getExpenseById,
  updateExpenseStatus,
  reimburseExpense,
  deleteExpense,
  getExpenseSummary
}