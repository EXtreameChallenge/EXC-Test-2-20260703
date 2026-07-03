import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Order, OrderStatus } from '../api/types'
import { ElMessage } from 'element-plus'

const STORAGE_KEY = 'qingclaw_orders'

const mockOrders: Order[] = [
  { id: 'ORD-20260001', orderNo: 'ORD-20260001', customerName: '张三', customerPhone: '138-0000-0001', recipientName: '王芳', recipientPhone: '138-0000-0101', recipientAddress: '香江路商圈', cargoType: '生鲜', cargoWeight: 5.2, priority: 'urgent', status: 'delivering', estimatedDelivery: '2026-06-25 14:00', assignedVehicle: 'V002', assignedVehicleName: '无人车-002', slaMet: true, cost: 12.5, createdAt: '2026-06-25 08:30', updatedAt: '2026-06-25 10:15' },
  { id: 'ORD-20260002', orderNo: 'ORD-20260002', customerName: '李四', customerPhone: '138-0000-0002', recipientName: '赵敏', recipientPhone: '138-0000-0102', recipientAddress: '万达广场', cargoType: '文件', cargoWeight: 0.5, priority: 'high', status: 'signed', estimatedDelivery: '2026-06-25 11:00', actualDelivery: '2026-06-25 10:45', assignedVehicle: 'V001', assignedVehicleName: '无人车-001', slaMet: true, cost: 8.0, createdAt: '2026-06-25 07:00', updatedAt: '2026-06-25 10:45' },
  { id: 'ORD-20260003', orderNo: 'ORD-20260003', customerName: '王五', customerPhone: '138-0000-0003', recipientName: '孙磊', recipientPhone: '138-0000-0103', recipientAddress: '唐岛湾车辆调度中心', cargoType: '大件', cargoWeight: 25.0, priority: 'medium', status: 'pending', estimatedDelivery: '2026-06-25 16:00', cost: 20.0, createdAt: '2026-06-25 09:00', updatedAt: '2026-06-25 09:00' },
  { id: 'ORD-20260004', orderNo: 'ORD-20260004', customerName: '赵六', customerPhone: '138-0000-0004', recipientName: '周婷', recipientPhone: '138-0000-0104', recipientAddress: '长江路商圈', cargoType: '文件', cargoWeight: 0.3, priority: 'high', status: 'dispatched', estimatedDelivery: '2026-06-25 13:00', assignedVehicle: 'V004', assignedVehicleName: '无人车-004', slaMet: true, cost: 6.5, createdAt: '2026-06-25 08:00', updatedAt: '2026-06-25 09:30' },
  { id: 'ORD-20260005', orderNo: 'ORD-20260005', customerName: '孙七', customerPhone: '138-0000-0005', recipientName: '吴刚', recipientPhone: '138-0000-0105', recipientAddress: '青岛理工大学', cargoType: '包裹', cargoWeight: 3.0, priority: 'medium', status: 'delivering', estimatedDelivery: '2026-06-25 15:00', assignedVehicle: 'V006', assignedVehicleName: '无人车-006', slaMet: true, cost: 10.0, createdAt: '2026-06-25 07:30', updatedAt: '2026-06-25 11:00' },
  { id: 'ORD-20260006', orderNo: 'ORD-20260006', customerName: '周八', customerPhone: '138-0000-0006', recipientName: '郑华', recipientPhone: '138-0000-0106', recipientAddress: '西海岸新区人民医院', cargoType: '生鲜', cargoWeight: 8.5, priority: 'urgent', status: 'returned', estimatedDelivery: '2026-06-25 10:00', actualDelivery: '2026-06-25 10:30', assignedVehicle: 'V005', assignedVehicleName: '无人车-005', slaMet: false, cost: 15.0, deliveryNote: '客户拒收', createdAt: '2026-06-25 06:30', updatedAt: '2026-06-25 10:30' },
  { id: 'ORD-20260007', orderNo: 'ORD-20260007', customerName: '吴九', customerPhone: '138-0000-0007', recipientName: '陈明', recipientPhone: '138-0000-0107', recipientAddress: '黄岛区政府', cargoType: '包裹', cargoWeight: 1.2, priority: 'high', status: 'pending', estimatedDelivery: '2026-06-25 14:30', cost: 7.5, createdAt: '2026-06-25 09:15', updatedAt: '2026-06-25 09:15' },
  { id: 'ORD-20260008', orderNo: 'ORD-20260008', customerName: '郑十', customerPhone: '138-0000-0008', recipientName: '林华', recipientPhone: '138-0000-0108', recipientAddress: '前湾港物流园', cargoType: '大件', cargoWeight: 45.0, priority: 'low', status: 'signed', estimatedDelivery: '2026-06-25 12:00', actualDelivery: '2026-06-25 11:50', assignedVehicle: 'V007', assignedVehicleName: '无人车-007', slaMet: true, cost: 30.0, createdAt: '2026-06-25 06:00', updatedAt: '2026-06-25 11:50' },
  { id: 'ORD-20260009', orderNo: 'ORD-20260009', customerName: '陈明', customerPhone: '138-0000-0009', recipientName: '黄强', recipientPhone: '138-0000-0109', recipientAddress: '利群商厦', cargoType: '文件', cargoWeight: 0.8, priority: 'medium', status: 'cancelled', estimatedDelivery: '2026-06-25 11:30', cost: 0, createdAt: '2026-06-25 07:45', updatedAt: '2026-06-25 08:00' },
  { id: 'ORD-20260010', orderNo: 'ORD-20260010', customerName: '林华', customerPhone: '138-0000-0010', recipientName: '刘洋', recipientPhone: '138-0000-0110', recipientAddress: '黄岛区政府', cargoType: '包裹', cargoWeight: 2.0, priority: 'high', status: 'delivering', estimatedDelivery: '2026-06-25 15:30', assignedVehicle: 'V010', assignedVehicleName: '无人车-010', slaMet: true, cost: 9.0, createdAt: '2026-06-25 08:15', updatedAt: '2026-06-25 10:45' },
  { id: 'ORD-20260011', orderNo: 'ORD-20260011', customerName: '黄强', customerPhone: '138-0000-0011', recipientName: '杨帆', recipientPhone: '138-0000-0111', recipientAddress: '唐岛湾公园充电站', cargoType: '生鲜', cargoWeight: 6.0, priority: 'urgent', status: 'picking', estimatedDelivery: '2026-06-25 13:30', cost: 14.0, createdAt: '2026-06-25 09:30', updatedAt: '2026-06-25 09:30' },
  { id: 'ORD-20260012', orderNo: 'ORD-20260012', customerName: '刘洋', customerPhone: '138-0000-0012', recipientName: '何伟', recipientPhone: '138-0000-0112', recipientAddress: '薛家岛充电中心', cargoType: '包裹', cargoWeight: 4.5, priority: 'medium', status: 'loaded', estimatedDelivery: '2026-06-25 16:30', assignedVehicle: 'V009', assignedVehicleName: '无人车-009', cost: 11.0, createdAt: '2026-06-25 08:45', updatedAt: '2026-06-25 10:00' }
]

