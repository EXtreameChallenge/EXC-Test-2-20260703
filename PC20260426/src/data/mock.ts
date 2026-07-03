export interface Vehicle {
  id: string
  name: string
  model: string
  status: 'standby' | 'delivery' | 'charging' | 'fault'
  battery: number
  mileage: number
  location: string
  latitude?: number
  longitude?: number
  lastUpdate: string
  driver?: string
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
}

export interface Alert {
  id: string
  level: 'critical' | 'warning' | 'info'
  message: string
  vehicleId?: string
  vehicleName?: string
  time: string
  status: 'unconfirmed' | 'confirmed' | 'ignored'
}

export interface WorkOrder {
  id: string
  title: string
  status: 'pending' | 'processing' | 'completed'
  priority: 'high' | 'medium' | 'low'
  assignee?: string
  createdAt: string
  completedAt?: string
}

export interface User {
  id: string
  username: string
  name: string
  email: string
  role: string
  status: 'active' | 'disabled'
  createdAt: string
}

export const vehicles: Vehicle[] = [
  { id: 'V001', name: '无人车-001', model: 'DM-A1', status: 'standby', battery: 87, mileage: 12580, location: '唐岛湾公园', latitude: 35.946, longitude: 120.197, lastUpdate: '2024-01-15 14:30', driver: '自动' },
  { id: 'V002', name: '无人车-002', model: 'DM-A1', status: 'delivery', battery: 62, mileage: 23410, location: '香江路商圈', latitude: 35.973, longitude: 120.161, lastUpdate: '2024-01-15 14:28', driver: '自动' },
  { id: 'V003', name: '无人车-003', model: 'DM-A2', status: 'charging', battery: 18, mileage: 18920, location: '薛家岛充电中心', latitude: 35.962, longitude: 120.240, lastUpdate: '2024-01-15 14:25', driver: '自动' },
  { id: 'V004', name: '无人车-004', model: 'DM-A1', status: 'delivery', battery: 91, mileage: 8760, location: '青岛理工大学(黄岛校区)', latitude: 36.002, longitude: 120.134, lastUpdate: '2024-01-15 14:32', driver: '自动' },
  { id: 'V005', name: '无人车-005', model: 'DM-A2', status: 'fault', battery: 45, mileage: 32150, location: '万达广场(黄岛店)', latitude: 35.952, longitude: 120.181, lastUpdate: '2024-01-15 14:20', driver: '自动' },
  { id: 'V006', name: '无人车-006', model: 'DM-A1', status: 'delivery', battery: 73, mileage: 15670, location: '长江购物广场', latitude: 35.951, longitude: 120.170, lastUpdate: '2024-01-15 14:29', driver: '自动' },
  { id: 'V007', name: '无人车-007', model: 'DM-A2', status: 'standby', battery: 95, mileage: 6780, location: '长城文化公园', latitude: 35.964, longitude: 120.148, lastUpdate: '2024-01-15 14:31', driver: '自动' },
  { id: 'V008', name: '无人车-008', model: 'DM-A1', status: 'charging', battery: 28, mileage: 28900, location: '千禧银杏苑', latitude: 35.955, longitude: 120.163, lastUpdate: '2024-01-15 14:22', driver: '自动' },
  { id: 'V009', name: '无人车-009', model: 'DM-A2', status: 'standby', battery: 55, mileage: 19840, location: '中国石油大学(华东)', latitude: 35.942, longitude: 120.163, lastUpdate: '2024-01-15 14:27', driver: '自动' },
  { id: 'V010', name: '无人车-010', model: 'DM-A1', status: 'delivery', battery: 88, mileage: 11230, location: '悦湖兰庭', latitude: 35.957, longitude: 120.166, lastUpdate: '2024-01-15 14:33', driver: '自动' },
  { id: 'V011', name: '无人车-011', model: 'DM-A2', status: 'delivery', battery: 41, mileage: 24560, location: '山东科技大学(青岛校区)', latitude: 35.957, longitude: 120.118, lastUpdate: '2024-01-15 14:26', driver: '自动' },
  { id: 'V012', name: '无人车-012', model: 'DM-A1', status: 'charging', battery: 19, mileage: 36780, location: '西海岸新区人民医院', latitude: 35.944, longitude: 120.153, lastUpdate: '2024-01-15 14:21', driver: '自动' }
]

