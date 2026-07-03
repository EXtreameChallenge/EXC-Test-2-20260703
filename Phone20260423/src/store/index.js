import { reactive, computed } from 'vue'
import { t } from '../i18n/index.js'

export function roleConfig() {
  return {
    admin: { label: t('role.admin'), level: t('role.adminLevel'), permKeys: ['perm.fleetMgmt','perm.taskDispatch','perm.energyMgmt','perm.opsAnalysis','perm.aiAgent','perm.faultMgmt','perm.vehicleMgmt','perm.systemSettings'] },
    operator: { label: t('role.operator'), level: t('role.operatorLevel'), permKeys: ['perm.fleetMgmt','perm.taskDispatch','perm.energyMgmt','perm.opsAnalysis','perm.aiAgent'] },
    driver: { label: t('role.driver'), level: t('role.driverLevel'), permKeys: ['perm.vehicleOps','perm.viewStatus','perm.aiAgent'] },
    viewer: { label: t('role.viewer'), level: t('role.viewerLevel'), permKeys: ['perm.viewStatus','perm.opsAnalysis'] }
  }
}

export function getRolePermissions(role) {
  const rc = roleConfig()[role] || roleConfig().admin
  return rc.permKeys.map(k => t(k))
}

export const roleOptions = computed(() => [
  { value: 'admin', icon: '👔', name: t('role.admin'), desc: t('login.roleAdminDesc') },
  { value: 'operator', icon: '👷', name: t('role.operator'), desc: t('login.roleOperatorDesc') },
  { value: 'driver', icon: '🚗', name: t('role.driver'), desc: t('login.roleDriverDesc') },
  { value: 'viewer', icon: '👀', name: t('role.viewer'), desc: t('login.roleViewerDesc') }
])

export const STATUS_MAP = { idle: 'standby', busy: 'delivering', charge: 'charging', fault: 'fault' }
export const STATUS_MAP_REV = { standby: 'idle', delivering: 'busy', charging: 'charge', fault: 'fault' }
export function statusText(s) {
  const map = { idle: t('status.idle'), busy: t('status.busy'), charge: t('status.charge'), fault: t('status.fault') }
  return map[s] || t('status.fault')
}
export function toBackendStatus(s) { return STATUS_MAP[s] || s }
export function toFrontendStatus(s) { return STATUS_MAP_REV[s] || s }

export function getSceneRecommendations() {
  return {
    morning: [
      { text: t('scene.morning.1'), cmd: t('scene.morning.cmd1') },
      { text: t('scene.morning.2'), cmd: t('scene.morning.cmd2') },
      { text: t('scene.morning.3'), cmd: t('scene.morning.cmd3') },
      { text: t('scene.morning.4'), cmd: t('scene.morning.cmd4') }
    ],
    noon: [
      { text: t('scene.noon.1'), cmd: t('scene.noon.cmd1') },
      { text: t('scene.noon.2'), cmd: t('scene.noon.cmd2') },
      { text: t('scene.noon.3'), cmd: t('scene.noon.cmd3') },
      { text: t('scene.noon.4'), cmd: t('scene.noon.cmd4') }
    ],
    afternoon: [
      { text: t('scene.afternoon.1'), cmd: t('scene.afternoon.cmd1') },
      { text: t('scene.afternoon.2'), cmd: t('scene.afternoon.cmd2') },
      { text: t('scene.afternoon.3'), cmd: t('scene.afternoon.cmd3') },
      { text: t('scene.afternoon.4'), cmd: t('scene.afternoon.cmd4') }
    ],
    evening: [
      { text: t('scene.evening.1'), cmd: t('scene.evening.cmd1') },
      { text: t('scene.evening.2'), cmd: t('scene.evening.cmd2') },
      { text: t('scene.evening.3'), cmd: t('scene.evening.cmd3') },
      { text: t('scene.evening.4'), cmd: t('scene.evening.cmd4') }
    ]
  }
}

export const store = reactive({
  currentUser: {
    name: '张运营',
    role: 'admin',
    permissions: roleConfig().admin.permKeys.map(k => t(k)),
    level: roleConfig().admin.level,
    phone: '13800000001',
    avatar: null
  },
  vehicles: [],
  logs: [],
  companyInfo: { name: 'QingClaw智行科技有限公司', address: '北京市海淀区中关村科技园', contact: '010-88888888', fleetSize: 12 },
  curTab: 'fleet',
  fleetViewMode: 'data',
  showLogin: true,
})

export const vehicleStats = computed(() => ({
  idle: store.vehicles.filter(v => v.status === 'idle').length,
  busy: store.vehicles.filter(v => v.status === 'busy').length,
  charge: store.vehicles.filter(v => v.status === 'charge').length,
  fault: store.vehicles.filter(v => v.status === 'fault').length
}))

export const currentRoleLabel = computed(() => (roleConfig()[store.currentUser.role] || roleConfig().admin).label)
export const currentPermissions = computed(() => getRolePermissions(store.currentUser.role))
