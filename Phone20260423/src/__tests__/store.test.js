import { describe, it, expect, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import {
  roleConfig,
  roleOptions,
  STATUS_MAP,
  STATUS_MAP_REV,
  toBackendStatus,
  toFrontendStatus,
  sceneRecommendations,
  store,
  vehicleStats,
  currentRoleLabel,
  currentPermissions
} from '../store/index.js'

describe('roleConfig', () => {
  it('defines all four roles', () => {
    expect(roleConfig).toHaveProperty('admin')
    expect(roleConfig).toHaveProperty('operator')
    expect(roleConfig).toHaveProperty('driver')
    expect(roleConfig).toHaveProperty('viewer')
  })

  it('admin has full permissions', () => {
    expect(roleConfig.admin.label).toBe('管理员')
    expect(roleConfig.admin.level).toBe('A级')
    expect(roleConfig.admin.permissions).toContain('车队管理')
    expect(roleConfig.admin.permissions).toContain('系统设置')
    expect(roleConfig.admin.permissions).toContain('AI智能体')
    expect(roleConfig.admin.permissions.length).toBeGreaterThanOrEqual(8)
  })

  it('operator has limited permissions', () => {
    expect(roleConfig.operator.label).toBe('操作员')
    expect(roleConfig.operator.level).toBe('B级')
    expect(roleConfig.operator.permissions).toContain('车队管理')
    expect(roleConfig.operator.permissions).not.toContain('系统设置')
  })

  it('driver has minimal permissions', () => {
    expect(roleConfig.driver.label).toBe('驾驶员')
    expect(roleConfig.driver.level).toBe('C级')
    expect(roleConfig.driver.permissions).toContain('车辆操作')
    expect(roleConfig.driver.permissions).not.toContain('车队管理')
  })

  it('viewer has read-only permissions', () => {
    expect(roleConfig.viewer.label).toBe('观察者')
    expect(roleConfig.viewer.level).toBe('D级')
    expect(roleConfig.viewer.permissions).toContain('查看状态')
    expect(roleConfig.viewer.permissions).toContain('运营分析')
    expect(roleConfig.viewer.permissions).not.toContain('车辆操作')
  })
})

describe('roleOptions', () => {
  it('contains all four roles', () => {
    const values = roleOptions.map(r => r.value)
    expect(values).toContain('admin')
    expect(values).toContain('operator')
    expect(values).toContain('driver')
    expect(values).toContain('viewer')
  })

  it('each option has required fields', () => {
    roleOptions.forEach(opt => {
      expect(opt).toHaveProperty('value')
      expect(opt).toHaveProperty('icon')
      expect(opt).toHaveProperty('name')
      expect(opt).toHaveProperty('desc')
    })
  })
})

describe('STATUS_MAP', () => {
  it('maps frontend statuses to backend statuses', () => {
    expect(STATUS_MAP.idle).toBe('standby')
    expect(STATUS_MAP.busy).toBe('delivering')
    expect(STATUS_MAP.charge).toBe('charging')
    expect(STATUS_MAP.fault).toBe('fault')
  })

  it('STATUS_MAP_REV is the reverse mapping', () => {
    expect(STATUS_MAP_REV.standby).toBe('idle')
    expect(STATUS_MAP_REV.delivering).toBe('busy')
    expect(STATUS_MAP_REV.charging).toBe('charge')
    expect(STATUS_MAP_REV.fault).toBe('fault')
  })
})

describe('toBackendStatus / toFrontendStatus', () => {
  it('toBackendStatus converts frontend to backend', () => {
    expect(toBackendStatus('idle')).toBe('standby')
    expect(toBackendStatus('busy')).toBe('delivering')
    expect(toBackendStatus('charge')).toBe('charging')
    expect(toBackendStatus('fault')).toBe('fault')
  })

  it('toFrontendStatus converts backend to frontend', () => {
    expect(toFrontendStatus('standby')).toBe('idle')
    expect(toFrontendStatus('delivering')).toBe('busy')
    expect(toFrontendStatus('charging')).toBe('charge')
    expect(toFrontendStatus('fault')).toBe('fault')
  })

  it('returns original value when no mapping exists', () => {
    expect(toBackendStatus('unknown')).toBe('unknown')
    expect(toFrontendStatus('unknown')).toBe('unknown')
  })
})

describe('sceneRecommendations', () => {
  it('defines time-based scenes', () => {
    expect(sceneRecommendations).toHaveProperty('morning')
    expect(sceneRecommendations).toHaveProperty('noon')
    expect(sceneRecommendations).toHaveProperty('afternoon')
    expect(sceneRecommendations).toHaveProperty('evening')
  })

  it('each scene has command chips', () => {
    Object.values(sceneRecommendations).forEach(scene => {
      expect(Array.isArray(scene)).toBe(true)
      scene.forEach(chip => {
        expect(chip).toHaveProperty('text')
        expect(chip).toHaveProperty('cmd')
      })
    })
  })
})

describe('store', () => {
  beforeEach(() => {
    store.vehicles.splice(0, store.vehicles.length)
    store.logs.splice(0, store.logs.length)
    store.currentUser.role = 'admin'
    store.currentUser.name = '张运营'
    store.showLogin = false
  })

  it('has default currentUser', () => {
    expect(store.currentUser.name).toBe('张运营')
    expect(store.currentUser.role).toBe('admin')
    expect(store.currentUser.phone).toBe('13800000001')
  })

  it('vehicles is a reactive array', () => {
    expect(Array.isArray(store.vehicles)).toBe(true)
    store.vehicles.push({ id: 'DM-01', status: 'idle', battery: 80 })
    expect(store.vehicles.length).toBe(1)
  })

  it('logs is a reactive array', () => {
    expect(Array.isArray(store.logs)).toBe(true)
    store.logs.push({ time: '10:00', text: 'test', type: 'info' })
    expect(store.logs.length).toBe(1)
  })

  it('companyInfo has defaults', () => {
    expect(store.companyInfo.name).toContain('QingClaw')
    expect(store.companyInfo.fleetSize).toBe(12)
  })
})

describe('vehicleStats', () => {
  beforeEach(() => {
    store.vehicles.splice(0, store.vehicles.length)
  })

  it('returns zero counts when no vehicles', () => {
    expect(vehicleStats.value.idle).toBe(0)
    expect(vehicleStats.value.busy).toBe(0)
    expect(vehicleStats.value.charge).toBe(0)
    expect(vehicleStats.value.fault).toBe(0)
  })

  it('counts vehicles by status', () => {
    store.vehicles.push(
      { id: 'DM-01', status: 'idle', battery: 80 },
      { id: 'DM-02', status: 'idle', battery: 60 },
      { id: 'DM-03', status: 'busy', battery: 50 },
      { id: 'DM-04', status: 'charge', battery: 10 },
      { id: 'DM-05', status: 'fault', battery: 30 },
      { id: 'DM-06', status: 'fault', battery: 40 }
    )
    expect(vehicleStats.value.idle).toBe(2)
    expect(vehicleStats.value.busy).toBe(1)
    expect(vehicleStats.value.charge).toBe(1)
    expect(vehicleStats.value.fault).toBe(2)
  })

  it('reacts to vehicle status changes', async () => {
    store.vehicles.push({ id: 'DM-01', status: 'idle', battery: 80 })
    expect(vehicleStats.value.idle).toBe(1)
    store.vehicles[0].status = 'busy'
    await nextTick()
    expect(vehicleStats.value.idle).toBe(0)
    expect(vehicleStats.value.busy).toBe(1)
  })
})

describe('currentRoleLabel / currentPermissions', () => {
  beforeEach(() => {
    store.currentUser.role = 'admin'
  })

  it('currentRoleLabel returns correct label for admin', () => {
    expect(currentRoleLabel.value).toBe('管理员')
  })

  it('currentRoleLabel returns correct label for operator', () => {
    store.currentUser.role = 'operator'
    expect(currentRoleLabel.value).toBe('操作员')
  })

  it('currentPermissions returns correct permissions for admin', () => {
    expect(currentPermissions.value).toContain('系统设置')
  })

  it('currentPermissions returns correct permissions for driver', () => {
    store.currentUser.role = 'driver'
    expect(currentPermissions.value).toContain('车辆操作')
    expect(currentPermissions.value).not.toContain('车队管理')
  })
})
