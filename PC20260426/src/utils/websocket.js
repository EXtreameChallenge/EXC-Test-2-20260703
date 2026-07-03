import SockJS from 'sockjs-client'
import Stomp from 'stompjs'

let stompClient = null
let reconnectTimer = null
let isConnected = false
let reconnectAttempts = 0
const MAX_RECONNECT_ATTEMPTS = 10
const listeners = {}

export function connectWebSocket(onConnected, onError) {
  if (stompClient && isConnected) {
    if (onConnected) onConnected()
    return
  }

  try {
    const socket = new SockJS('/ws')
    stompClient = Stomp.over(socket)
    stompClient.debug = null

    const token = localStorage.getItem('token')
    const headers = token ? { Authorization: `Bearer ${token}` } : {}

    stompClient.connect(headers, (frame) => {
      isConnected = true
      if (reconnectAttempts > 0) {
        window.dispatchEvent(new CustomEvent('ws-reconnected'))
      }
      reconnectAttempts = 0

      stompClient.subscribe('/topic/vehicle', (message) => {
        try {
          const data = JSON.parse(message.body)
          emit('vehicle-update', data)
        } catch (e) {
        }
      })

      stompClient.subscribe('/topic/alert', (message) => {
        try {
          const data = JSON.parse(message.body)
          emit('alert-update', data)
          showDesktopNotification(data)
        } catch (e) {
        }
      })

      stompClient.subscribe('/topic/task', (message) => {
        try {
          const data = JSON.parse(message.body)
          emit('task-update', data)
        } catch (e) {
        }
      })

      stompClient.subscribe('/topic/vehicle-position', (message) => {
        try {
          const data = JSON.parse(message.body)
          emit('vehicle-position', data)
        } catch (e) {
        }
      })

      const token = localStorage.getItem('token')
      if (token) {
        stompClient.subscribe('/user/topic/vehicle', (message) => {
          try {
            const data = JSON.parse(message.body)
            emit('vehicle-update', data)
          } catch (e) {}
        })
        stompClient.subscribe('/user/topic/alert', (message) => {
          try {
            const data = JSON.parse(message.body)
            emit('alert-update', data)
          } catch (e) {}
        })
        stompClient.subscribe('/user/topic/collab', (message) => {
          try {
            const data = JSON.parse(message.body)
            emit('collab-update', data)
          } catch (e) {}
        })
      }

      if (onConnected) onConnected()
    }, (error) => {
      isConnected = false
      if (onError) onError(error)
      scheduleReconnect(onConnected, onError)
    })
  } catch (e) {
    if (onError) onError(e)
    scheduleReconnect(onConnected, onError)
  }
}

function scheduleReconnect(onConnected, onError) {
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    emit('ws-status', { connected: false, error: '连接失败，请刷新页面重试' })
    return
  }

  if (reconnectTimer) clearTimeout(reconnectTimer)

  // Exponential backoff: 1s, 2s, 4s, 8s, 16s, 30s (cap)
  const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000)
  reconnectAttempts++

  emit('ws-status', { connected: false, reconnecting: true, attempt: reconnectAttempts })

  reconnectTimer = setTimeout(() => {
    connectWebSocket(onConnected, onError)
  }, delay)
}

// Browser desktop notifications
function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()
  }
}

function showDesktopNotification(alertData) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return

  const title = alertData.title || '新告警'
  const body = alertData.message || alertData.description || '收到新的告警通知'
  const level = alertData.level || 'info'

  const iconMap = { critical: '🔴', warning: '🟡', info: '🔵' }

  try {
    const notification = new Notification(title, {
      body,
      icon: '/favicon.ico',
      tag: `alert-${alertData.id || Date.now()}`,
      silent: false,
    })

    notification.onclick = () => {
      window.focus()
      notification.close()
    }

    // Auto close after 8 seconds
    setTimeout(() => notification.close(), 8000)
  } catch (e) {
  }
}

// Request notification permission on module load
if (typeof window !== 'undefined') {
  requestNotificationPermission()
}

export function disconnectWebSocket() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (stompClient) {
    try {
      stompClient.disconnect()
    } catch (e) {}
    stompClient = null
  }
  isConnected = false
  Object.keys(listeners).forEach(key => { listeners[key] = [] })
}

export function on(event, callback) {
  if (!listeners[event]) listeners[event] = []
  listeners[event].push(callback)
}

export function off(event, callback) {
  if (!listeners[event]) return
  if (callback) {
    listeners[event] = listeners[event].filter(cb => cb !== callback)
  } else {
    listeners[event] = []
  }
}

function emit(event, data) {
  if (!listeners[event]) return
  listeners[event].forEach(cb => {
    try {
      cb(data)
    } catch (e) {
    }
  })
}

export function getWsStatus() {
  return isConnected
}
