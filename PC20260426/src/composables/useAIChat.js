import { ref, nextTick, watch } from 'vue'
import { chatCompletionStreamWithSnapshot } from '../api/glm'
import { useVehicleStore } from '../stores/vehicle'
import { useTaskStore } from '../stores/task'
import { useOrderStore } from '../stores/order'
import * as api from '../api/index.js'
import { ElMessage } from 'element-plus'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

const STATUS_MAP = { '待命': 'standby', '配送中': 'delivery', '充电中': 'charging', '故障': 'fault', '良好': 'standby', '空闲': 'standby' }
const TASK_STATUS_MAP = { '待处理': 'pending', '已确认': 'confirmed', '执行中': 'executing', '已完成': 'completed', '已取消': 'cancelled' }
function mapStatus(s) { return STATUS_MAP[s] || s }
function mapTaskStatus(s) { return TASK_STATUS_MAP[s] || s }

const STORAGE_KEY = 'qingclaw_ai_conversations'
let abortController = null

function loadConversations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveConversations(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

function renderMd(text) {
  if (!text) return ''
  return DOMPurify.sanitize(marked.parse(text))
}

function parseActions(text) {
  const actions = []
  const regex = /```action\s*([\s\S]*?)```/g
  let match
  while ((match = regex.exec(text)) !== null) {
    try {
      const json = JSON.parse(match[1].trim())
      actions.push(Array.isArray(json) ? json : [json])
    } catch {}
  }
  return actions.flat()
}

export function useAIChat() {
  const vehicleStore = useVehicleStore()
  const taskStore = useTaskStore()
  const orderStore = useOrderStore()

  const messages = ref([])
  const history = ref(loadConversations())
  const isLoading = ref(false)
  const streamingMessage = ref(null)
  const currentConversationId = ref(null)
  const actionExecuting = ref(false)

  // 告警和工单的缓存数据（由各页面在加载时写入，AI 快照读取时使用）
  const alertCache = ref([])
  const workOrderCache = ref([])

  /** 从后端拉取告警和工单数据，供 AI 快照使用 */
  async function refreshAlertAndWorkOrderCache() {
    try {
      const [alertRes, woRes] = await Promise.all([
        api.getAlerts({ page: 1, size: 50 }),
        api.getWorkOrders({ page: 1, size: 50 })
      ])
      alertCache.value = alertRes.data?.data?.records || alertRes.data?.records || alertRes.data?.data || []
      workOrderCache.value = woRes.data?.data?.records || woRes.data?.records || woRes.data?.data || []
    } catch {
      // 拉取失败时保留空数组，不影响 AI 对话
    }
  }

  function buildSnapshot() {
    const alerts = Array.isArray(alertCache.value) ? alertCache.value : []
    const workOrders = Array.isArray(workOrderCache.value) ? workOrderCache.value : []
    return {
      vehicleCount: vehicleStore.vehicleList.length,
      vehicles: vehicleStore.vehicleList,
      activeTasks: taskStore.taskList,
      taskCount: taskStore.taskList.length,
      taskCounts: {
        pending: taskStore.taskList.filter(t => t.status === 'pending').length,
        confirmed: taskStore.taskList.filter(t => t.status === 'confirmed').length,
        executing: taskStore.taskList.filter(t => t.status === 'executing').length,
        completed: taskStore.taskList.filter(t => t.status === 'completed').length,
        cancelled: taskStore.taskList.filter(t => t.status === 'cancelled').length,
      },
      orderCount: orderStore?.orderList?.length || 0,
      orders: orderStore?.orderList || [],
      alertCount: alerts.length,
      alerts: alerts.slice(0, 20),
      alertCounts: {
        unconfirmed: alerts.filter(a => a.status === 'unconfirmed').length,
        confirmed: alerts.filter(a => a.status === 'confirmed').length,
        resolved: alerts.filter(a => a.status === 'resolved').length,
      },
      workOrderCount: workOrders.length,
      workOrders: workOrders.slice(0, 20),
      workOrderCounts: {
        pending: workOrders.filter(w => w.status === 'pending').length,
        processing: workOrders.filter(w => w.status === 'processing').length,
        completed: workOrders.filter(w => w.status === 'completed').length,
      },
      isOffline: vehicleStore.isOfflineMode,
    }
  }

  function buildHistoryForAPI() {
    return messages.value.map(m => ({ role: m.role, content: m.text }))
  }

  async function sendMessage(text) {
    if (!text.trim() || isLoading.value) return

    messages.value.push({ role: 'user', text, time: new Date().toLocaleTimeString('zh-CN', { hour12: false }) })
    isLoading.value = true

    // 发消息前刷新告警和工单缓存，保证 AI 快照数据最新
    await refreshAlertAndWorkOrderCache()
    const snapshot = buildSnapshot()
    const historyForAPI = buildHistoryForAPI()

    let fullText = ''
    streamingMessage.value = { role: 'assistant', text: '', time: new Date().toLocaleTimeString('zh-CN', { hour12: false }) }

    abortController = new AbortController()

    try {
      await chatCompletionStreamWithSnapshot(text, historyForAPI, snapshot, (chunk) => {
        fullText += chunk
        streamingMessage.value.text = fullText
      }, abortController.signal)
    } catch (e) {
      if (e.name !== 'AbortError') {
        streamingMessage.value.text = '请求失败，请重试。'
      }
    }

    if (streamingMessage.value) {
      const actions = parseActions(fullText)
      messages.value.push({
        role: 'assistant',
        text: fullText,
        rendered: renderMd(fullText),
        actions,
        time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
      })
      streamingMessage.value = null
    }

    isLoading.value = false
    saveToHistory()
  }

  function saveToHistory() {
    if (messages.value.length === 0) return

    const title = messages.value[0].text.slice(0, 30) + (messages.value[0].text.length > 30 ? '...' : '')
    const now = new Date().toLocaleString('zh-CN', { hour12: false })

    if (currentConversationId.value) {
      const item = history.value.find(h => h.id === currentConversationId.value)
      if (item) {
        item.title = title
        item.time = now
        item.messages = JSON.parse(JSON.stringify(messages.value))
      }
    } else {
      const id = 'conv_' + Date.now()
      currentConversationId.value = id
      history.value.unshift({ id, title, time: now, messages: JSON.parse(JSON.stringify(messages.value)) })
    }

    saveConversations(history.value)
  }

  function loadConversation(item) {
    currentConversationId.value = item.id
    messages.value = item.messages ? JSON.parse(JSON.stringify(item.messages)) : []
  }

  function startNewChat() {
    currentConversationId.value = null
    messages.value = []
  }

  function deleteConversation(id) {
    history.value = history.value.filter(h => h.id !== id)
    saveConversations(history.value)
    if (currentConversationId.value === id) {
      currentConversationId.value = null
      messages.value = []
    }
  }

  async function executeAction(action) {
    actionExecuting.value = true
    try {
      const p = action.params || {}
      switch (action.action) {
        case 'addVehicle':
          await vehicleStore.addVehicle({ name: p.name, model: p.model || 'DM-A1', status: mapStatus(p.status) || 'standby', battery: p.battery || 100, location: p.location || '' })
          break
        case 'updateVehicle':
          await vehicleStore.updateVehicle(p.vehicleId, { name: p.name, model: p.model, status: mapStatus(p.status) })
          break
        case 'deleteVehicle':
          await vehicleStore.removeVehicle(p.vehicleId)
          break
        case 'updateVehicleStatus':
          await vehicleStore.updateVehicleStatus(p.vehicleId, mapStatus(p.status))
          break
        case 'addTask':
          await taskStore.addTask({ name: p.name, destination: p.destination, cargoType: p.cargoType, priority: p.priority || 'medium', vehicleId: p.vehicleId, status: 'pending' })
          break
        case 'updateTask':
          await taskStore.updateTask(p.taskId, { name: p.name, destination: p.destination, cargoType: p.cargoType, priority: p.priority })
          break
        case 'deleteTask':
          await taskStore.deleteTask(p.taskId)
          break
        case 'updateTaskStatus':
          await taskStore.updateTaskStatus(p.taskId, mapTaskStatus(p.status))
          break
        case 'addOrder':
          await orderStore.createOrder({ customerName: p.customerName, destination: p.destination, cargoType: p.cargoType, priority: p.priority || 'medium' })
          break
        case 'updateOrderStatus':
          if (p.action === 'dispatch') await orderStore.dispatchOrderAction(p.orderId, p.vehicleId || '')
          else if (p.action === 'sign') await orderStore.signOrderAction(p.orderId, p.proof || 'AI操作', p.note || '')
          else if (p.action === 'return') await orderStore.returnOrderAction(p.orderId, p.reason || 'AI操作退货')
          break
        case 'deleteOrder':
          await orderStore.deleteOrderAction(p.orderId)
          break
        case 'confirmAlert':
          await api.confirmAlert(p.alertId)
          ElMessage.success('告警已确认')
          break
        case 'resolveAlert':
          await api.resolveAlert(p.alertId)
          ElMessage.success('告警已解决')
          break
        case 'readAllAlerts':
          await api.readAllAlerts()
          ElMessage.success('全部告警已标记已读')
          break
        case 'createWorkOrder':
          await api.createWorkOrder({
            vehicleId: p.vehicleId,
            title: p.title,
            description: p.description || '',
            priority: p.priority || 'medium'
          })
          ElMessage.success('维修工单已创建')
          break
        case 'startWorkOrder':
          await api.startWorkOrder(p.workOrderId)
          ElMessage.success('工单已开始处理')
          break
        case 'completeWorkOrder':
          await api.completeWorkOrder(p.workOrderId)
          ElMessage.success('工单已完成')
          break
        default:
          throw new Error('不支持的操作类型: ' + action.action)
      }
      return { success: true, message: action.confirmText || '操作已执行' }
    } catch (e) {
      console.error('[executeAction error]', e)
      const msg = e.response?.data?.message || e.response?.data?.msg || e.message || '未知错误'
      return { success: false, message: '操作执行失败: ' + msg }
    } finally {
      actionExecuting.value = false
    }
  }

  function cancelStreaming() {
    if (abortController) abortController.abort()
  }

  return {
    messages,
    history,
    isLoading,
    streamingMessage,
    currentConversationId,
    actionExecuting,
    sendMessage,
    loadConversation,
    startNewChat,
    deleteConversation,
    executeAction,
    cancelStreaming,
    refreshAlertAndWorkOrderCache,
  }
}
