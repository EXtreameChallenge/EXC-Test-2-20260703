import { useVehicleStore } from '../../stores/vehicle'
import { useTaskStore } from '../../stores/task'
import { tasks, alerts, workOrders, users, hourlyOrders, regionDistribution, dashboardStats } from '../../data/mock'

export function collectReportData(reportType = '日报') {
  const vehicleStore = useVehicleStore()
  const taskStore = useTaskStore()

  const vehicleList = vehicleStore.vehicleList
  const taskList = taskStore.taskList.length > 0 ? taskStore.taskList : tasks

  const vehicleStatusCounts = vehicleStore.statusCounts
  const taskStatusCounts = taskStore.statusCounts

  const totalTasks = Object.values(taskStatusCounts).reduce((a, b) => a + b, 0)
  const completedTasks = taskStatusCounts.completed || 0

  return {
    metadata: {
      generatedAt: new Date().toLocaleString('zh-CN'),
      reportType,
      companyName: 'QingClaw无人车队',
    },
    summary: {
      totalVehicles: vehicleList.length,
      todayOrders: totalTasks,
      completionRate: totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : '0.0',
      avgTime: vehicleList.length > 0
        ? Math.round(vehicleList.reduce((s, v) => s + (v.mileage || 0), 0) / vehicleList.length / 500)
        : 0,
      powerConsumption: vehicleList.length > 0
        ? (vehicleList.reduce((s, v) => s + (100 - v.battery), 0) * 0.5).toFixed(1)
        : '0.0',
      totalWorkOrders: workOrders.length,
      pendingAlerts: alerts.filter(a => a.status === 'unconfirmed').length,
      activeUsers: users.filter(u => u.status === 'active').length,
    },
    vehicles: vehicleList.map(v => ({
      id: v.id, name: v.name, model: v.model, status: v.status,
      battery: v.battery, mileage: v.mileage, location: v.location, lastUpdate: v.lastUpdate,
    })),
    tasks: taskList.map(t => ({
      id: t.id, name: t.name, status: t.status, destination: t.destination,
      cargoType: t.cargoType, vehicleName: t.vehicleName || t.vehicleId || '-',
      executeTime: t.executeTime, progress: t.progress ?? 0,
    })),
    alerts: alerts.map(a => ({
      id: a.id, level: a.level, message: a.message,
      vehicleName: a.vehicleName || a.vehicleId || '-',
      time: a.time, status: a.status,
    })),
    workOrders: workOrders.map(w => ({
      id: w.id, title: w.title, status: w.status, priority: w.priority,
      assignee: w.assignee || '未分配', createdAt: w.createdAt, completedAt: w.completedAt || '-',
    })),
    users: users.map(u => ({
      id: u.id, username: u.username, name: u.name, email: u.email,
      role: u.role, status: u.status,
    })),
    hourlyOrders: [...hourlyOrders],
    regionDistribution: [...regionDistribution],
    vehicleStatusDistribution: {
      standby: vehicleStatusCounts.standby,
      delivery: vehicleStatusCounts.delivery,
      charging: vehicleStatusCounts.charging,
      fault: vehicleStatusCounts.fault,
    },
    taskStatusDistribution: {
      pending: taskStatusCounts.pending || 0,
      confirmed: taskStatusCounts.confirmed || 0,
      executing: taskStatusCounts.executing || 0,
      completed: taskStatusCounts.completed || 0,
      cancelled: taskStatusCounts.cancelled || 0,
    },
    alertSeverityBreakdown: {
      critical: alerts.filter(a => a.level === 'critical').length,
      warning: alerts.filter(a => a.level === 'warning').length,
      info: alerts.filter(a => a.level === 'info').length,
    },
    workOrderPriorityBreakdown: {
      high: workOrders.filter(w => w.priority === 'high').length,
      medium: workOrders.filter(w => w.priority === 'medium').length,
      low: workOrders.filter(w => w.priority === 'low').length,
    },
  }
}
