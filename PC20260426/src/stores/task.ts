import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { tasks as mockTasks } from '../data/mock'
import type { Task, ApiResponse, PageResult } from '../api/types'
import * as api from '../api/index.js'
import { on as wsOn, off as wsOff } from '../utils/websocket.js'
import { ElMessage } from 'element-plus'

export const useTaskStore = defineStore('task', () => {
  const taskList = ref<Task[]>([...mockTasks])
  const filterStatus = ref<string>('all')
  const isLoading = ref(false)

  const filteredTasks = computed(() => {
    let result = taskList.value
    if (filterStatus.value !== 'all') {
      result = result.filter(t => t.status === filterStatus.value)
    }
    return result
  })

  const statusCounts = computed(() => {
    const counts = { pending: 0, confirmed: 0, executing: 0, completed: 0, cancelled: 0 }
    taskList.value.forEach(t => {
      counts[t.status]++
    })
    return counts
  })

  async function fetchTasks() {
    isLoading.value = true
    try {
      const res = await api.getTasks({ page: 1, size: 50 }) as { data: ApiResponse<PageResult<Task>> }
      const list = res.data?.data?.list || res.data?.data?.records || res.data?.records || []
      if (Array.isArray(list) && list.length > 0) {
        taskList.value = list.map((t: any) => ({
          id: t.id || String(t.taskId),
          name: t.title || t.name || `任务-${t.id}`,
          status: mapBackendTaskStatus(t.status),
          destination: t.destination || t.targetLocation || '',
          cargoType: t.cargoType || t.cargo || '通用',
          vehicleId: t.vehicleId || undefined,
          vehicleName: t.vehicleName || t.vehicleId || undefined,
          executeTime: t.executeTime || t.scheduledTime || '',
          createdAt: t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 16).replace('T', ' ') : '',
          priority: t.priority || 'medium',
          completedTime: t.completedTime || t.completedAt || '',
          creatorId: t.creatorId || t.createdBy || '',
          description: t.description || t.remark || ''
        }))
      }
    } catch (e: any) {
      console.error('Task fetch failed:', e.message)
      ElMessage.error('加载任务列表失败')
    } finally {
      isLoading.value = false
    }
  }

  function mapBackendTaskStatus(status: string): Task['status'] {
    const map: Record<string, Task['status']> = {
      pending: 'pending',
      confirmed: 'confirmed',
      executing: 'executing',
      in_progress: 'executing',
      completed: 'completed',
      done: 'completed',
      cancelled: 'cancelled',
      canceled: 'cancelled'
    }
    return map[status] || 'pending'
  }

  function mapFrontendTaskStatus(status: Task['status']): string {
    const map: Record<string, string> = {
      pending: 'pending',
      confirmed: 'confirmed',
      executing: 'executing',
      completed: 'completed',
      cancelled: 'cancelled'
    }
    return map[status] || status
  }

  const addTask = async (task: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...task,
      id: `T${String(taskList.value.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      progress: task.progress ?? 0,
      priority: task.priority || 'medium'
    }
    taskList.value.unshift(newTask)
    try {
      await api.createTask({
        id: newTask.id,
        name: newTask.name,
        destination: newTask.destination,
        cargoType: newTask.cargoType,
        vehicleId: newTask.vehicleId,
        priority: newTask.priority,
        status: mapFrontendTaskStatus(newTask.status),
        originLat: (task as any).originLat,
        originLng: (task as any).originLng,
        destLat: (task as any).destLat,
        destLng: (task as any).destLng
      })
    } catch (e: any) {
      taskList.value.shift()
      throw e
    }
  }

  const updateTaskStatus = async (id: string, status: Task['status']) => {
    const task = taskList.value.find(t => t.id === id)
    const prevStatus = task?.status
    if (task) {
      task.status = status
    }
    try {
      await api.updateTaskStatus(id, mapFrontendTaskStatus(status))
    } catch (e: any) {
      if (task && prevStatus) task.status = prevStatus
      throw e
    }
  }

  const deleteTask = async (id: string) => {
    const index = taskList.value.findIndex(t => t.id === id)
    if (index === -1) return
    const removed = taskList.value.splice(index, 1)[0]
    try {
      await api.deleteTask(id)
    } catch (e: any) {
      taskList.value.splice(index, 0, removed)
      throw e
    }
  }

  const updateTask = async (id: string, updates: Partial<Task>) => {
    const task = taskList.value.find(t => t.id === id)
    if (!task) return
    const prev = { ...task }
    Object.assign(task, updates)
    try {
      await api.updateTask(id, {
        id: id,
        name: task.name,
        destination: task.destination,
        cargoType: task.cargoType,
        priority: task.priority,
        status: mapFrontendTaskStatus(task.status)
      })
    } catch (e: any) {
      Object.assign(task, prev)
      throw e
    }
  }

  const assignVehicle = async (taskId: string, vehicleId: string) => {
    const task = taskList.value.find(t => t.id === taskId)
    const prevVehicleId = task?.vehicleId
    const prevVehicleName = task?.vehicleName
    if (task) {
      task.vehicleId = vehicleId
    }
    try {
      await api.assignVehicleToTask(taskId, vehicleId)
    } catch (e: any) {
      if (task) {
        task.vehicleId = prevVehicleId
        task.vehicleName = prevVehicleName
      }
      throw e
    }
  }

  function handleWsTaskUpdate(data: any) {
    if (!data) return
    fetchTasks()
  }

  function initWebSocket() {
    wsOn('task-update', handleWsTaskUpdate)
  }

  function cleanupWebSocket() {
    wsOff('task-update', handleWsTaskUpdate)
  }

  // ========== 模拟引擎：创建新任务 ==========
  function addMockTask(template: any) {
    const id = `T${String(taskList.value.length + 1).padStart(3, '0')}`
    const ts = new Date().toISOString().slice(0, 16).replace('T', ' ')
    taskList.value.unshift({
      id, name: template.name, status: 'pending',
      destination: template.destination, cargoType: template.cargoType,
      priority: template.priority, executeTime: ts, createdAt: ts, progress: 0,
    })
    if (taskList.value.length > 20) {
      const removable = taskList.value.filter(t => t.status === 'completed' || t.status === 'cancelled')
      for (let i = 0; i < 3 && i < removable.length; i++) {
        const idx = taskList.value.indexOf(removable[i])
        if (idx !== -1) taskList.value.splice(idx, 1)
      }
    }
  }

  // ========== 模拟引擎：重置任务到初始状态 ==========
  function resetTasks() {
    taskList.value = [...mockTasks]
  }

  return {
    taskList,
    filterStatus,
    filteredTasks,
    statusCounts,
    isLoading,
    addTask,
    updateTask,
    updateTaskStatus,
    deleteTask,
    assignVehicle,
    fetchTasks,
    initWebSocket,
    cleanupWebSocket,
    addMockTask,
    resetTasks
  }
})
