const http = require('http')
const path = require('path')
const resolveAtlasUrl = require('./config/resolveAtlasUrl')

require('dotenv').config({ path: path.resolve(__dirname, '../.env') })

async function start() {
  if (process.env.DATABASE_URL) {
    process.env.DATABASE_URL = await resolveAtlasUrl(process.env.DATABASE_URL)
  }
  const prisma = require('./config/database')
  await prisma.$connect()
  console.log('MongoDB connected via Prisma')

  const app = require('./app')
  const { initSocket } = require('./config/socket')
  const port = process.env.PORT || 5000
  const server = http.createServer(app)
  initSocket(server)

  server.listen(port, () => {
    console.log(`OmniWork server running on port ${port}`)
    console.log(`Health check: http://localhost:${port}/api/health`)
  })

  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err.message)
    server.close(() => process.exit(1))
  })
}

start().catch((err) => {
  console.error('Server startup failed:', err.message)
  process.exit(1)
})
