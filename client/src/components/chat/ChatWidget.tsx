import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation, Link } from 'react-router-dom'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { getAvatarUrl } from '../../utils/helpers'
import { MessageSquare, Hash, Send, ChevronUp, ChevronDown, ArrowLeft, Maximize2, Loader2 } from 'lucide-react'

interface Room {
  id: string
  name: string
  messages?: { content: string; sender: { name: string } }[]
}

interface Msg {
  id: string
  content: string
  roomId: string
  isDeleted?: boolean
  sender: { id: string; name: string; avatar: string | null }
}

/**
 * Floating "messaging" dock (bottom-right) available on every page except /chat.
 * Collapsed it is a small bar; expanded it is a compact popup with the channel
 * list and a conversation view. The full Chat page stays available via the sidebar.
 */
export default function ChatWidget() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const location = useLocation()

  const [open, setOpen] = useState(false)
  const [rooms, setRooms] = useState<Room[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Msg[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [text, setText] = useState('')
  const [unread, setUnread] = useState<Record<string, number>>({})
  const endRef = useRef<HTMLDivElement>(null)
  // refs so the socket listener never sees stale values
  const activeIdRef = useRef<string | null>(null)
  const openRef = useRef(false)
  activeIdRef.current = activeId
  openRef.current = open

  const hidden = location.pathname.startsWith('/chat')

  // load channels once and join them so unread badges work on any page
  useEffect(() => {
    if (hidden) return
    let cancelled = false
    api.get('/chat/rooms')
      .then(res => { if (!cancelled) setRooms(res.data.data.rooms || []) })
      .catch(() => { /* widget is optional; stay silent */ })
    return () => { cancelled = true }
  }, [hidden])

  useEffect(() => {
    if (!socket || hidden) return
    rooms.forEach(r => socket.emit('join_room', r.id))
  }, [socket, rooms, hidden])

  useEffect(() => {
    if (!socket || hidden) return
    const onMessage = (m: Msg) => {
      if (m.roomId === activeIdRef.current && openRef.current) {
        setMessages(prev => (prev.some(x => x.id === m.id) ? prev : [...prev, m]))
      } else if (m.sender.id !== user?.id) {
        setUnread(prev => ({ ...prev, [m.roomId]: (prev[m.roomId] || 0) + 1 }))
      }
    }
    socket.on('new_message', onMessage)
    return () => { socket.off('new_message', onMessage) }
  }, [socket, hidden, user?.id])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open, activeId])

  const openRoom = useCallback(async (room: Room) => {
    setActiveId(room.id)
    setMessages([])
    setUnread(prev => ({ ...prev, [room.id]: 0 }))
    setLoadingMsgs(true)
    socket?.emit('join_room', room.id)
    socket?.emit('mark_read', { roomId: room.id })
    try {
      const res = await api.get(`/chat/rooms/${room.id}/messages?limit=30`)
      setMessages(res.data.data.messages || [])
    } catch {
      setMessages([])
    } finally {
      setLoadingMsgs(false)
    }
  }, [socket])

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    const content = text.trim()
    if (!content || !activeId) return
    socket?.emit('send_message', { roomId: activeId, content, fileUrl: null, fileType: null, replyToId: null })
    setText('')
  }

  if (hidden) return null

  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0)
  const activeRoom = rooms.find(r => r.id === activeId) || null

  return (
    <div className="fixed bottom-0 right-4 z-40 w-[320px] max-w-[calc(100vw-2rem)]">
      {/* bar */}
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-label={open ? 'Collapse messaging' : 'Open messaging'}
        className={`w-full flex items-center gap-2.5 px-3 h-11 border border-b-0 rounded-t-xl shadow-card transition-colors ${open ? '' : 'hover:bg-[var(--surface-hover)]'}`}
        style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
      >
        <span className="relative flex-shrink-0">
          <img
            src={getAvatarUrl(user?.avatar || null, user?.name || 'User')}
            alt=""
            className="w-7 h-7 rounded-full object-cover"
          />
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2" style={{ borderColor: 'var(--surface)' }} />
        </span>
        <span className="text-sm font-semibold flex-1 text-left" style={{ color: 'var(--text-primary)' }}>
          Messaging
        </span>
        {totalUnread > 0 && !open && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
        {open ? <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} /> : <ChevronUp size={16} style={{ color: 'var(--text-muted)' }} />}
      </button>

      {open && (
        <div
          className="h-[420px] max-h-[calc(100vh-120px)] border border-b-0 flex flex-col animate-slide-up"
          style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
        >
          {!activeRoom ? (
            <>
              <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: 'var(--surface-border)' }}>
                <span className="label">Channels</span>
                <Link to="/chat" className="flex items-center gap-1 text-xs text-brand-500 hover:text-brand-400">
                  <Maximize2 size={12} /> Open full chat
                </Link>
              </div>
              <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
                {rooms.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6">
                    <MessageSquare size={28} className="text-gray-700 mb-2" />
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No channels yet</p>
                  </div>
                ) : rooms.map(room => {
                  const last = room.messages?.[0]
                  return (
                    <button
                      key={room.id}
                      onClick={() => openRoom(room)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                        <Hash size={14} className="text-brand-500" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{room.name}</span>
                        {last && (
                          <span className="block text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                            {last.sender.name}: {last.content}
                          </span>
                        )}
                      </span>
                      {unread[room.id] > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-xs flex items-center justify-center">
                          {unread[room.id]}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 px-2 py-1.5 border-b" style={{ borderColor: 'var(--surface-border)' }}>
                <button onClick={() => setActiveId(null)} className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)]" aria-label="Back to channels" style={{ color: 'var(--text-muted)' }}>
                  <ArrowLeft size={15} />
                </button>
                <span className="flex-1 text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>#{activeRoom.name}</span>
                <Link to="/chat" className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)]" title="Open full chat" style={{ color: 'var(--text-muted)' }}>
                  <Maximize2 size={14} />
                </Link>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {loadingMsgs ? (
                  <div className="h-full flex items-center justify-center"><Loader2 size={18} className="animate-spin text-brand-500" /></div>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-center pt-8" style={{ color: 'var(--text-muted)' }}>No messages yet — say hi!</p>
                ) : messages.map(m => {
                  const own = m.sender.id === user?.id
                  return (
                    <div key={m.id} className={`flex flex-col ${own ? 'items-end' : 'items-start'}`}>
                      {!own && <span className="text-[11px] px-1" style={{ color: 'var(--text-hint)' }}>{m.sender.name}</span>}
                      <div
                        className={`px-3 py-1.5 rounded-2xl text-sm max-w-[85%] break-words ${own ? 'bg-brand-500 text-white rounded-br-sm' : 'rounded-bl-sm border'} ${m.isDeleted ? 'italic opacity-60' : ''}`}
                        style={own ? undefined : { background: 'var(--surface-hover)', borderColor: 'var(--surface-border)', color: 'var(--text-primary)' }}
                      >
                        {m.isDeleted ? 'This message was deleted' : m.content}
                      </div>
                    </div>
                  )
                })}
                <div ref={endRef} />
              </div>

              <form onSubmit={send} className="flex items-center gap-2 p-2 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                <input
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder={`Message #${activeRoom.name}`}
                  className="input-field flex-1 !py-2"
                  autoComplete="off"
                />
                <button type="submit" disabled={!text.trim()} className="btn-primary !px-3 !py-2" aria-label="Send">
                  <Send size={15} />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  )
}