export const tasks: Task[] = [
  { id: 'T001', name: '配送任务-001', status: 'executing', destination: '香江路商圈', cargoType: '快递包裹', vehicleId: 'V002', vehicleName: '无人车-002', executeTime: '2024-01-15 14:00', createdAt: '2024-01-15 10:00', progress: 65 },
  { id: 'T002', name: '配送任务-002', status: 'executing', destination: '万达广场', cargoType: '餐饮外卖', vehicleId: 'V006', vehicleName: '无人车-006', executeTime: '2024-01-15 15:00', createdAt: '2024-01-15 11:00', progress: 30 },
  { id: 'T003', name: '配送任务-003', status: 'pending', destination: '唐岛湾车辆调度中心', cargoType: '生活用品', vehicleId: undefined, vehicleName: undefined, executeTime: '2024-01-15 16:00', createdAt: '2024-01-15 12:00', progress: 0 },
  { id: 'T004', name: '配送任务-004', status: 'completed', destination: '黄岛区政府', cargoType: '工业零件', vehicleId: 'V009', vehicleName: '无人车-009', executeTime: '2024-01-15 13:00', createdAt: '2024-01-15 09:00', progress: 100 },
  { id: 'T005', name: '配送任务-005', status: 'cancelled', destination: '青岛理工大学', cargoType: '图书资料', vehicleId: undefined, vehicleName: undefined, executeTime: '2024-01-15 17:00', createdAt: '2024-01-15 08:00', progress: 0 },
  { id: 'T006', name: '配送任务-006', status: 'executing', destination: '西海岸新区人民医院', cargoType: '医疗用品', vehicleId: 'V011', vehicleName: '无人车-011', executeTime: '2024-01-15 14:30', createdAt: '2024-01-15 11:30', progress: 40 },
  { id: 'T007', name: '配送任务-007', status: 'pending', destination: '前湾港物流园', cargoType: '快递包裹', vehicleId: undefined, vehicleName: undefined, executeTime: '2024-01-15 18:00', createdAt: '2024-01-15 13:00', progress: 0 },
  { id: 'T008', name: '配送任务-008', status: 'completed', destination: '薛家岛充电中心', cargoType: '电子产品', vehicleId: 'V004', vehicleName: '无人车-004', executeTime: '2024-01-15 12:00', createdAt: '2024-01-15 08:30', progress: 100 }
]

export const alerts: Alert[] = [
  { id: 'A001', level: 'critical', message: '车辆V005发生故障，无法行驶', vehicleId: 'V005', vehicleName: '无人车-005', time: '2024-01-15 14:20', status: 'unconfirmed' },
  { id: 'A002', level: 'warning', message: '车辆V003电量低于20%，建议充电', vehicleId: 'V003', vehicleName: '无人车-003', time: '2024-01-15 14:15', status: 'unconfirmed' },
  { id: 'A003', level: 'info', message: '车辆V001已完成充电', vehicleId: 'V001', vehicleName: '无人车-001', time: '2024-01-15 14:10', status: 'confirmed' },
  { id: 'A004', level: 'warning', message: '车辆V008充电异常中断', vehicleId: 'V008', vehicleName: '无人车-008', time: '2024-01-15 14:05', status: 'unconfirmed' },
  { id: 'A005', level: 'critical', message: '车辆V012电池温度过高', vehicleId: 'V012', vehicleName: '无人车-012', time: '2024-01-15 14:00', status: 'unconfirmed' },
  { id: 'A006', level: 'info', message: '车辆V007已到达灵山卫充电站', vehicleId: 'V007', vehicleName: '无人车-007', time: '2024-01-15 13:55', status: 'confirmed' }
]

export const workOrders: WorkOrder[] = [
  { id: 'W001', title: 'V005故障维修', status: 'processing', priority: 'high', assignee: '张师傅', createdAt: '2024-01-15 14:25', completedAt: undefined },
  { id: 'W002', title: 'V012电池检查', status: 'pending', priority: 'high', assignee: undefined, createdAt: '2024-01-15 14:20', completedAt: undefined },
  { id: 'W003', title: 'V003常规保养', status: 'completed', priority: 'medium', assignee: '李师傅', createdAt: '2024-01-15 10:00', completedAt: '2024-01-15 12:00' },
  { id: 'W004', title: 'V008路线校准', status: 'pending', priority: 'low', assignee: undefined, createdAt: '2024-01-15 14:10', completedAt: undefined },
  { id: 'W005', title: 'V001系统升级', status: 'completed', priority: 'medium', assignee: '王师傅', createdAt: '2024-01-15 09:00', completedAt: '2024-01-15 11:30' }
]

