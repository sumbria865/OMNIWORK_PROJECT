const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
})

const sendEmail = async ({ to, subject, html }) => {
  try {
    const mailOptions = {
      from: `OmniWork <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    }
    const info = await transporter.sendMail(mailOptions)
    console.log('Email sent:', info.messageId)
    return info
  } catch (err) {
    console.error('Email error:', err.message)
  }
}

const sendWelcomeEmail = async (user) => {
  await sendEmail({
    to: user.email,
    subject: 'Welcome to OmniWork',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6366f1;">Welcome to OmniWork, ${user.name}!</h2>
        <p>Your account has been created successfully.</p>
        <p>You can now log in and start managing your projects and team.</p>
        <a href="${process.env.CLIENT_URL}/login"
           style="background: #6366f1; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; display: inline-block; margin-top: 16px;">
          Go to OmniWork
        </a>
        <p style="color: #6b7280; margin-top: 24px; font-size: 13px;">
          If you did not create this account please ignore this email.
        </p>
      </div>
    `
  })
}

const sendLeaveStatusEmail = async (user, leave, status) => {
  await sendEmail({
    to: user.email,
    subject: `Leave Request ${status} — OmniWork`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6366f1;">Leave Request ${status}</h2>
        <p>Hi ${user.name},</p>
        <p>Your leave request has been <strong>${status.toLowerCase()}</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Leave Type</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${leave.leaveType}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">From</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${new Date(leave.startDate).toDateString()}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">To</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${new Date(leave.endDate).toDateString()}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Total Days</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${leave.totalDays}</td>
          </tr>
        </table>
        <a href="${process.env.CLIENT_URL}/leaves"
           style="background: #6366f1; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; display: inline-block; margin-top: 16px;">
          View Leave Details
        </a>
      </div>
    `
  })
}

const sendExpenseStatusEmail = async (user, expense, status) => {
  const isApproved = status === 'APPROVED'
  const color = isApproved ? '#10b981' : '#ef4444'
  const label = isApproved ? 'Approved ✓' : 'Rejected ✗'

  await sendEmail({
    to: user.email,
    subject: `Expense ${label} — OmniWork`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <div style="background: ${color}18; border-left: 4px solid ${color}; padding: 16px; border-radius: 8px; margin-bottom: 24px;">
          <h2 style="color: ${color}; margin: 0;">Expense ${label}</h2>
        </div>
        <p style="color: #374151;">Hi <strong>${user.name}</strong>,</p>
        <p style="color: #374151;">
          Your expense request has been <strong style="color: ${color};">${status.toLowerCase()}</strong>.
        </p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
          <tr style="background: #f9fafb;">
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Title</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${expense.title}</td>
          </tr>
          <tr>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Amount</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">₹${expense.amount.toLocaleString('en-IN')}</td>
          </tr>
          <tr style="background: #f9fafb;">
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Category</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${expense.category}</td>
          </tr>
          ${expense.remarks ? `
          <tr>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Remarks</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${expense.remarks}</td>
          </tr>` : ''}
        </table>
        ${isApproved ? `
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 12px; margin-top: 16px;">
          <p style="color: #166534; margin: 0; font-size: 14px;">
            ✓ Your expense has been approved. Reimbursement will be processed shortly.
          </p>
        </div>` : ''}
        <a href="${process.env.CLIENT_URL}/expenses"
           style="background: #6366f1; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; display: inline-block; margin-top: 20px;">
          View My Expenses
        </a>
        <p style="color: #9ca3af; margin-top: 24px; font-size: 12px;">
          This is an automated notification from OmniWork.
        </p>
      </div>
    `
  })
}

// NEW: Sent when admin/manager marks expense as REIMBURSED (payment made)
const sendExpenseReimbursedEmail = async (user, expense) => {
  await sendEmail({
    to: user.email,
    subject: `💸 Expense Reimbursed — ₹${expense.amount.toLocaleString('en-IN')} Paid — OmniWork`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">

        <!-- Header banner -->
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6);
                    border-radius: 12px; padding: 28px 24px; text-align: center; margin-bottom: 28px;">
          <div style="font-size: 40px; margin-bottom: 8px;">💸</div>
          <h1 style="color: white; margin: 0; font-size: 22px;">Payment Sent!</h1>
          <p style="color: #c7d2fe; margin: 8px 0 0; font-size: 14px;">Your expense has been reimbursed</p>
        </div>

        <p style="color: #374151; font-size: 15px;">Hi <strong>${user.name}</strong>,</p>
        <p style="color: #374151; font-size: 15px;">
          Great news! Your expense reimbursement of
          <strong style="color: #6366f1; font-size: 18px;">₹${expense.amount.toLocaleString('en-IN')}</strong>
          has been processed and the payment has been made to you.
        </p>

        <!-- Amount highlight -->
        <div style="background: #f5f3ff; border: 2px solid #6366f1; border-radius: 12px;
                    padding: 20px; text-align: center; margin: 20px 0;">
          <p style="color: #6b7280; margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;">
            Amount Reimbursed
          </p>
          <p style="color: #6366f1; font-size: 32px; font-weight: 700; margin: 0;">
            ₹${expense.amount.toLocaleString('en-IN')}
          </p>
        </div>

        <!-- Expense details table -->
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
          <tr style="background: #f9fafb;">
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151; width: 35%;">Expense Title</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${expense.title}</td>
          </tr>
          <tr>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Category</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${expense.category}</td>
          </tr>
          <tr style="background: #f9fafb;">
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Reimbursed On</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${new Date(expense.reimbursedAt).toDateString()}</td>
          </tr>
          ${expense.remarks ? `
          <tr>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; font-weight: 600; color: #374151;">Note</td>
            <td style="padding: 10px 12px; border: 1px solid #e5e7eb; color: #374151;">${expense.remarks}</td>
          </tr>` : ''}
        </table>

        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px;
                    padding: 12px 16px; margin-top: 20px;">
          <p style="color: #166534; margin: 0; font-size: 13px;">
            ✓ Please check your bank account or the payment method on file.
            If you have any questions, contact your manager or HR.
          </p>
        </div>

        <a href="${process.env.CLIENT_URL}/expenses"
           style="background: #6366f1; color: white; padding: 12px 28px;
                  border-radius: 8px; text-decoration: none; display: inline-block; margin-top: 24px;
                  font-weight: 600;">
          View Expense History
        </a>

        <p style="color: #9ca3af; margin-top: 28px; font-size: 12px; border-top: 1px solid #f3f4f6; padding-top: 16px;">
          This is an automated notification from OmniWork. Please do not reply to this email.
        </p>
      </div>
    `
  })
}

const sendTaskAssignedEmail = async (user, task, project) => {
  await sendEmail({
    to: user.email,
    subject: `New Task Assigned — ${task.title}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6366f1;">New Task Assigned</h2>
        <p>Hi ${user.name},</p>
        <p>A new task has been assigned to you in <strong>${project.name}</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Task</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${task.title}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Priority</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${task.priority}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: 600;">Due Date</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${task.dueDate ? new Date(task.dueDate).toDateString() : 'No due date'}</td>
          </tr>
        </table>
        <a href="${process.env.CLIENT_URL}/tasks/${task.id}"
           style="background: #6366f1; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; display: inline-block; margin-top: 16px;">
          View Task
        </a>
      </div>
    `
  })
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendLeaveStatusEmail,
  sendExpenseStatusEmail,
  sendExpenseReimbursedEmail,
  sendTaskAssignedEmail
}