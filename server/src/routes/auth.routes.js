const router = require('express').Router()
const { register, login, getMe, logout } = require('../controllers/auth.controller')
const { registerValidator, loginValidator } = require('../validators/auth.validator')
const { validate } = require('../middleware/validate.middleware')
const { authMiddleware } = require('../middleware/auth.middleware')
const { authLimiter, registrationLimiter } = require('../middleware/rateLimit.middleware')
const passport = require('../config/passport')
const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').trim().replace(/\/+$/, '')
const frontend = process.env.RENDER_EXTERNAL_URL && /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(clientUrl)
  ? 'https://omniwork-project-xsrb.vercel.app'
  : clientUrl

// Existing routes
router.post('/register', registrationLimiter, registerValidator, validate, register)
router.post('/login', authLimiter, loginValidator, validate, login)
router.get('/me', authMiddleware, getMe)
router.post('/logout', authMiddleware, logout)

// Google OAuth routes
router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email'],
  session: false
}))

router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${frontend}/login` }),
  (req, res) => {
    const token = req.user.token
    const user = encodeURIComponent(JSON.stringify(req.user.user))
    res.redirect(`${frontend}/auth/google/success#token=${token}&user=${user}`)
  }
)

module.exports = router
