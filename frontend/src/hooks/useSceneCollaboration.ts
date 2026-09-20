import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuthStore } from '../stores/authStore'

export interface Collaborator {
  user_id: string
  name: string
  color: string
  cursor?: { x: number; y: number; z?: number }
}

export function useSceneCollaboration(sceneId?: string | number) {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.accessToken)

  const [collaborators, setCollaborators] = useState<Collaborator[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const socketRef = useRef<WebSocket | null>(null)
  const lastSendRef = useRef<number>(0)

  const userColor = useRef(
    ['#4CB8C4', '#A67C3D', '#6E8B5C', '#C9D6E3', '#D9415D', '#9B51E0'][
      Math.floor(Math.random() * 6)
    ]
  ).current

  useEffect(() => {
    if (!sceneId) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const defaultHost = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host
    const host = import.meta.env.VITE_WS_URL || defaultHost
    const userName = user?.name || user?.email || 'Architect'
    const url = host.startsWith('ws://') || host.startsWith('wss://')
      ? `${host}/api/v1/ws/scenes/${sceneId}?name=${encodeURIComponent(userName)}&color=${encodeURIComponent(userColor)}${token ? `&token=${token}` : ''}`
      : `${protocol}//${host}/api/v1/ws/scenes/${sceneId}?name=${encodeURIComponent(userName)}&color=${encodeURIComponent(userColor)}${token ? `&token=${token}` : ''}`

    let ws: WebSocket
    try {
      ws = new WebSocket(url)
      socketRef.current = ws
    } catch (err) {
      console.warn('Collaboration WebSocket connection skipped:', err)
      return
    }

    ws.onopen = () => {
      setIsConnected(true)
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'presence_update' && Array.isArray(data.collaborators)) {
          setCollaborators(data.collaborators.filter((c: Collaborator) => c.name !== userName))
        } else if (data.type === 'cursor_move') {
          setCollaborators((prev) => {
            const existing = prev.find((c) => c.user_id === data.user_id)
            if (existing) {
              return prev.map((c) =>
                c.user_id === data.user_id
                  ? { ...c, cursor: data.cursor }
                  : c
              )
            }
            return [...prev, { user_id: data.user_id, name: data.name, color: data.color, cursor: data.cursor }]
          })
        }
      } catch {
        // non-JSON message (binary Yjs buffer)
      }
    }

    ws.onclose = () => {
      setIsConnected(false)
    }

    ws.onerror = () => {
      setIsConnected(false)
    }

    // Heartbeat ticker every 15s
    const heartbeatTimer = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'heartbeat' }))
      }
    }, 15000)

    return () => {
      clearInterval(heartbeatTimer)
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close()
      }
      socketRef.current = null
    }
  }, [sceneId, user, token, userColor])

  // Throttled 30fps cursor position broadcast
  const sendCursor = useCallback((x: number, y: number, z = 0) => {
    const now = performance.now()
    if (now - lastSendRef.current < 33) return // ~30fps throttle
    lastSendRef.current = now

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'cursor_move',
          user_id: user?.id || 'anon',
          name: user?.name || user?.email || 'Architect',
          color: userColor,
          cursor: { x, y, z },
        })
      )
    }
  }, [user, userColor])

  return {
    collaborators,
    collaboratorCount: collaborators.length + 1, // include self
    isConnected,
    sendCursor,
  }
}
