export interface ApiResponse<T> {
  code: number
  message: string
  data: T
  timestamp: number
}

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  size: number
  totalPages: number
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  name: string
  roleKey: string
}

export interface LoginResponse {
  token: string
  refreshToken: string
  user: {
    id: number
    username: string
    name: string
    role: string
  }
}

export interface Vehicle {
  id: string
  name: string
  model: string
  status: 'standby' | 'delivery' | 'charging' | 'fault'
  battery: number
  mileage: number
  location: string
  lastUpdate: string
  driver?: string
  type?: string
  latitude?: number
  longitude?: number
}

export interface Task {
  id: string
  name: string
  status: 'pending' | 'confirmed' | 'executing' | 'completed' | 'cancelled'
  destination: string
  cargoType: string
  vehicleId?: string
  vehicleName?: string
  executeTime: string
  createdAt: string
  progress?: number
  priority?: 'urgent' | 'high' | 'medium' | 'low'
  completedTime?: string
  creatorId?: string
  description?: string
}

export interface Alert {
  id: string
  level: string
  message: string
  vehicleId?: string
  vehicleName?: string
  time: string
  status: string
}

export interface Conversation {
  id: number
  title: string
  createdAt: string
}

export interface ChatMessage {
  id: number
  role: string
  content: string
  createdAt: string
}

export interface DashboardData {
  vehicleStatusDistribution: { status: string; count: number }[]
  taskCompletionRate: number
  avgDeliveryTime: number
  hourlyOrders: { hour: number; count: number }[]
  regionDistribution: { region: string; count: number }[]
  topVehicles: { id: string; name: string; mileage: number; battery: number }[]
  aiInsights: string[]
}

export type OrderStatus = 'pending' | 'dispatched' | 'picking' | 'loaded' | 'delivering' | 'delivered' | 'signed' | 'returned' | 'cancelled'
export type OrderPriority = 'urgent' | 'high' | 'medium' | 'low'

export interface Order {
  id: string
  orderNo: string
  customerName: string
  customerPhone: string
  recipientName: string
  recipientPhone: string
  recipientAddress: string
  cargoType: string
  cargoWeight: number
  cargoVolume?: number
  specialRequirement?: string
  status: OrderStatus
  priority: OrderPriority
  estimatedDelivery: string
  actualDelivery?: string
  slaMet?: boolean
  assignedVehicle?: string
  assignedVehicleName?: string
  assignedTask?: string
  deliveryProof?: string
  deliveryNote?: string
  cost?: number
  createdAt: string
  updatedAt: string
}

export interface OrderStats {
  total: number
  pending: number
  dispatched: number
  delivering: number
  signed: number
  returned: number
  slaRate: number
}