function loadOrders(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {}
  return [...mockOrders]
}

function saveOrders(list: Order[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)) } catch {}
}

export const useOrderStore = defineStore('order', () => {
  const orderList = ref<Order[]>(loadOrders())
  const isLoading = ref(false)
  const filterStatus = ref<string>('all')
  const filterPriority = ref<string>('all')
  const searchQuery = ref('')

  const filteredOrders = computed(() => {
    let result = orderList.value
    if (filterStatus.value !== 'all') {
      result = result.filter(o => o.status === filterStatus.value)
    }
    if (filterPriority.value !== 'all') {
      result = result.filter(o => o.priority === filterPriority.value)
    }
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      result = result.filter(o =>
        o.orderNo.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.recipientName.toLowerCase().includes(q) ||
        o.recipientAddress.toLowerCase().includes(q)
      )
    }
    return result
  })

  const stats = computed(() => {
    const list = orderList.value
    const total = list.length
    const pending = list.filter(o => o.status === 'pending').length
    const dispatched = list.filter(o => o.status === 'dispatched' || o.status === 'picking' || o.status === 'loaded').length
    const delivering = list.filter(o => o.status === 'delivering').length
    const signed = list.filter(o => o.status === 'signed').length
    const returned = list.filter(o => o.status === 'returned').length
    const cancelled = list.filter(o => o.status === 'cancelled').length
    const slaMetCount = list.filter(o => (o.status === 'signed' || o.status === 'returned') && o.slaMet === true).length
    const slaTotal = list.filter(o => o.status === 'signed' || o.status === 'returned').length
    const slaRate = slaTotal > 0 ? Math.round(slaMetCount / slaTotal * 100) : 100
    return { total, pending, dispatched, delivering, signed, returned, cancelled, slaRate }
  })

  async function fetchOrders() {
    isLoading.value = true
    orderList.value = loadOrders()
    isLoading.value = false
  }

  function getOrderById(id: string) {
    return orderList.value.find(o => o.id === id)
  }

  async function createOrder(data: Partial<Order>) {
    const newOrder: Order = {
      id: `ORD-${Date.now()}`,
      orderNo: `ORD-${Date.now()}`,
      customerName: data.customerName || '',
      customerPhone: data.customerPhone || '',
      recipientName: data.recipientName || '',
      recipientPhone: data.recipientPhone || '',
      recipientAddress: data.recipientAddress || data.destination || '',
      cargoType: data.cargoType || '包裹',
      cargoWeight: data.cargoWeight || 1,
      priority: data.priority || 'medium',
      status: 'pending',
      estimatedDelivery: data.estimatedDelivery || '',
      cost: 0,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
    }
    orderList.value.unshift(newOrder)
    saveOrders(orderList.value)
    ElMessage.success('订单创建成功')
    return newOrder
  }

  async function dispatchOrderAction(orderId: string, vehicleId: string) {
    const order = orderList.value.find(o => o.id === orderId)
    if (order) {
      order.status = 'dispatched'
      order.assignedVehicle = vehicleId
      order.updatedAt = new Date().toISOString().slice(0, 16).replace('T', ' ')
      saveOrders(orderList.value)
    }
    ElMessage.success('调度成功')
  }

  async function signOrderAction(orderId: string, proof: string, note: string) {
    const order = orderList.value.find(o => o.id === orderId)
    if (order) {
      order.status = 'signed'
      order.actualDelivery = new Date().toISOString().slice(0, 16).replace('T', ' ')
      order.deliveryProof = proof
      order.deliveryNote = note
      order.slaMet = new Date(order.actualDelivery) <= new Date(order.estimatedDelivery)
      order.updatedAt = order.actualDelivery
      saveOrders(orderList.value)
    }
    ElMessage.success('签收确认成功')
  }

  async function returnOrderAction(orderId: string, reason: string) {
    const order = orderList.value.find(o => o.id === orderId)
    if (order) {
      order.status = 'returned'
      order.deliveryNote = reason
      order.slaMet = false
      order.updatedAt = new Date().toISOString().slice(0, 16).replace('T', ' ')
      saveOrders(orderList.value)
    }
    ElMessage.success('退回操作成功')
  }

  async function deleteOrderAction(id: string) {
    orderList.value = orderList.value.filter(o => o.id !== id)
    saveOrders(orderList.value)
    ElMessage.success('订单已删除')
  }

  // ========== 模拟引擎：推进订单状态流转 ==========
  function tickOrders(vehicleList: any[]) {
    const ts = new Date().toISOString().slice(0, 16).replace('T', ' ')
    let changed = false
    for (const order of orderList.value) {
      switch (order.status) {
        case 'pending':
          if (Math.random() < 0.3) {
            const free = vehicleList.find((v: any) => v.status === 'standby' && v.battery > 20)
            if (free) {
              order.status = 'dispatched'
              order.assignedVehicle = free.id
              order.assignedVehicleName = free.name
              order.updatedAt = ts
              changed = true
            }
          }
          break
        case 'dispatched':
          if (Math.random() < 0.4) { order.status = 'picking'; order.updatedAt = ts; changed = true }
          break
        case 'picking':
          if (Math.random() < 0.5) { order.status = 'loaded'; order.updatedAt = ts; changed = true }
          break
        case 'loaded':
          if (Math.random() < 0.6) { order.status = 'delivering'; order.updatedAt = ts; changed = true }
          break
        case 'delivering':
          if (Math.random() < 0.2) {
            if (Math.random() < 0.85) {
              order.status = 'signed'
              order.actualDelivery = ts
              order.slaMet = new Date(order.actualDelivery) <= new Date(order.estimatedDelivery)
            } else {
              order.status = 'returned'
              order.actualDelivery = ts
              order.deliveryNote = '客户不在家'
              order.slaMet = false
            }
            order.updatedAt = ts
            changed = true
          }
          break
      }
    }
    if (changed) saveOrders(orderList.value)
  }

  // ========== 模拟引擎：创建新订单 ==========
  function addMockOrder(template: any) {
    const id = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const ts = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const estMin = 30 + Math.floor(Math.random() * 90)
    const estimatedDelivery = new Date(Date.now() + estMin * 60000).toISOString().slice(0, 16).replace('T', ' ')
    orderList.value.unshift({
      id, orderNo: id,
      customerName: template.customerName,
      customerPhone: `138-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
      recipientName: template.customerName,
      recipientPhone: `139-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
      recipientAddress: template.recipientAddress,
      cargoType: template.cargoType,
      cargoWeight: +(template.cargoWeight + (Math.random() * 2 - 1)).toFixed(1),
      priority: template.priority,
      status: 'pending',
      estimatedDelivery,
      cost: template.cost,
      createdAt: ts, updatedAt: ts,
    } as Order)
    saveOrders(orderList.value)
    if (orderList.value.length > 30) {
      orderList.value = orderList.value.slice(0, 30)
      saveOrders(orderList.value)
    }
  }

  // ========== 模拟引擎：重置订单到初始状态 ==========
  function resetOrders() {
    orderList.value = [...mockOrders]
    saveOrders(orderList.value)
  }

  return {
    orderList, isLoading, filterStatus, filterPriority, searchQuery,
    filteredOrders, stats,
    fetchOrders, getOrderById, createOrder,
    dispatchOrderAction, signOrderAction, returnOrderAction, deleteOrderAction,
    tickOrders, addMockOrder, resetOrders
  }
})
