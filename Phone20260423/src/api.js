import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

let isRefreshing = false
let failedQueue = []

function processQueue(error, token) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  failedQueue = []
}

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshTokenValue = localStorage.getItem('refreshToken')
      if (!refreshTokenValue) {
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        localStorage.removeItem('user')
        window.dispatchEvent(new CustomEvent('auth-expired'))
        isRefreshing = false
        return Promise.reject(error)
      }

      return api.post('/auth/refresh', { refreshToken: refreshTokenValue })
        .then(res => {
          const { accessToken, refreshToken: newRefreshToken } = res.data.data
          localStorage.setItem('token', accessToken)
          if (newRefreshToken) {
            localStorage.setItem('refreshToken', newRefreshToken)
          }
          originalRequest.headers.Authorization = `Bearer ${accessToken}`
          processQueue(null, accessToken)
          return api(originalRequest)
        })
        .catch(err => {
          processQueue(err, null)
          localStorage.removeItem('token')
          localStorage.removeItem('refreshToken')
          localStorage.removeItem('user')
          window.dispatchEvent(new CustomEvent('auth-expired'))
          return Promise.reject(err)
        })
        .finally(() => {
          isRefreshing = false
        })
    }
    return Promise.reject(error)
  }
)

export function login(username, password) {
  return api.post('/auth/login', { username, password })
}

export function register(username, password, name, phone, role) {
  return api.post('/auth/register', { username, password, name: name || username, phone: phone || '', role: role || 'operator' })
}

// Available for future use
export function refreshToken(refreshToken) {
  return api.post('/auth/refresh', { refreshToken })
}

// Available for future use
export function getVehicles(params) {
  return api.get('/vehicles', { params })
}

export function getAllVehicles() {
  return api.get('/vehicles/all')
}

// Available for future use
export function getVehicle(id) {
  return api.get(`/vehicles/${id}`)
}

export function createVehicle(data) {
  return api.post('/vehicles', data)
}

export function updateVehicle(id, data) {
  return api.put(`/vehicles/${id}`, data)
}

export function updateVehicleStatus(id, status) {
  return api.put(`/vehicles/${id}/status`, { status })
}

export function deleteVehicle(id) {
  return api.delete(`/vehicles/${id}`)
}

// Available for future use
export function getTasks(params) {
  return api.get('/tasks', { params })
}

export function getTask(id) {
  return api.get(`/tasks/${id}`)
}

export function createTask(data) {
  return api.post('/tasks', data)
}

export function updateTaskStatus(id, status) {
  return api.put(`/tasks/${id}/status`, { status })
}

export function assignVehicleToTask(taskId, vehicleId) {
  return api.post(`/tasks/${taskId}/assign`, { vehicleId })
}

export function deleteTask(id) {
  return api.delete(`/tasks/${id}`)
}

export function getAlerts(params) {
  return api.get('/alerts', { params })
}

// Available for future use
export function confirmAlert(id) {
  return api.put(`/alerts/${id}/confirm`)
}

export function resolveAlert(id) {
  return api.put(`/alerts/${id}/resolve`)
}

export function readAllAlerts() {
  return api.put('/alerts/read-all')
}

// Available for future use
export function getWorkOrders(params) {
  return api.get('/work-orders', { params })
}

export function createWorkOrder(data) {
  return api.post('/work-orders', data)
}

export function startWorkOrder(id) {
  return api.put(`/work-orders/${id}/start`)
}

export function completeWorkOrder(id) {
  return api.put(`/work-orders/${id}/complete`)
}

// Available for future use
export function getDashboardAnalytics() {
  return api.get('/analytics/dashboard')
}

export function sendAIMessage(message, conversationId) {
  return api.post('/ai/chat', { message, conversationId })
}

export function uploadVoice(audioBlob) {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.webm')
  return api.post('/ai/voice', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000
  })
}

// Available for future use
export function getConversations(params) {
  return api.get('/ai/conversations', { params })
}

export function getConversationMessages(conversationId) {
  return api.get(`/ai/conversations/${conversationId}/messages`)
}

export function deleteConversation(conversationId) {
  return api.delete(`/ai/conversations/${conversationId}`)
}

// Available for future use
export function getChargingStations() {
  return api.get('/energy/charging-stations')
}

export function getEnergyOptimize() {
  return api.get('/energy/optimize')
}

// Available for future use
export function getGeofences() {
  return api.get('/geofences')
}

export function getGeofenceViolations() {
  return api.get('/geofences/violations')
}

// Available for future use
export function getVehicleRealtime() {
  return api.get('/twin/vehicles/realtime')
}

export function getVehicleTrack(vehicleId, params) {
  return api.get(`/twin/vehicles/${vehicleId}/track`, { params })
}

// Available for future use
export function getMaintenanceOverview() {
  return api.get('/maintenance/prediction/overview')
}

export function getMaintenancePredictions(params) {
  return api.get('/maintenance/prediction', { params })
}

// Available for future use
export function getCollabEvents(params) {
  return api.get('/collab/events', { params })
}

export function getUnreadCollabCount() {
  return api.get('/collab/events/unread-count')
}

export function sendCollabEvent(data) {
  return api.post('/collab/events', data)
}

export function readCollabEvent(id) {
  return api.put(`/collab/events/${id}/read`)
}

export function readAllCollabEvents() {
  return api.put('/collab/events/read-all')
}

// Available for future use
export function optimizeDispatch(data) {
  return api.post('/dispatch/plan/optimize', data)
}

export function executeDispatchPlan(data) {
  return api.post('/dispatch/plan/execute', data)
}

export function getCompanyInfo() {
  return api.get('/company-info')
}

export function updateCompanyInfo(data) {
  return api.put('/company-info', data)
}

export default api