export const users: User[] = [
  { id: 'U001', username: 'admin', name: '超级管理员', email: 'admin@demo.com', role: '超级管理员', status: 'active', createdAt: '2024-01-01' },
  { id: 'U002', username: 'operator1', name: '运营管理员1', email: 'op1@demo.com', role: '运营管理员', status: 'active', createdAt: '2024-01-05' },
  { id: 'U003', username: 'dispatcher1', name: '调度员1', email: 'dp1@demo.com', role: '调度员', status: 'active', createdAt: '2024-01-10' },
  { id: 'U004', username: 'monitor1', name: '监控员1', email: 'mn1@demo.com', role: '监控员', status: 'active', createdAt: '2024-01-12' },
  { id: 'U005', username: 'repair1', name: '维修员1', email: 'rp1@demo.com', role: '维修员', status: 'disabled', createdAt: '2024-01-15' }
]

export const dashboardStats = {
  totalVehicles: 12,
  todayOrders: 156,
  completionRate: 94.2,
  avgTime: 28,
  powerConsumption: 342.5
}

export const hourlyOrders = [
  { hour: '00:00', count: 5 },
  { hour: '02:00', count: 3 },
  { hour: '04:00', count: 2 },
  { hour: '06:00', count: 6 },
  { hour: '08:00', count: 17 },
  { hour: '10:00', count: 24 },
  { hour: '12:00', count: 30 },
  { hour: '14:00', count: 21 },
  { hour: '16:00', count: 18 },
  { hour: '18:00', count: 14 },
  { hour: '20:00', count: 10 },
  { hour: '22:00', count: 6 }
]

export const regionDistribution = [
  { region: '香江路', count: 35 },
  { region: '万达广场', count: 28 },
  { region: '唐岛湾', count: 22 },
  { region: '薛家岛', count: 18 },
  { region: '长江路', count: 15 },
  { region: '灵山卫', count: 12 },
  { region: '黄岛城区', count: 10 },
  { region: '前湾港', count: 8 }
]

export const vehicleStatusDistribution = [
  { status: '待命', count: 5, color: '#4ade80' },
  { status: '配送', count: 3, color: '#4a9eff' },
  { status: '充电', count: 3, color: '#fbbf24' },
  { status: '故障', count: 1, color: '#f87171' }
]

export const roles = [
  { id: 'superadmin', name: '超级管理员', permissions: ['all'] },
  { id: 'operator', name: '运营管理员', permissions: ['dashboard', 'fleet', 'dispatch', 'analytics'] },
  { id: 'dispatcher', name: '调度员', permissions: ['dashboard', 'fleet', 'dispatch'] },
  { id: 'monitor', name: '监控员', permissions: ['dashboard', 'fleet', 'faults'] },
  { id: 'repair', name: '维修员', permissions: ['faults'] }
]

// ========== 模拟引擎：任务模板池 ==========
export const taskTemplates = [
  { name: '配送任务-香江路生鲜', destination: '香江路商圈', cargoType: '生鲜', priority: 'urgent' as const },
  { name: '配送任务-万达文件', destination: '万达广场', cargoType: '文件', priority: 'high' as const },
  { name: '配送任务-唐岛湾包裹', destination: '唐岛湾车辆调度中心', cargoType: '包裹', priority: 'medium' as const },
  { name: '配送任务-薛家岛医疗', destination: '薛家岛充电中心', cargoType: '医疗用品', priority: 'high' as const },
  { name: '配送任务-长江路日用品', destination: '长江路商圈', cargoType: '生活用品', priority: 'medium' as const },
  { name: '配送任务-灵山卫电子', destination: '灵山卫充电站', cargoType: '电子产品', priority: 'high' as const },
  { name: '配送任务-黄岛区工业', destination: '黄岛区政府', cargoType: '工业零件', priority: 'medium' as const },
  { name: '配送任务-前湾港图书', destination: '前湾港物流园', cargoType: '图书资料', priority: 'low' as const },
  { name: '配送任务-理工大学餐饮', destination: '青岛理工大学', cargoType: '餐饮外卖', priority: 'high' as const },
  { name: '配送任务-西海岸医院', destination: '西海岸新区人民医院', cargoType: '医疗用品', priority: 'urgent' as const },
  { name: '配送任务-利群商厦', destination: '利群商厦', cargoType: '包裹', priority: 'medium' as const },
  { name: '配送任务-管委文件', destination: '黄岛区政府', cargoType: '文件', priority: 'high' as const },
]

