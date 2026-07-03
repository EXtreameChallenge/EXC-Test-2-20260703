import { connectWebSocket, disconnectWebSocket, on as wsOn, off as wsOff } from '../sync.js'
import { store, toFrontendStatus } from '../store/index.js'
import { useFleet } from './useFleet.js'
import { ref } from 'vue'

const connectionStatus = ref('disconnected')

export function useWebSocket() {
  const { statusText, addLog, loadVehiclesFromBackend } = useFleet()

  function handleWsVehicleUpdate(data) {
    if (!data || !data.vehicleId) return
    const v = store.vehicles.find(x => x.id === data.vehicleId)
    if (v) {
      const newStatus = toFrontendStatus(data.status)
      if (v.status !== newStatus) {
        v.status = newStatus
        v.task = newStatus === 'idle' ? '待命' : newStatus === 'busy' ? '配送中' : newStatus === 'charge' ? '充电中' : newStatus === 'fault' ? '故障' : v.task
        addLog(`${v.id} 状态更新为${statusText(newStatus)}`, newStatus === 'fault' ? 'warn' : 'ok')
      }
    } else {
      loadVehiclesFromBackend()
    }
  }

  function handleWsAlertUpdate(data) {
    if (!data) return
    const t = new Date()
    store.logs.unshift({
      time: String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'),
      text: data.description || data.message || data.title || '新告警',
      type: data.level === 'critical' || data.level === 'high' ? 'warn' : 'info'
    })
  }

  function handleWsTaskUpdate(data) {
    if (!data) return
    const t = new Date()
    store.logs.unshift({
      time: String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'),
      text: data.description || data.title || '任务更新',
      type: 'info'
    })
  }

  function connect() {
    connectionStatus.value = 'connecting'
    wsOn('vehicle-update', handleWsVehicleUpdate)
    wsOn('alert-update', handleWsAlertUpdate)
    wsOn('task-update', handleWsTaskUpdate)
    connectWebSocket(
      () => {
        connectionStatus.value = 'connected'
      },
      () => {
        connectionStatus.value = 'disconnected'
      }
    )
  }

  function disconnect() {
    wsOff('vehicle-update', handleWsVehicleUpdate)
    wsOff('alert-update', handleWsAlertUpdate)
    wsOff('task-update', handleWsTaskUpdate)
    disconnectWebSocket()
    connectionStatus.value = 'disconnected'
  }

  return { connect, disconnect, connectionStatus }
}
