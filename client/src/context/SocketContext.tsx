import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  ReactNode
} from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from './AuthContext'
import { API_URL } from '../utils/constants'

interface SocketContextType {
  socket: Socket | null
  isConnected: boolean
  onTaskUpdate: (callback: (data: any) => void) => void
  offTaskUpdate: (callback: (data: any) => void) => void
}

const SocketContext = createContext<SocketContextType | undefined>(undefined)

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const { token, isAuthenticated } = useAuth()
  const [isConnected, setIsConnected] = useState(false)
  const socketRef = useRef<Socket | null>(null)
  const taskUpdateCallbacks = useRef<Set<(data: any) => void>>(new Set())

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setIsConnected(false)
      }
      return
    }

    if (socketRef.current) return

    const newSocket = io(API_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 3000,
    })

    console.log('Socket: Connecting with token:', token ? 'present' : 'missing')

    newSocket.on('connect', () => {
      console.log('Socket: Connected successfully')
      setIsConnected(true)
    })

    newSocket.on('disconnect', (reason) => {
      console.log('Socket: Disconnected, reason:', reason)
      setIsConnected(false)
    })

    newSocket.on('connect_error', (error) => {
      console.log('Socket: Connection error:', error.message)
      setIsConnected(false)
    })

    // Listen for task updates and notify all registered callbacks
    newSocket.on('task_updated', (data) => {
      console.log('Socket: Received task_updated event:', data)
      taskUpdateCallbacks.current.forEach(callback => callback(data))
    })

    newSocket.on('project_task_updated', (data) => {
      console.log('Socket: Received project_task_updated event:', data)
      taskUpdateCallbacks.current.forEach(callback => callback(data))
    })

    newSocket.on('task_status_changed', (data) => {
      console.log('Socket: Received task_status_changed event:', data)
      taskUpdateCallbacks.current.forEach(callback => callback(data))
    })

    newSocket.on('project_created', (data) => {
      console.log('Socket: Received project_created event:', data)
      taskUpdateCallbacks.current.forEach(callback => callback(data))
    })

    newSocket.on('attendance_updated', (data) => {
      console.log('Socket: Received attendance_updated event:', data)
      taskUpdateCallbacks.current.forEach(callback => callback(data))
    })

    newSocket.on('employee_attendance_updated', (data) => {
      console.log('Socket: Received employee_attendance_updated event:', data)
      taskUpdateCallbacks.current.forEach(callback => callback(data))
    })

    socketRef.current = newSocket

    return () => {
      newSocket.disconnect()
      socketRef.current = null
      taskUpdateCallbacks.current.clear()
    }
  }, [isAuthenticated, token])

  const onTaskUpdate = useCallback((callback: (data: any) => void) => {
    taskUpdateCallbacks.current.add(callback)
  }, [])

  const offTaskUpdate = useCallback((callback: (data: any) => void) => {
    taskUpdateCallbacks.current.delete(callback)
  }, [])

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      isConnected,
      onTaskUpdate,
      offTaskUpdate
    }}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}