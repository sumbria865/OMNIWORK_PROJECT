const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = new Set()
    if (process.env.CLIENT_URL) {
      allowedOrigins.add(process.env.CLIENT_URL.trim().replace(/\/+$/, ''))
    }
    if (process.env.RENDER === 'true' || process.env.NODE_ENV === 'production') {
      allowedOrigins.add('https://omniwork-project-xsrb.vercel.app')
    }
    const isLocalDevelopmentOrigin =
      origin && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)

    if (
      !origin ||
      allowedOrigins.has(origin) ||
      (process.env.NODE_ENV !== 'production' && isLocalDevelopmentOrigin)
    ) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}

module.exports = corsOptions
