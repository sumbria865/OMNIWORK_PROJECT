const rateLimit = require('express-rate-limit')

const createAuthLimiter = (action) => rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  handler: (req, res) => {
    const seconds = Number(res.get('Retry-After'))
    const minutes = Math.max(1, Math.ceil(seconds / 60))
    res.status(429).json({
      success: false,
      message: `Too many ${action} attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
    })
  }
})

const authLimiter = createAuthLimiter('login')
const registrationLimiter = createAuthLimiter('registration')

const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many upload requests.'
  }
})

module.exports = { authLimiter, registrationLimiter, uploadLimiter }
