import { useState, useEffect, useRef, useCallback } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { formatRelative } from '../../utils/formatDate'
import { getAvatarUrl } from '../../utils/helpers'
import {
  Send, Plus, X, Loader2, MessageSquare, Hash, Paperclip,
  FileText, Download, Video, Pin, Smile, CornerDownRight,
  Users, Circle
} from 'lucide-react'
import toast from 'react-hot-toast'

/* ── Types ──────────────────────────────────────────────────── */
interface ChatRoom {
  id: string
  name: string
  type: string
  messages: {
    id: string
    content: string
    sender: { id: string; name: string; avatar: string | null }
    createdAt: string
  }[]
}

interface Reaction { emoji: string; userId: string; userName: string }

interface Message {
  id: string
  content: string
  senderId: string
  roomId: string
  isDeleted: boolean
  createdAt: string
  fileUrl?: string | null
  fileType?: string | null
  isPinned?: boolean
  reactions?: Reaction[]
  replyTo?: { id: string; content: string; senderName: string } | null
  sender: { id: string; name: string; avatar: string | null }
}

interface MeetCall {
  roomId: string
  meetUrl: string
  startedBy: string
  startedByName: string
}

/* ── Constants ──────────────────────────────────────────────── */
const EMOJI_LIST = ['👍','❤️','😂','😮','😢','🔥','✅','👏','🎉','💯']

/* ── Helpers ─────────────────────────────────────────────────  */
function generateMeetCode() {
  const chars = 'abcdefghijklmnopqrstuvwxyz'
  const seg = (n: number) => Array.from({length:n}, () => chars[Math.floor(Math.random()*chars.length)]).join('')
  return `${seg(3)}-${seg(4)}-${seg(3)}`
}

