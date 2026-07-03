import { ref } from 'vue'

export interface SimAlert {
  id: string
  level: 'critical' | 'warning' | 'info'
  message: string
  vehicleId?: string
  vehicleName?: string
  time: string
  status: 'unconfirmed' | 'confirmed' | 'ignored'
}

export const hourlyOrders = ref([
  { hour: '00:00', count: 12 },
  { hour: '02:00', count: 8 },
  { hour: '04:00', count: 5 },
  { hour: '06:00', count: 15 },
  { hour: '08:00', count: 45 },
  { hour: '10:00', count: 62 },
  { hour: '12:00', count: 78 },
  { hour: '14:00', count: 56 },
  { hour: '16:00', count: 48 },
  { hour: '18:00', count: 38 },
  { hour: '20:00', count: 25 },
  { hour: '22:00', count: 18 },
])

export const regionDistribution = ref([
  { region: '香江路', count: 35 },
  { region: '万达广场', count: 28 },
  { region: '唐岛湾', count: 22 },
  { region: '薛家岛', count: 18 },
  { region: '长江路', count: 15 },
  { region: '灵山卫', count: 12 },
  { region: '黄岛城区', count: 10 },
  { region: '前湾港', count: 8 },
])

export const alerts = ref<SimAlert[]>([])

// ========== 虚拟时钟状态 ==========
export const simClock = ref({
  cycleStart: 0,
  virtualHour: 8,
  cycleCount: 0,
  isResetting: false,
})

// ========== 初始数据快照（用于重置） ==========
const INITIAL_HOURLY_ORDERS = [
  { hour: '00:00', count: 12 }, { hour: '02:00', count: 8 },
  { hour: '04:00', count: 5 }, { hour: '06:00', count: 15 },
  { hour: '08:00', count: 45 }, { hour: '10:00', count: 62 },
  { hour: '12:00', count: 78 }, { hour: '14:00', count: 56 },
  { hour: '16:00', count: 48 }, { hour: '18:00', count: 38 },
  { hour: '20:00', count: 25 }, { hour: '22:00', count: 18 },
]
const INITIAL_REGION = [
  { region: '香江路', count: 35 }, { region: '万达广场', count: 28 },
  { region: '唐岛湾', count: 22 }, { region: '薛家岛', count: 18 },
  { region: '长江路', count: 15 }, { region: '灵山卫', count: 12 },
  { region: '黄岛城区', count: 10 }, { region: '前湾港', count: 8 },
]

// ========== 重置所有模拟数据 ==========
export function resetSimulationData() {
  hourlyOrders.value = INITIAL_HOURLY_ORDERS.map(h => ({ ...h }))
  regionDistribution.value = INITIAL_REGION.map(r => ({ ...r }))
  alerts.value = []
}