// ========== 模拟引擎：订单模板池 ==========
export const orderTemplates = [
  { customerName: '张三', recipientAddress: '香江路商圈', cargoType: '生鲜', cargoWeight: 3.5, priority: 'urgent' as const, cost: 15.0 },
  { customerName: '李四', recipientAddress: '万达广场', cargoType: '文件', cargoWeight: 0.5, priority: 'high' as const, cost: 8.0 },
  { customerName: '王五', recipientAddress: '唐岛湾车辆调度中心', cargoType: '包裹', cargoWeight: 2.0, priority: 'medium' as const, cost: 10.0 },
  { customerName: '赵六', recipientAddress: '薛家岛充电中心', cargoType: '医疗用品', cargoWeight: 1.0, priority: 'high' as const, cost: 12.0 },
  { customerName: '孙七', recipientAddress: '长江路商圈', cargoType: '生活用品', cargoWeight: 5.0, priority: 'medium' as const, cost: 18.0 },
  { customerName: '周八', recipientAddress: '灵山卫充电站', cargoType: '电子产品', cargoWeight: 0.8, priority: 'high' as const, cost: 9.0 },
  { customerName: '吴九', recipientAddress: '黄岛区政府', cargoType: '工业零件', cargoWeight: 15.0, priority: 'medium' as const, cost: 25.0 },
  { customerName: '郑十', recipientAddress: '前湾港物流园', cargoType: '图书资料', cargoWeight: 3.0, priority: 'low' as const, cost: 7.0 },
  { customerName: '陈明', recipientAddress: '青岛理工大学', cargoType: '餐饮外卖', cargoWeight: 1.5, priority: 'high' as const, cost: 11.0 },
  { customerName: '林华', recipientAddress: '西海岸新区人民医院', cargoType: '医疗用品', cargoWeight: 0.3, priority: 'urgent' as const, cost: 20.0 },
  { customerName: '黄强', recipientAddress: '利群商厦', cargoType: '包裹', cargoWeight: 4.0, priority: 'medium' as const, cost: 14.0 },
  { customerName: '刘洋', recipientAddress: '黄岛区政府', cargoType: '文件', cargoWeight: 0.2, priority: 'high' as const, cost: 6.0 },
  { customerName: '杨帆', recipientAddress: '唐岛湾公园充电站', cargoType: '生鲜', cargoWeight: 6.0, priority: 'urgent' as const, cost: 22.0 },
  { customerName: '何伟', recipientAddress: '长江路商圈', cargoType: '包裹', cargoWeight: 2.5, priority: 'medium' as const, cost: 10.0 },
  { customerName: '罗磊', recipientAddress: '青岛滨海学院', cargoType: '生活用品', cargoWeight: 8.0, priority: 'low' as const, cost: 16.0 },
  { customerName: '梁静', recipientAddress: '西海岸新区人民医院', cargoType: '医疗用品', cargoWeight: 0.5, priority: 'high' as const, cost: 13.0 },
  { customerName: '宋杰', recipientAddress: '万达广场', cargoType: '餐饮外卖', cargoWeight: 1.2, priority: 'high' as const, cost: 9.0 },
  { customerName: '谢芳', recipientAddress: '薛家岛充电中心', cargoType: '包裹', cargoWeight: 3.0, priority: 'medium' as const, cost: 11.0 },
  { customerName: '韩梅', recipientAddress: '香江路商圈', cargoType: '生鲜', cargoWeight: 4.5, priority: 'urgent' as const, cost: 17.0 },
  { customerName: '唐鑫', recipientAddress: '前湾港物流园', cargoType: '工业零件', cargoWeight: 20.0, priority: 'medium' as const, cost: 30.0 },
]

// ========== 模拟引擎：充电站位置 ==========
export const chargingStations = [
  { name: '唐岛湾公园充电站', lat: 35.946, lng: 120.197 },
  { name: '薛家岛充电中心', lat: 35.962, lng: 120.240 },
  { name: '利群商厦', lat: 35.965, lng: 120.176 },
  { name: '灵山卫充电站', lat: 35.992, lng: 120.152 },
]

// ========== 模拟引擎：配送点位置 ==========
export const deliveryLocations = [
  { name: '香江路商圈', lat: 35.973, lng: 120.161 },
  { name: '万达广场', lat: 35.952, lng: 120.181 },
  { name: '唐岛湾车辆调度中心', lat: 35.948, lng: 120.192 },
  { name: '长江路商圈', lat: 35.964, lng: 120.185 },
  { name: '青岛理工大学', lat: 36.002, lng: 120.134 },
  { name: '前湾港物流园', lat: 35.980, lng: 120.210 },
  { name: '黄岛区政府', lat: 35.963, lng: 120.186 },
  { name: '青岛滨海学院', lat: 35.955, lng: 120.120 },
]
