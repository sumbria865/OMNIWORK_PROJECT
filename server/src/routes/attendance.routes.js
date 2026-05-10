const router = require('express').Router()
const {
  checkIn,
  checkOut,
  getMyAttendance,
  getEmployeeAttendance,
  getAllAttendance,
  getMyAttendanceSummary,
  getTodayStatus,
  getTodayOverview,
  markManualAttendance
} = require('../controllers/attendance.controller')
const { authMiddleware } = require('../middleware/auth.middleware')
const { authorizeRoles } = require('../middleware/rbac.middleware')

router.use(authMiddleware)

// Employee routes
router.post('/checkin',      checkIn)
router.post('/checkout',     checkOut)
router.get('/me',            getMyAttendance)
router.get('/me/summary',    getMyAttendanceSummary)
router.get('/today',         getTodayStatus)

// Admin and manager routes
router.get('/overview/today', authorizeRoles('ADMIN', 'MANAGER'), getTodayOverview)
router.get('/',               authorizeRoles('ADMIN', 'MANAGER'), getAllAttendance)
router.get('/employee/:employeeId', authorizeRoles('ADMIN', 'MANAGER'), getEmployeeAttendance)
router.post('/manual',        authorizeRoles('ADMIN', 'MANAGER'), markManualAttendance)

module.exports = router