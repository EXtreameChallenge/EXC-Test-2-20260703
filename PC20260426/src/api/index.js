import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let failedQueue = []

function processQueue(error, token = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config
    if ((error.response?.status === 401 || error.response?.status === 403) && !originalRequest._retry && !originalRequest.url.includes('/auth/')) {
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
      try {
        const rt = localStorage.getItem('refreshToken')
        if (!rt) throw new Error('No refresh token')
        const res = await api.post('/auth/refresh', { refreshToken: rt })
        const data = res.data?.data || res.data
        const newToken = data.accessToken || data.token
        if (!newToken) throw new Error('No new token')
        localStorage.setItem('token', newToken)
        if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken)
        processQueue(null, newToken)
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError)
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        localStorage.removeItem('refreshToken')
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login'
        }
      } finally {
        isRefreshing = false
      }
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

export function refreshToken(refreshToken) {
  return api.post('/auth/refresh', { refreshToken })
}

export function getVehicles(params) {
  return api.get('/vehicles', { params })
}

export function getAllVehicles() {
  return api.get('/vehicles/all')
}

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

export function updateTask(id, data) {
  return api.put(`/tasks/${id}`, data)
}

export function assignVehicleToTask(taskId, vehicleId) {
  return api.post(`/tasks/${taskId}/assign`, { vehicleId })
}

export function deleteTask(id) {
  return api.delete(`/tasks/${id}`)
}

// Route API
export function getRouteByTask(taskId) {
  return api.get(`/routes/task/${taskId}`)
}

export function createRoute(data) {
  return api.post('/routes', data)
}

export function getAlerts(params) {
  return api.get('/alerts', { params })
}

export function confirmAlert(id) {
  return api.put(`/alerts/${id}/confirm`)
}

export function resolveAlert(id) {
  return api.put(`/alerts/${id}/resolve`)
}

export function readAllAlerts() {
  return api.put('/alerts/read-all')
}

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

export function getDashboardAnalytics() {
  return api.get('/analytics/dashboard')
}

export function sendAIMessage(message, conversationId) {
  return api.post('/ai/chat', { message, conversationId })
}

export function getConversations(params) {
  return api.get('/ai/conversations', { params })
}

export function getConversationMessages(conversationId) {
  return api.get(`/ai/conversations/${conversationId}/messages`)
}

export function deleteConversation(conversationId) {
  return api.delete(`/ai/conversations/${conversationId}`)
}

export function uploadVoice(audioBlob) {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.webm')
  return api.post('/ai/voice', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000
  })
}

export function getChargingStations() {
  return api.get('/energy/charging-stations')
}

export function getEnergyOptimize() {
  return api.get('/energy/optimize')
}

export function getGeofences() {
  return api.get('/geofences')
}

export function createGeofence(data) {
  return api.post('/geofences', data)
}

export function deleteGeofence(id) {
  return api.delete(`/geofences/${id}`)
}

export function updateGeofence(id, data) {
  return api.put(`/geofences/${id}`, data)
}

export function toggleGeofence(id, enabled) {
  return api.put(`/geofences/${id}/status`, { enabled })
}

export function getGeofenceViolations() {
  return api.get('/geofences/violations')
}

export function getVehicleRealtime() {
  return api.get('/twin/vehicles/realtime')
}

export function getVehicleTrack(vehicleId, params) {
  return api.get(`/twin/vehicles/${vehicleId}/track`, { params })
}

export function getMaintenanceOverview() {
  return api.get('/maintenance/prediction/overview')
}

export function getMaintenancePredictions(params) {
  return api.get('/maintenance/prediction', { params })
}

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

export function getUsers() {
  return api.get('/users')
}

export function getUser(id) {
  return api.get(`/users/${id}`)
}

export function createUser(data) {
  return api.post('/users', data)
}

export function updateUser(id, data) {
  return api.put(`/users/${id}`, data)
}

export function deleteUser(id) {
  return api.delete(`/users/${id}`)
}

export function getRoles(params) {
  return api.get('/roles', { params })
}

export function getRole(id) {
  return api.get(`/roles/${id}`)
}

export function createRole(data) {
  return api.post('/roles', data)
}

export function updateRole(id, data) {
  return api.put(`/roles/${id}`, data)
}

export function deleteRole(id) {
  return api.delete(`/roles/${id}`)
}

export function getHealth() {
  // 健康检查端点不在 /api/v1 下，直接调用 /api/health
  return axios.get('/api/health')
}

// ===== 订单管理 =====
export function getOrders(params) {
  return api.get('/orders', { params })
}

export function getOrder(id) {
  return api.get(`/orders/${id}`)
}

export function createOrder(data) {
  return api.post('/orders', data)
}

export function updateOrder(id, data) {
  return api.put(`/orders/${id}`, data)
}

export function deleteOrder(id) {
  return api.delete(`/orders/${id}`)
}

export function dispatchOrder(id, vehicleId) {
  return api.post(`/orders/${id}/dispatch`, { vehicleId })
}

export function signOrder(id, data) {
  return api.post(`/orders/${id}/sign`, data)
}

export function returnOrder(id, reason) {
  return api.post(`/orders/${id}/return`, { reason })
}

export function getOrderStats() {
  return api.get('/orders/stats')
}

export function getRecommendVehicles(orderId) {
  return api.get(`/orders/${orderId}/recommend-vehicles`)
}

export default api