/* ── Component ──────────────────────────────────────────────── */
export default function ChatRoom() {
  const { user } = useAuth()
  const { socket } = useSocket()

  const [rooms, setRooms]               = useState<ChatRoom[]>([])
  const [activeRoom, setActiveRoom]     = useState<ChatRoom | null>(null)
  const [messages, setMessages]         = useState<Message[]>([])
  const [newMessage, setNewMessage]     = useState('')
  const [isLoading, setIsLoading]       = useState(true)
  const [sending, setSending]           = useState(false)
  const [typingUsers, setTypingUsers]   = useState<string[]>([])
  const [onlineUsers, setOnlineUsers]   = useState<string[]>([])
  const [unreadCounts, setUnreadCounts] = useState<Record<string,number>>({})
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [roomName, setRoomName]         = useState('')
  const [creating, setCreating]         = useState(false)
  const [pinnedMessages, setPinnedMessages] = useState<Message[]>([])
  const [showPinned, setShowPinned]     = useState(false)
  const [showMembers, setShowMembers]   = useState(false)
  const [replyTo, setReplyTo]           = useState<Message | null>(null)
  const [emojiPickerFor, setEmojiPickerFor] = useState<string | null>(null)
  const [activeMeet, setActiveMeet]     = useState<MeetCall | null>(null)
  const [incomingMeet, setIncomingMeet] = useState<MeetCall | null>(null)

  const messagesEndRef   = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fileInputRef     = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [filePreview, setFilePreview]   = useState<string | null>(null)
  const [uploadingFile, setUploadingFile] = useState(false)

  /* ── Data fetching ────────────────────────────────────────── */
  useEffect(() => { fetchRooms() }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  /* ── Socket listeners ─────────────────────────────────────── */
  useEffect(() => {
    if (!socket || !activeRoom) return

    const joinRoom = () => {
      socket.emit('join_room', activeRoom.id)
      socket.emit('get_online_users')
    }
    socket.on('connect', joinRoom)

    socket.on('new_message', (message: Message) => {
      if (message.roomId === activeRoom.id) {
        setMessages(prev => [...prev, message])
      } else {
        setUnreadCounts(prev => ({ ...prev, [message.roomId]: (prev[message.roomId] || 0) + 1 }))
      }
    })

    socket.on('user_typing', ({ userId }: { userId: string }) => {
      if (userId !== user?.id) setTypingUsers(prev => [...new Set([...prev, userId])])
    })
    socket.on('user_stopped_typing', ({ userId }: { userId: string }) => {
      setTypingUsers(prev => prev.filter(id => id !== userId))
    })
    socket.on('message_deleted', ({ messageId }: { messageId: string }) => {
      setMessages(prev => prev.map(m =>
        m.id === messageId ? { ...m, isDeleted: true, content: 'This message was deleted' } : m
      ))
    })
    socket.on('message_pinned', ({ messageId, isPinned }: { messageId: string; isPinned: boolean }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isPinned } : m))
      if (isPinned) {
        const msg = messages.find(m => m.id === messageId)
        if (msg) setPinnedMessages(prev => [...prev, { ...msg, isPinned: true }])
      } else {
        setPinnedMessages(prev => prev.filter(m => m.id !== messageId))
      }
    })
    socket.on('reaction_added', ({ messageId, reaction }: { messageId: string; reaction: Reaction }) => {
      setMessages(prev => prev.map(m =>
        m.id === messageId
          ? { ...m, reactions: [...(m.reactions || []), reaction] }
          : m
      ))
    })
    socket.on('reaction_removed', ({ messageId, emoji, userId }: { messageId: string; emoji: string; userId: string }) => {
      setMessages(prev => prev.map(m =>
        m.id === messageId
          ? { ...m, reactions: (m.reactions || []).filter(r => !(r.emoji === emoji && r.userId === userId)) }
          : m
      ))
    })
    // Google Meet VC events
    socket.on('meet_started', (call: MeetCall) => {
      if (call.roomId === activeRoom.id && call.startedBy !== user?.id) {
        setIncomingMeet(call)
      }
    })
    socket.on('meet_ended', ({ roomId }: { roomId: string }) => {
      if (roomId === activeRoom.id) {
        setActiveMeet(null)
        setIncomingMeet(null)
      }
    })
    // Online presence
    socket.on('online_users', (users: { userId: string }[]) => {
      setOnlineUsers(users.map(user => user.userId))
    })
    socket.on('user_online',  ({ userId }: { userId: string }) => setOnlineUsers(prev => [...new Set([...prev, userId])]))
    socket.on('user_offline', ({ userId }: { userId: string }) => setOnlineUsers(prev => prev.filter(id => id !== userId)))
    if (socket.connected) joinRoom()

    return () => {
      socket.off('connect', joinRoom)
      if (socket.connected) socket.emit('leave_room', activeRoom.id)
      ;['new_message','user_typing','user_stopped_typing','message_deleted',
        'message_pinned','reaction_added','reaction_removed',
        'meet_started','meet_ended','online_users','user_online','user_offline'
      ].forEach(e => socket.off(e))
    }
  }, [socket, activeRoom])

  /* ── API calls ────────────────────────────────────────────── */
  const fetchRooms = async () => {
    try {
      setIsLoading(true)
      const res = await api.get('/chat/rooms')
      setRooms(res.data.data.rooms)
    } catch { toast.error('Failed to fetch chat rooms') }
    finally { setIsLoading(false) }
  }

  const fetchMessages = async (roomId: string) => {
    try {
      const res = await api.get(`/chat/rooms/${roomId}/messages?limit=50`)
      const msgs: Message[] = res.data.data.messages
      setMessages(msgs)
      setPinnedMessages(msgs.filter(m => m.isPinned))
    } catch { toast.error('Failed to fetch messages') }
  }

  const handleRoomSelect = (room: ChatRoom) => {
    setActiveRoom(room)
    setMessages([])
    setReplyTo(null)
    setActiveMeet(null)
    setIncomingMeet(null)
    setUnreadCounts(prev => ({ ...prev, [room.id]: 0 }))
    fetchMessages(room.id)
    socket?.emit('mark_read', { roomId: room.id })
  }

  /* ── File handling ────────────────────────────────────────── */
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) { toast.error('File must be under 10MB'); return }
    setSelectedFile(file)
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = () => setFilePreview(reader.result as string)
      reader.readAsDataURL(file)
    } else { setFilePreview(null) }
  }

  const handleRemoveFile = () => {
    setSelectedFile(null); setFilePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const uploadFile = async (file: File) => {
    const fd = new FormData(); fd.append('file', file)
    const res = await api.post('/upload/single', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    return { url: res.data.data.url, fileType: res.data.data.mimetype }
  }

  /* ── Send message ─────────────────────────────────────────── */
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() && !selectedFile) return
    if (!activeRoom) return
    if (!socket?.connected) return toast.error('Chat is reconnecting. Please try again shortly.')
    setSending(true)
    try {
      let fileUrl = null, fileType = null
      if (selectedFile) {
        setUploadingFile(true)
        const uploaded = await uploadFile(selectedFile)
        fileUrl = uploaded.url; fileType = uploaded.fileType
        setUploadingFile(false)
      }
      socket?.emit('send_message', {
        roomId: activeRoom.id,
        content: newMessage.trim() || (selectedFile ? selectedFile.name : ''),
        fileUrl, fileType,
        replyToId: replyTo?.id || null
      })
      setNewMessage(''); handleRemoveFile(); setReplyTo(null)
    } catch { toast.error('Failed to send message') }
    finally { setSending(false); setUploadingFile(false) }
  }

  /* ── Typing ───────────────────────────────────────────────── */
  const handleTyping = () => {
    if (!socket || !activeRoom) return
    socket.emit('typing_start', { roomId: activeRoom.id })
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing_stop', { roomId: activeRoom.id })
    }, 2000)
  }

  /* ── Delete ───────────────────────────────────────────────── */
  const handleDeleteMessage = (messageId: string) => {
    socket?.emit('delete_message', { messageId, roomId: activeRoom!.id })
    setMessages(prev => prev.map(m =>
      m.id === messageId ? { ...m, isDeleted: true, content: 'This message was deleted' } : m
    ))
  }

  /* ── Pin ──────────────────────────────────────────────────── */
  const handlePin = (message: Message) => {
    const isPinned = !message.isPinned
    socket?.emit('pin_message', { messageId: message.id, roomId: activeRoom!.id, isPinned })
    setMessages(prev => prev.map(m => m.id === message.id ? { ...m, isPinned } : m))
    if (isPinned) {
      setPinnedMessages(prev => [...prev, { ...message, isPinned: true }])
      toast.success('Message pinned')
    } else {
      setPinnedMessages(prev => prev.filter(m => m.id !== message.id))
      toast.success('Message unpinned')
    }
  }

  /* ── Reactions ────────────────────────────────────────────── */
  const handleReaction = (messageId: string, emoji: string) => {
    const msg = messages.find(m => m.id === messageId)
    const existing = msg?.reactions?.find(r => r.emoji === emoji && r.userId === user!.id)
    if (existing) {
      socket?.emit('remove_reaction', { messageId, emoji, roomId: activeRoom!.id })
      setMessages(prev => prev.map(m =>
        m.id === messageId
          ? { ...m, reactions: (m.reactions || []).filter(r => !(r.emoji === emoji && r.userId === user!.id)) }
          : m
      ))
    } else {
      socket?.emit('add_reaction', { messageId, emoji, roomId: activeRoom!.id, userName: user!.name })
      setMessages(prev => prev.map(m =>
        m.id === messageId
          ? { ...m, reactions: [...(m.reactions || []), { emoji, userId: user!.id, userName: user!.name }] }
          : m
      ))
    }
    setEmojiPickerFor(null)
  }

  /* ── Google Meet VC ───────────────────────────────────────── */
  const handleStartMeet = () => {
    if (!activeRoom) return
    const code = generateMeetCode()
    const meetUrl = `https://meet.google.com/${code}`
    const call: MeetCall = {
      roomId: activeRoom.id,
      meetUrl,
      startedBy: user!.id,
      startedByName: user!.name
    }
    socket?.emit('start_meet', call)
    setActiveMeet(call)
    // Post a system message in chat
    socket?.emit('send_message', {
      roomId: activeRoom.id,
      content: `📹 ${user!.name} started a Google Meet call. Join: ${meetUrl}`,
      fileUrl: null, fileType: null, replyToId: null
    })
    window.open(meetUrl, '_blank')
  }

  const handleEndMeet = () => {
    socket?.emit('end_meet', { roomId: activeRoom!.id })
    setActiveMeet(null)
  }

  const handleJoinMeet = () => {
    if (incomingMeet) {
      window.open(incomingMeet.meetUrl, '_blank')
      setIncomingMeet(null)
    }
  }

  /* ── Create room ──────────────────────────────────────────── */
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault(); setCreating(true)
    try {
      await api.post('/chat/rooms', { name: roomName, type: 'GROUP' })
      toast.success('Chat room created')
      setShowCreateRoom(false); setRoomName(''); fetchRooms()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create room')
    } finally { setCreating(false) }
  }

  /* ── Group reactions by emoji ─────────────────────────────── */
  const groupReactions = (reactions: Reaction[] = []) => {
    const map: Record<string, { count: number; users: string[]; mine: boolean }> = {}
    reactions.forEach(r => {
      if (!map[r.emoji]) map[r.emoji] = { count: 0, users: [], mine: false }
      map[r.emoji].count++
      map[r.emoji].users.push(r.userName)
      if (r.userId === user?.id) map[r.emoji].mine = true
    })
    return map
  }

  /* ── Loading ──────────────────────────────────────────────── */
  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 size={24} className="animate-spin text-brand-400" />
    </div>
  )

  /* ── Render ───────────────────────────────────────────────── */
  return (
    <div className="flex h-[calc(100vh-120px)] gap-0 animate-fade-in rounded-xl overflow-hidden border border-surface-border">

      {/* ── Sidebar ──────────────────────────────────────────── */}
      <div className="w-64 flex-shrink-0 bg-surface border-r border-surface-border flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-surface-border">
          <h3 className="text-gray-200 font-semibold text-sm">Channels</h3>
          {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
            <button onClick={() => setShowCreateRoom(true)} className="p-1.5 text-gray-600 hover:text-brand-400 hover:bg-brand-500/10 rounded-lg transition-colors">
              <Plus size={14} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {rooms.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare size={24} className="text-gray-700 mx-auto mb-2" />
              <p className="text-gray-600 text-xs">No channels yet</p>
            </div>
          ) : rooms.map(room => (
            <button
              key={room.id}
              onClick={() => handleRoomSelect(room)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all ${
                activeRoom?.id === room.id
                  ? 'bg-brand-500/10 text-brand-400'
                  : 'text-gray-500 hover:text-gray-200 hover:bg-surface-hover'
              }`}
            >
              <Hash size={14} className="flex-shrink-0" />
              <span className="text-sm font-medium truncate flex-1">{room.name}</span>
              {unreadCounts[room.id] > 0 && (
                <span className="flex-shrink-0 min-w-[18px] h-[18px] bg-brand-500 rounded-full text-white text-xs flex items-center justify-center px-1">
                  {unreadCounts[room.id] > 99 ? '99+' : unreadCounts[room.id]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Online users section */}
        <div className="border-t border-surface-border p-3">
          <p className="text-gray-600 text-xs uppercase tracking-wider mb-2">Online — {onlineUsers.length}</p>
          <div className="flex items-center gap-1.5">
            <Circle size={8} className="text-green-400 fill-green-400" />
            <span className="text-gray-400 text-xs truncate">{user?.name} (you)</span>
          </div>
        </div>
      </div>

      {/* ── Main area ────────────────────────────────────────── */}
      {activeRoom ? (
        <div className="flex-1 flex flex-col bg-[#0a0a0c] min-w-0">

          {/* Room header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-surface-border bg-surface flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-brand-500/10 rounded-lg flex items-center justify-center">
                <Hash size={15} className="text-brand-400" />
              </div>
              <div>
                <h3 className="text-gray-100 font-semibold text-sm">{activeRoom.name}</h3>
                <p className="text-gray-600 text-xs">{messages.length} messages</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Pinned */}
              {pinnedMessages.length > 0 && (
                <button
                  onClick={() => setShowPinned(!showPinned)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                    showPinned ? 'bg-yellow-500/10 text-yellow-400' : 'text-gray-500 hover:text-gray-300 hover:bg-surface-hover'
                  }`}
                >
                  <Pin size={13} /> {pinnedMessages.length} pinned
                </button>
              )}
              {/* Members */}
              <button
                onClick={() => setShowMembers(!showMembers)}
                className={`p-2 rounded-lg transition-colors ${showMembers ? 'bg-brand-500/10 text-brand-400' : 'text-gray-500 hover:text-gray-300 hover:bg-surface-hover'}`}
                title="Members"
              >
                <Users size={15} />
              </button>
              {/* Google Meet */}
              {activeMeet ? (
                <button
                  onClick={handleEndMeet}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg text-xs hover:bg-red-500/20 transition-colors"
                >
                  <Video size={13} /> End Call
                </button>
              ) : (
                <button
                  onClick={handleStartMeet}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded-lg text-xs hover:bg-green-500/20 transition-colors"
                >
                  <Video size={13} /> Start Meet
                </button>
              )}
            </div>
          </div>

          {/* Incoming meet banner */}
          {incomingMeet && (
            <div className="flex items-center justify-between px-5 py-3 bg-green-500/10 border-b border-green-500/20 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Video size={16} className="text-green-400" />
                <span className="text-green-300 text-sm font-medium">
                  {incomingMeet.startedByName} started a Google Meet call
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleJoinMeet} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs font-medium hover:bg-green-600 transition-colors">
                  <Video size={12} /> Join Now
                </button>
                <button onClick={() => setIncomingMeet(null)} className="p-1 text-gray-500 hover:text-gray-300">
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Active meet banner */}
          {activeMeet && (
            <div className="flex items-center justify-between px-5 py-2 bg-brand-500/10 border-b border-brand-500/20 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Video size={14} className="text-brand-400 animate-pulse" />
                <span className="text-brand-300 text-xs">Meeting in progress</span>
              </div>
              <button onClick={() => window.open(activeMeet.meetUrl, '_blank')} className="text-brand-400 text-xs hover:underline">
                Rejoin
              </button>
            </div>
          )}

          {/* Pinned messages panel */}
          {showPinned && pinnedMessages.length > 0 && (
            <div className="flex-shrink-0 bg-yellow-500/5 border-b border-yellow-500/20 p-4 space-y-2 max-h-40 overflow-y-auto">
              <p className="text-yellow-400 text-xs font-semibold flex items-center gap-1.5">
                <Pin size={12} /> Pinned Messages
              </p>
              {pinnedMessages.map(m => (
                <div key={m.id} className="flex items-start gap-2 text-xs">
                  <img src={getAvatarUrl(m.sender.avatar, m.sender.name)} alt="" className="w-5 h-5 rounded-full object-cover flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-gray-400 font-medium">{m.sender.name}: </span>
                    <span className="text-gray-500">{m.content}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3" onClick={() => setEmojiPickerFor(null)}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Hash size={40} className="text-gray-700 mb-4" />
                <h3 className="text-gray-500 font-medium">#{activeRoom.name}</h3>
                <p className="text-gray-600 text-sm mt-1">This is the beginning of this channel</p>
              </div>
            ) : messages.map((message, index) => {
              const isOwn = message.sender.id === user?.id
              const showAvatar = index === 0 || messages[index-1].sender.id !== message.sender.id
              const grouped = groupReactions(message.reactions)

              return (
                <div key={message.id} className={`flex items-end gap-2.5 group ${isOwn ? 'flex-row-reverse' : ''}`}>
                  {showAvatar && !isOwn ? (
                    <img src={getAvatarUrl(message.sender.avatar, message.sender.name)} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0 mb-1" />
                  ) : !isOwn ? <div className="w-7 flex-shrink-0" /> : null}

                  <div className={`max-w-xs lg:max-w-md space-y-1 flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                    {showAvatar && !isOwn && (
                      <span className="text-gray-600 text-xs px-1">{message.sender.name}</span>
                    )}

                    {/* Reply preview */}
                    {message.replyTo && (
                      <div className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border-l-2 border-brand-500 bg-brand-500/5 text-xs text-gray-500 max-w-full ${isOwn ? 'self-end' : ''}`}>
                        <CornerDownRight size={10} className="text-brand-400 flex-shrink-0" />
                        <span className="font-medium text-brand-400">{message.replyTo.senderName}:</span>
                        <span className="truncate">{message.replyTo.content}</span>
                      </div>
                    )}

                    <div className="relative">
                      <div className={`
                        relative px-4 py-2.5 rounded-2xl text-sm
                        ${isOwn ? 'bg-brand-500 text-white rounded-br-sm' : 'bg-surface-hover text-gray-200 rounded-bl-sm border border-surface-border'}
                        ${message.isDeleted ? 'opacity-50 italic' : ''}
                        ${message.isPinned ? 'ring-1 ring-yellow-500/40' : ''}
                      `}>
                        {message.fileUrl && !message.isDeleted && (
                          <div className="mb-2">
                            {message.fileType?.startsWith('image/') ? (
                              <img src={message.fileUrl} alt="shared" className="max-w-xs rounded-xl cursor-pointer" onClick={() => window.open(message.fileUrl!, '_blank')} />
                            ) : (
                              <a href={message.fileUrl} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-2 p-3 bg-black/20 rounded-xl hover:bg-black/30 transition-colors">
                                <FileText size={16} />
                                <span className="text-sm truncate max-w-[180px]">{message.content}</span>
                                <Download size={14} className="flex-shrink-0" />
                              </a>
                            )}
                          </div>
                        )}
                        {(!message.fileUrl || message.isDeleted) && message.content}
                        {message.isPinned && !message.isDeleted && (
                          <Pin size={10} className="absolute -top-1 -right-1 text-yellow-400" />
                        )}
                      </div>

                      {/* Hover actions */}
                      {!message.isDeleted && (
                        <div className={`absolute ${isOwn ? 'right-full mr-1' : 'left-full ml-1'} bottom-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5`}>
                          {/* Emoji */}
                          <div className="relative">
                            <button
                              onClick={e => { e.stopPropagation(); setEmojiPickerFor(emojiPickerFor === message.id ? null : message.id) }}
                              className="p-1.5 text-gray-600 hover:text-yellow-400 hover:bg-surface-hover rounded-lg transition-colors"
                            >
                              <Smile size={13} />
                            </button>
                            {emojiPickerFor === message.id && (
                              <div
                                className={`absolute bottom-8 ${isOwn ? 'right-0' : 'left-0'} bg-surface border border-surface-border rounded-xl p-2 flex gap-1 shadow-card z-20`}
                                onClick={e => e.stopPropagation()}
                              >
                                {EMOJI_LIST.map(emoji => (
                                  <button key={emoji} onClick={() => handleReaction(message.id, emoji)}
                                    className="hover:scale-125 transition-transform text-base p-0.5">{emoji}</button>
                                ))}
                              </div>
                            )}
                          </div>
                          {/* Reply */}
                          <button
                            onClick={() => setReplyTo(message)}
                            className="p-1.5 text-gray-600 hover:text-brand-400 hover:bg-surface-hover rounded-lg transition-colors"
                          >
                            <CornerDownRight size={13} />
                          </button>
                          {/* Pin */}
                          {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
                            <button
                              onClick={() => handlePin(message)}
                              className={`p-1.5 rounded-lg transition-colors ${message.isPinned ? 'text-yellow-400 hover:bg-yellow-500/10' : 'text-gray-600 hover:text-yellow-400 hover:bg-surface-hover'}`}
                            >
                              <Pin size={13} />
                            </button>
                          )}
                          {/* Delete */}
                          {isOwn && (
                            <button
                              onClick={() => handleDeleteMessage(message.id)}
                              className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Reactions row */}
                    {Object.keys(grouped).length > 0 && (
                      <div className="flex flex-wrap gap-1 px-1">
                        {Object.entries(grouped).map(([emoji, data]) => (
                          <button
                            key={emoji}
                            onClick={() => handleReaction(message.id, emoji)}
                            title={data.users.join(', ')}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-all ${
                              data.mine
                                ? 'bg-brand-500/20 border-brand-500/40 text-brand-300'
                                : 'bg-surface-muted border-surface-border text-gray-400 hover:bg-surface-hover'
                            }`}
                          >
                            <span>{emoji}</span>
                            <span>{data.count}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <span className="text-gray-700 text-xs px-1">{formatRelative(message.createdAt)}</span>
                  </div>
                </div>
              )
            })}

            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex gap-1 px-4 py-2.5 bg-surface-hover rounded-2xl rounded-bl-sm border border-surface-border">
                  {[0, 150, 300].map(d => (
                    <span key={d} className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </div>
                <span className="text-gray-600 text-xs">typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="px-5 py-4 border-t border-surface-border bg-surface flex-shrink-0">
            {/* Reply preview */}
            {replyTo && (
              <div className="mb-2 flex items-center justify-between px-3 py-2 bg-brand-500/5 border border-brand-500/20 rounded-xl">
                <div className="flex items-center gap-2 text-xs text-gray-400 min-w-0">
                  <CornerDownRight size={12} className="text-brand-400 flex-shrink-0" />
                  <span className="text-brand-400 font-medium">{replyTo.sender.name}</span>
                  <span className="truncate">{replyTo.content}</span>
                </div>
                <button onClick={() => setReplyTo(null)} className="p-1 text-gray-600 hover:text-gray-400 flex-shrink-0">
                  <X size={12} />
                </button>
              </div>
            )}

            {/* File preview */}
            {selectedFile && (
              <div className="mb-2 flex items-center gap-3 p-3 bg-surface-muted rounded-xl border border-surface-border">
                {filePreview
                  ? <img src={filePreview} alt="preview" className="w-10 h-10 rounded-lg object-cover" />
                  : <div className="w-10 h-10 bg-brand-500/10 rounded-lg flex items-center justify-center"><FileText size={18} className="text-brand-400" /></div>
                }
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-200 truncate">{selectedFile.name}</p>
                  <p className="text-xs text-gray-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                </div>
                <button onClick={handleRemoveFile} className="p-1 hover:bg-surface-hover rounded-lg"><X size={14} className="text-gray-500" /></button>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex items-center gap-2.5">
              <input ref={fileInputRef} type="file" onChange={handleFileSelect} className="hidden"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip" />
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="p-2.5 text-gray-500 hover:text-brand-400 hover:bg-brand-500/10 rounded-xl transition-colors flex-shrink-0">
                <Paperclip size={17} />
              </button>
              <input
                type="text"
                value={newMessage}
                onChange={e => { setNewMessage(e.target.value); handleTyping() }}
                onKeyDown={e => { if (e.key === 'Escape') setReplyTo(null) }}
                placeholder={replyTo ? `Reply to ${replyTo.sender.name}...` : `Message #${activeRoom.name}`}
                className="input-field flex-1"
                autoComplete="off"
              />
              <button type="submit" disabled={(!newMessage.trim() && !selectedFile) || sending}
                className="btn-primary px-4 py-2.5 flex-shrink-0">
                {uploadingFile || sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0a0c] text-center">
          <Hash size={48} className="text-gray-700 mb-4" />
          <h3 className="text-gray-400 font-medium">Select a channel</h3>
          <p className="text-gray-600 text-sm mt-2">Pick a channel from the left to start chatting</p>
        </div>
      )}

      {/* Create room modal */}
      {showCreateRoom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-surface border border-surface-border rounded-2xl w-full max-w-sm shadow-card animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-border">
              <h3 className="text-gray-100 font-semibold">Create Channel</h3>
              <button onClick={() => setShowCreateRoom(false)} className="p-1.5 text-gray-600 hover:text-gray-400 hover:bg-surface-hover rounded-lg"><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateRoom} className="p-5 space-y-4">
              <div className="space-y-2">
                <label className="label">Channel name</label>
                <div className="flex items-center input-field gap-2">
                  <Hash size={14} className="text-gray-500 flex-shrink-0" />
                  <input type="text" value={roomName} onChange={e => setRoomName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    placeholder="e.g. general, design, backend" required className="flex-1 bg-transparent outline-none text-gray-200" autoFocus />
                </div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreateRoom(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="submit" disabled={creating} className="btn-primary flex-1 justify-center">
                  {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
