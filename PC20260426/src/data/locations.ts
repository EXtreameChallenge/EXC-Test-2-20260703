/**
 * 黄岛区统一真实点位数据
 * 所有位置信息的唯一数据源，涵盖充电站、配送点、待命仓库、标志建筑
 */

export interface LocationPoint {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  type: 'charging' | 'delivery' | 'depot' | 'landmark'
}

export const LOCATIONS: LocationPoint[] = [
  // ===== 充电站 (3) =====
  { id: 'L001', name: '唐岛湾公园充电站', address: '青岛市黄岛区唐岛湾公园南门停车场', lat: 35.946, lng: 120.197, type: 'charging' },
  { id: 'L002', name: '薛家岛充电中心', address: '青岛市黄岛区薛家岛街道金沙滩路188号', lat: 35.962, lng: 120.240, type: 'charging' },
  { id: 'L003', name: '灵山卫充电站', address: '青岛市黄岛区灵山卫街道滨海大道678号', lat: 35.992, lng: 120.152, type: 'charging' },

  // ===== 配送点 / 商户 (8) =====
  { id: 'L004', name: '万达广场', address: '青岛市黄岛区长江西路168号万达广场', lat: 35.952, lng: 120.181, type: 'delivery' },
  { id: 'L005', name: '香江路商圈', address: '青岛市黄岛区香江路与太行山路交汇处', lat: 35.973, lng: 120.161, type: 'delivery' },
  { id: 'L006', name: '长江路商圈', address: '青岛市黄岛区长江中路与井冈山路交汇处', lat: 35.964, lng: 120.185, type: 'delivery' },
  { id: 'L007', name: '黄岛区政府', address: '青岛市黄岛区长江中路189号', lat: 35.963, lng: 120.186, type: 'delivery' },
  { id: 'L008', name: '青岛理工大学', address: '青岛市黄岛区嘉陵江路777号', lat: 36.002, lng: 120.134, type: 'delivery' },
  { id: 'L009', name: '西海岸新区人民医院', address: '青岛市黄岛区灵山湾路2877号', lat: 35.949, lng: 120.168, type: 'delivery' },
  { id: 'L010', name: '前湾港物流园', address: '青岛市黄岛区前湾港路1号', lat: 35.980, lng: 120.210, type: 'delivery' },
  { id: 'L011', name: '利群商厦', address: '青岛市黄岛区香江路65号', lat: 35.965, lng: 120.176, type: 'delivery' },

  // ===== 待命仓库 / 调度中心 (3) =====
  { id: 'L012', name: '唐岛湾车辆调度中心', address: '青岛市黄岛区唐岛湾路56号', lat: 35.948, lng: 120.192, type: 'depot' },
  { id: 'L013', name: '薛家岛物流基地', address: '青岛市黄岛区薛家岛街道天目山路39号', lat: 35.960, lng: 120.232, type: 'depot' },
  { id: 'L014', name: '灵山卫运营中心', address: '青岛市黄岛区灵山卫街道大湾港路118号', lat: 35.990, lng: 120.148, type: 'depot' },

  // ===== 标志建筑 (1) =====
  { id: 'L015', name: '青岛滨海学院', address: '青岛市黄岛区嘉陵江西路425号', lat: 35.955, lng: 120.120, type: 'landmark' },
]

/** 按ID查询点位 */
export function getLocationById(id: string): LocationPoint | undefined {
  return LOCATIONS.find(l => l.id === id)
}

/** 按类型筛选点位 */
export function getLocationsByType(type: LocationPoint['type']): LocationPoint[] {
  return LOCATIONS.filter(l => l.type === type)
}

/** 获取全部点位 */
export function getAllLocations(): LocationPoint[] {
  return [...LOCATIONS]
}

/** 获取 el-select 选项格式 */
export function getLocationOptions(types?: LocationPoint['type'][]): { label: string; value: string; location: LocationPoint }[] {
  const list = types ? LOCATIONS.filter(l => types.includes(l.type)) : LOCATIONS
  return list.map(l => ({
    label: `${l.name} — ${l.address}`,
    value: l.id,
    location: l
  }))
}

/** 根据坐标查找最近的点位 */
export function findNearestLocation(lat: number, lng: number): LocationPoint | undefined {
  let nearest: LocationPoint | undefined
  let minDist = Infinity
  for (const loc of LOCATIONS) {
    const dist = Math.sqrt((loc.lat - lat) ** 2 + (loc.lng - lng) ** 2)
    if (dist < minDist) { minDist = dist; nearest = loc }
  }
  return nearest
}
