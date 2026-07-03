import SockJS from 'sockjs-client'
import Stomp from 'stompjs'

let stompClient = null
let reconnectTimer = null
let isConnected = false
let retryCount = 0
const MAX_RETRIES = 10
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
      retryCount = 0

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
  if (reconnectTimer) clearTimeout(reconnectTimer)
  if (retryCount >= MAX_RETRIES) {
    return
  }
  const delay = Math.min(5000 * Math.pow(1.5, retryCount), 30000)
  retryCount++
  reconnectTimer = setTimeout(() => {
    connectWebSocket(onConnected, onError)
  }, delay)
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
