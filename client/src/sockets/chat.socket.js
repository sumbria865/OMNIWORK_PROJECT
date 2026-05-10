const prisma = require('../config/database')

module.exports = (io, socket) => {

  // ── Room join/leave ──────────────────────────────────────────
  socket.on('join_room', async (roomId) => {
    try {
      socket.join(roomId)
      socket.to(roomId).emit('user_joined', { userId: socket.userId, roomId, timestamp: new Date() })
    } catch (err) { console.error('join_room error:', err.message) }
  })

  socket.on('leave_room', (roomId) => {
    socket.leave(roomId)
    socket.to(roomId).emit('user_left', { userId: socket.userId, roomId, timestamp: new Date() })
  })

  // ── Send message (now supports replyToId) ───────────────────
  socket.on('send_message', async (data) => {
    try {
      const { roomId, content, fileUrl, fileType, replyToId } = data

      const room = await prisma.chatRoom.findUnique({ where: { id: roomId } })
      if (!room) return

      // Build replyTo snapshot so frontend can render inline preview
      let replyTo = null
      if (replyToId) {
        const parent = await prisma.message.findUnique({
          where: { id: replyToId },
          include: { sender: { select: { id: true, name: true } } }
        })
        if (parent) {
          replyTo = { id: parent.id, content: parent.content, senderName: parent.sender.name }
        }
      }

      const message = await prisma.message.create({
        data: {
          roomId,
          senderId: socket.userId,
          content,
          fileUrl:   fileUrl   || null,
          fileType:  fileType  || null,
          replyToId: replyToId || null
        },
        include: {
          sender: { select: { id: true, name: true, avatar: true } }
        }
      })

      // Attach replyTo snapshot for real-time receivers
      io.to(roomId).emit('new_message', { ...message, replyTo })
    } catch (err) {
      console.error('send_message error:', err.message)
      socket.emit('message_error', { error: err.message })
    }
  })

  // ── Typing ───────────────────────────────────────────────────
  socket.on('typing_start', (data) => {
    socket.to(data.roomId).emit('user_typing', { userId: socket.userId, roomId: data.roomId })
  })
  socket.on('typing_stop', (data) => {
    socket.to(data.roomId).emit('user_stopped_typing', { userId: socket.userId, roomId: data.roomId })
  })

  // ── Delete message ───────────────────────────────────────────
  socket.on('delete_message', async (data) => {
    try {
      const { messageId, roomId } = data
      const message = await prisma.message.findUnique({ where: { id: messageId } })
      if (!message) return
      if (message.senderId !== socket.userId && socket.userRole !== 'ADMIN') return

      await prisma.message.update({
        where: { id: messageId },
        data: { isDeleted: true, content: 'This message was deleted' }
      })

      io.to(roomId).emit('message_deleted', { messageId, roomId })
    } catch (err) { console.error('delete_message error:', err.message) }
  })

  // ── Pin / unpin message (Admin/Manager only) ─────────────────
  socket.on('pin_message', async (data) => {
    try {
      const { messageId, roomId, isPinned } = data
      if (socket.userRole !== 'ADMIN' && socket.userRole !== 'MANAGER') return

      await prisma.message.update({
        where: { id: messageId },
        data: { isPinned: !!isPinned }
      })

      io.to(roomId).emit('message_pinned', { messageId, isPinned: !!isPinned, roomId })
    } catch (err) { console.error('pin_message error:', err.message) }
  })

  // ── Emoji reactions ──────────────────────────────────────────
  socket.on('add_reaction', async (data) => {
    try {
      const { messageId, emoji, roomId, userName } = data

      // Store reaction — using a simple JSON push on the message
      const message = await prisma.message.findUnique({ where: { id: messageId } })
      if (!message) return

      const reactions = message.reactions || []
      const already = reactions.find(r => r.emoji === emoji && r.userId === socket.userId)
      if (already) return // idempotent

      const newReaction = { emoji, userId: socket.userId, userName }
      await prisma.message.update({
        where: { id: messageId },
        data: { reactions: { push: newReaction } }
      })

      io.to(roomId).emit('reaction_added', { messageId, reaction: newReaction, roomId })
    } catch (err) { console.error('add_reaction error:', err.message) }
  })

  socket.on('remove_reaction', async (data) => {
    try {
      const { messageId, emoji, roomId } = data

      const message = await prisma.message.findUnique({ where: { id: messageId } })
      if (!message) return

      const reactions = (message.reactions || []).filter(
        r => !(r.emoji === emoji && r.userId === socket.userId)
      )
      await prisma.message.update({
        where: { id: messageId },
        data: { reactions }
      })

      io.to(roomId).emit('reaction_removed', { messageId, emoji, userId: socket.userId, roomId })
    } catch (err) { console.error('remove_reaction error:', err.message) }
  })

  // ── Mark read ─────────────────────────────────────────────────
  socket.on('mark_read', async (data) => {
    try {
      const { roomId } = data
      const messages = await prisma.message.findMany({
        where: { roomId, NOT: { readBy: { has: socket.userId } } }
      })
      await Promise.all(
        messages.map(msg =>
          prisma.message.update({ where: { id: msg.id }, data: { readBy: { push: socket.userId } } })
        )
      )
      socket.to(roomId).emit('messages_read', { userId: socket.userId, roomId })
    } catch (err) { console.error('mark_read error:', err.message) }
  })

  // ── Google Meet VC ────────────────────────────────────────────
  // Admin/Manager/anyone starts a meet — broadcast the link to the room
  socket.on('start_meet', (data) => {
    try {
      const { roomId, meetUrl, startedBy, startedByName } = data
      // Broadcast to everyone else in the room
      socket.to(roomId).emit('meet_started', { roomId, meetUrl, startedBy, startedByName })
      console.log(`Meet started in room ${roomId} by ${startedByName}: ${meetUrl}`)
    } catch (err) { console.error('start_meet error:', err.message) }
  })

  socket.on('end_meet', (data) => {
    try {
      const { roomId } = data
      io.to(roomId).emit('meet_ended', { roomId })
      console.log(`Meet ended in room ${roomId}`)
    } catch (err) { console.error('end_meet error:', err.message) }
  })

  // ── Online presence ───────────────────────────────────────────
  socket.on('get_online_users', () => {
    const onlineUserIds = Array.from(io.sockets.sockets.values())
      .map(s => s.userId)
      .filter(Boolean)
    socket.emit('online_users', { users: [...new Set(onlineUserIds)] })
  })
}