import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('../../api/index.js', () => ({
  getTasks: vi.fn(),
  createTask: vi.fn(),
  updateTaskStatus: vi.fn(),
}))

vi.mock('../../utils/websocket.js', () => ({
  on: vi.fn(),
  off: vi.fn(),
}))

import { useTaskStore } from '../../stores/task'
import * as api from '../../api/index.js'
import * as ws from '../../utils/websocket.js'

const mockedApi = vi.mocked(api)
const mockedWs = vi.mocked(ws)

describe('useTaskStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('initial state', () => {
    it('should initialize with mock task data', () => {
      const store = useTaskStore()
      expect(store.taskList.length).toBeGreaterThan(0)
      expect(store.filterStatus).toBe('all')
      expect(store.isLoading).toBe(false)
    })

    it('should have tasks with valid statuses', () => {
      const store = useTaskStore()
      const validStatuses = ['pending', 'confirmed', 'executing', 'completed', 'cancelled']
      store.taskList.forEach(task => {
        expect(validStatuses).toContain(task.status)
      })
    })
  })

  describe('filteredTasks', () => {
    it('should return all tasks when filterStatus is "all"', () => {
      const store = useTaskStore()
      store.filterStatus = 'all'
      expect(store.filteredTasks.length).toBe(store.taskList.length)
    })

    it('should filter tasks by status', () => {
      const store = useTaskStore()
      store.filterStatus = 'executing'
      const executing = store.filteredTasks
      expect(executing.length).toBeGreaterThan(0)
      executing.forEach(t => {
        expect(t.status).toBe('executing')
      })
    })

    it('should return empty array when no tasks match filter', () => {
      const store = useTaskStore()
      // Make sure no tasks have a specific status
      store.taskList.forEach(t => { t.status = 'pending' })
      store.filterStatus = 'completed'
      expect(store.filteredTasks.length).toBe(0)
    })
  })

  describe('statusCounts', () => {
    it('should count tasks by status', () => {
      const store = useTaskStore()
      const counts = store.statusCounts
      expect(counts.pending).toBeGreaterThanOrEqual(0)
      expect(counts.confirmed).toBeGreaterThanOrEqual(0)
      expect(counts.executing).toBeGreaterThanOrEqual(0)
      expect(counts.completed).toBeGreaterThanOrEqual(0)
      expect(counts.cancelled).toBeGreaterThanOrEqual(0)
      const total = counts.pending + counts.confirmed + counts.executing + counts.completed + counts.cancelled
      expect(total).toBe(store.taskList.length)
    })
  })

  describe('fetchTasks', () => {
    it('should load tasks from API and replace the list', async () => {
      const apiTasks = {
        list: [
          { id: 'API-T1', title: 'API Task 1', status: 'pending', destination: 'Zone A', cargoType: 'parcel' },
          { id: 'API-T2', title: 'API Task 2', status: 'in_progress', destination: 'Zone B', cargoType: 'food' },
        ]
      }
      mockedApi.getTasks.mockResolvedValueOnce({ data: { data: apiTasks } } as any)

      const store = useTaskStore()
      await store.fetchTasks()

      expect(store.taskList.length).toBe(2)
      expect(store.taskList[0].name).toBe('API Task 1')
      expect(store.taskList[0].status).toBe('pending')
      expect(store.taskList[1].status).toBe('executing') // in_progress -> executing
    })

    it('should use mock data on API failure', async () => {
      mockedApi.getTasks.mockRejectedValueOnce(new Error('Network error'))

      const store = useTaskStore()
      const originalLength = store.taskList.length

      await store.fetchTasks()

      expect(store.taskList.length).toBe(originalLength)
    })

    it('should handle API response with records field', async () => {
      const apiTasks = {
        records: [
          { taskId: 'REC1', name: 'Record Task 1', status: 'completed', targetLocation: 'Zone C' },
        ]
      }
      mockedApi.getTasks.mockResolvedValueOnce({ data: { data: apiTasks } } as any)

      const store = useTaskStore()
      await store.fetchTasks()

      expect(store.taskList.length).toBe(1)
      expect(store.taskList[0].id).toBe('REC1')
    })

    it('should map backend statuses correctly', async () => {
      const apiTasks = {
        list: [
          { id: 'T1', status: 'pending' },
          { id: 'T2', status: 'confirmed' },
          { id: 'T3', status: 'in_progress' },
          { id: 'T4', status: 'done' },
          { id: 'T5', status: 'canceled' },
        ]
      }
      mockedApi.getTasks.mockResolvedValueOnce({ data: { data: apiTasks } } as any)

      const store = useTaskStore()
      await store.fetchTasks()

      expect(store.taskList.find(t => t.id === 'T1')!.status).toBe('pending')
      expect(store.taskList.find(t => t.id === 'T2')!.status).toBe('confirmed')
      expect(store.taskList.find(t => t.id === 'T3')!.status).toBe('executing')
      expect(store.taskList.find(t => t.id === 'T4')!.status).toBe('completed')
      expect(store.taskList.find(t => t.id === 'T5')!.status).toBe('cancelled')
    })

    it('should handle empty list from API gracefully', async () => {
      mockedApi.getTasks.mockResolvedValueOnce({ data: { data: { list: [] } } } as any)

      const store = useTaskStore()
      const originalLength = store.taskList.length

      await store.fetchTasks()

      // Empty list means keep mock data
      expect(store.taskList.length).toBe(originalLength)
    })
  })

  describe('addTask', () => {
    it('should add a new task to the beginning of the list', async () => {
      mockedApi.createTask.mockResolvedValueOnce({ data: {} } as any)

      const store = useTaskStore()
      const originalLength = store.taskList.length

      await store.addTask({
        name: 'New Delivery Task',
        status: 'pending',
        destination: 'New Zone',
        cargoType: 'electronics',
        executeTime: '2024-06-01 15:00',
      })

      expect(store.taskList.length).toBe(originalLength + 1)
      expect(store.taskList[0].name).toBe('New Delivery Task')
      expect(store.taskList[0].destination).toBe('New Zone')
      expect(store.taskList[0].createdAt).toBeTruthy()
    })

    it('should call API createTask with mapped data', async () => {
      mockedApi.createTask.mockResolvedValueOnce({ data: {} } as any)

      const store = useTaskStore()
      await store.addTask({
        name: 'Task for API',
        status: 'confirmed',
        destination: 'Zone X',
        cargoType: 'food',
        executeTime: '2024-06-01 16:00',
      })

      expect(mockedApi.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Task for API',
          destination: 'Zone X',
          cargoType: 'food',
          status: 'confirmed',
        })
      )
    })

    it('should revert local add on API failure', async () => {
      mockedApi.createTask.mockRejectedValueOnce(new Error('API error'))

      const store = useTaskStore()
      const originalLength = store.taskList.length

      try {
        await store.addTask({
          name: 'Will fail API',
          status: 'pending',
          destination: 'Zone Y',
          cargoType: 'parcel',
          executeTime: '2024-06-01 17:00',
        })
      } catch {
        // Expected to throw
      }

      // Task should be reverted on API failure
      expect(store.taskList.length).toBe(originalLength)
    })
  })

  describe('updateTaskStatus', () => {
    it('should update task status locally', async () => {
      mockedApi.updateTaskStatus.mockResolvedValueOnce({ data: {} } as any)

      const store = useTaskStore()
      const task = store.taskList.find(t => t.status === 'pending') || store.taskList[0]
      const taskId = task.id

      await store.updateTaskStatus(taskId, 'confirmed')

      const updated = store.taskList.find(t => t.id === taskId)!
      expect(updated.status).toBe('confirmed')
    })

    it('should call API with correct parameters', async () => {
      mockedApi.updateTaskStatus.mockResolvedValueOnce({ data: {} } as any)

      const store = useTaskStore()
      await store.updateTaskStatus('T001', 'executing')

      expect(mockedApi.updateTaskStatus).toHaveBeenCalledWith('T001', 'executing')
    })

    it('should revert local update on API failure', async () => {
      mockedApi.updateTaskStatus.mockRejectedValueOnce(new Error('API error'))

      const store = useTaskStore()
      const task = store.taskList[0]
      const originalStatus = task.status

      try {
        await store.updateTaskStatus(task.id, 'completed')
      } catch {
        // Expected to throw
      }

      // Status should be reverted on API failure
      expect(store.taskList.find(t => t.id === task.id)!.status).toBe(originalStatus)
    })

    it('should support full status transition flow: pending -> confirmed -> executing -> completed', async () => {
      mockedApi.updateTaskStatus.mockResolvedValue({ data: {} } as any)

      const store = useTaskStore()
      store.taskList = [{
        id: 'FLOW1',
        name: 'Flow Task',
        status: 'pending',
        destination: 'Zone',
        cargoType: 'parcel',
        executeTime: '2024-06-01 10:00',
        createdAt: '2024-06-01 09:00',
      }]

      await store.updateTaskStatus('FLOW1', 'confirmed')
      expect(store.taskList[0].status).toBe('confirmed')

      await store.updateTaskStatus('FLOW1', 'executing')
      expect(store.taskList[0].status).toBe('executing')

      await store.updateTaskStatus('FLOW1', 'completed')
      expect(store.taskList[0].status).toBe('completed')
    })

    it('should support cancellation from pending status', async () => {
      mockedApi.updateTaskStatus.mockResolvedValue({ data: {} } as any)

      const store = useTaskStore()
      store.taskList = [{
        id: 'CANCEL1',
        name: 'Cancel Task',
        status: 'pending',
        destination: 'Zone',
        cargoType: 'food',
        executeTime: '2024-06-01 10:00',
        createdAt: '2024-06-01 09:00',
      }]

      await store.updateTaskStatus('CANCEL1', 'cancelled')
      expect(store.taskList[0].status).toBe('cancelled')
    })
  })

  describe('WebSocket handling', () => {
    it('should register task-update handler on initWebSocket', () => {
      const store = useTaskStore()
      store.initWebSocket()

      expect(mockedWs.on).toHaveBeenCalledWith('task-update', expect.any(Function))
    })

    it('should refetch tasks on WebSocket task-update message', () => {
      const store = useTaskStore()
      store.initWebSocket()

      const wsHandler = mockedWs.on.mock.calls.find((c: any[]) => c[0] === 'task-update')?.[1] as Function
      expect(wsHandler).toBeDefined()

      mockedApi.getTasks.mockResolvedValueOnce({ data: { data: { list: [] } } } as any)
      wsHandler({ taskId: 'T001', status: 'completed' })

      expect(mockedApi.getTasks).toHaveBeenCalled()
    })

    it('should ignore null WebSocket messages', () => {
      const store = useTaskStore()
      store.initWebSocket()

      const wsHandler = mockedWs.on.mock.calls.find((c: any[]) => c[0] === 'task-update')?.[1] as Function

      const originalLength = store.taskList.length
      wsHandler(null)

      expect(store.taskList.length).toBe(originalLength)
    })

    it('should cleanup WebSocket on cleanupWebSocket', () => {
      const store = useTaskStore()
      store.initWebSocket()
      store.cleanupWebSocket()

      expect(mockedWs.off).toHaveBeenCalledWith('task-update', expect.any(Function))
    })
  })
})
