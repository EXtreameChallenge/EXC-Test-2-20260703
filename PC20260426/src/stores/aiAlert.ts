import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { chatCompletion } from '../api/glm'

interface AIAlertItem {
  id: number
  type: string
  level: 'critical' | 'warning' | 'info'
  vehicleId?: string
  vehicleName?: string
  message: string
  time: string
  read: boolean
}

export const useAIAlertStore = defineStore('aiAlert', () => {
  const alerts = ref<AIAlertItem[]>([])
  const isAnalyzing = ref(false)
  const lastCheckTime = ref(0)

  const unreadCount = computed(() => alerts.value.filter(a => !a.read).length)

  function addAlert(alert: Omit<AIAlertItem, 'id' | 'read'>) {
    // 安全修复：去重逻辑 - 比较新旧告警的时间差
    const now = Date.now()
    const duplicate = alerts.value.find(a =>
      a.type === alert.type &&
      a.vehicleId === alert.vehicleId &&
      Math.abs(now - a.id) < 5 * 60 * 1000
    )
    if (duplicate) return

    alerts.value.unshift({ id: now, ...alert, read: false })
    if (alerts.value.length > 50) alerts.value.pop()
  }

  // 电量骤降检测
  function checkBatteryAnomaly(vehicle: any, prevBattery: number | null) {
    if (prevBattery !== null && prevBattery > 0 && vehicle.battery < prevBattery - 15) {
      addAlert({
        type: 'battery_drop',
        level: vehicle.battery < 10 ? 'critical' : 'warning',
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        message: `${vehicle.name} 电量从 ${prevBattery}% 骤降至 ${vehicle.battery}%`,
        time: new Date().toLocaleString('zh-CN')
      })
    }
  }

  // 长时间未更新检测
  function checkStaleVehicles(vehicles: any[]) {
    const now = Date.now()
    for (const v of vehicles) {
      if (!v.lastUpdate) continue
      const lastUpdate = new Date(v.lastUpdate).getTime()
      const staleMinutes = (now - lastUpdate) / 60000
      if (staleMinutes > 30 && v.status === 'delivery') {
        addAlert({
          type: 'stale_location',
          level: staleMinutes > 60 ? 'critical' : 'warning',
          vehicleId: v.id,
          vehicleName: v.name,
          message: `${v.name} 已超过 ${Math.floor(staleMinutes)} 分钟未更新位置（配送中状态）`,
          time: new Date().toLocaleString('zh-CN')
        })
      }
    }
  }

  // 低电量预警
  function checkLowBattery(vehicles: any[]) {
    for (const v of vehicles) {
      if (v.battery <= 15 && v.status !== 'charging') {
        addAlert({
          type: 'low_battery',
          level: v.battery <= 5 ? 'critical' : 'warning',
          vehicleId: v.id,
          vehicleName: v.name,
          message: `${v.name} 电量仅剩 ${v.battery}%，需要充电`,
          time: new Date().toLocaleString('zh-CN')
        })
      }
    }
  }

  // 运行所有检测（定时调用）
  function runAllChecks(vehicles: any[]) {
    const now = Date.now()
    // 冷却期：5 分钟
    if (now - lastCheckTime.value < 5 * 60 * 1000) return
    lastCheckTime.value = now

    checkStaleVehicles(vehicles)
    checkLowBattery(vehicles)
  }

  // AI 深度分析
  async function deepAnalyze(vehicleId: string) {
    isAnalyzing.value = true
    try {
      const related = alerts.value.filter(a => a.vehicleId === vehicleId)
      if (related.length === 0) {
        return `车辆 ${vehicleId} 暂无关联告警记录，无法进行深度分析。`
      }
      const prompt = `分析车辆 ${vehicleId} 的异常模式：\n${related.map(a => `- ${a.time}: ${a.message}`).join('\n')}\n请判断是否存在系统性故障风险，给出分析和建议。`
      return await chatCompletion(prompt, [])
    } catch (e) {
      console.error('[aiAlert] deepAnalyze 失败:', e)
      throw e
    } finally {
      isAnalyzing.value = false
    }
  }

  function markRead(id: number) {
    const a = alerts.value.find(x => x.id === id)
    if (a) a.read = true
  }

  function markAllRead() {
    alerts.value.forEach(a => { a.read = true })
  }

  function dismissAlert(id: number) {
    const idx = alerts.value.findIndex(x => x.id === id)
    if (idx !== -1) alerts.value.splice(idx, 1)
  }

  return {
    alerts,
    unreadCount,
    isAnalyzing,
    addAlert,
    checkBatteryAnomaly,
    checkStaleVehicles,
    checkLowBattery,
    runAllChecks,
    deepAnalyze,
    markRead,
    markAllRead,
    dismissAlert
  }
})
