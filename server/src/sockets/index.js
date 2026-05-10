const chatSocket         = require('./chat.socket')
const notificationSocket = require('./notification.socket')
const presenceSocket     = require('./presence.socket')
const taskSocket         = require('./task.socket')

let _io = null

const initSockets = (io) => {
  _io = io

  io.on('connection', (socket) => {
    const userId = socket.handshake.auth?.userId || socket.userId

    // Join personal room so we can target this user with io.to(`user_${id}`)
    if (userId) {
      socket.join(`user_${userId}`)
      socket.userId = userId
      console.log(`Socket: User ${userId} joined room user_${userId}`)
    }

    chatSocket(io, socket)
    notificationSocket(io, socket)
    presenceSocket(io, socket)
    taskSocket(io, socket)

    socket.on('disconnect', () => {
      console.log(`Socket: User ${userId} disconnected`)
    })
  })
}

// Call this from services to push a notification to a specific user
const emitNotification = (userId, notification) => {
  if (_io) {
    _io.to(`user_${userId}`).emit('new_notification', notification)
  }
}

module.exports = { initSockets, emitNotification }