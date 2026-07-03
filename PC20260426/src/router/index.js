import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import DashboardLayout from '../components/layout/DashboardLayout.vue'

// 角色权限映射
const rolePermissions = {
  admin: ['dashboard', 'fleet', 'orders', 'dispatch', 'analytics', 'ai', 'faults', 'settings'],
  operator: ['dashboard', 'fleet', 'orders', 'dispatch', 'analytics', 'ai', 'faults'],
  driver: ['dashboard', 'fleet', 'ai'],
  viewer: ['dashboard', 'analytics']
}

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { public: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: Register,
    meta: { public: true }
  },
  {
    path: '/admin',
    component: DashboardLayout,
    meta: { requiresAuth: true },
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        meta: { section: 'dashboard' },
        component: () => import('../views/DashboardEnhanced.vue')
      },
      {
        path: 'fleet',
        redirect: '/admin/fleet/vehicles'
      },
      {
        path: 'fleet/vehicles',
        name: 'VehicleList',
        meta: { section: 'fleet' },
        component: () => import('../views/fleet/VehicleList.vue')
      },
      {
        path: 'fleet/map',
        name: 'VehicleMap',
        meta: { section: 'fleet' },
        component: () => import('../views/fleet/VehicleMap.vue')
      },
      {
        path: 'fleet/scene',
        name: 'SceneList',
        meta: { section: 'fleet' },
        component: () => import('../views/scene/SceneList.vue')
      },
      {
        path: 'orders',
        redirect: '/admin/orders/list'
      },
      {
        path: 'orders/list',
        name: 'OrderList',
        meta: { section: 'orders' },
        component: () => import('../views/order/OrderList.vue')
      },
      {
        path: 'dispatch',
        redirect: '/admin/dispatch/tasks'
      },
      {
        path: 'dispatch/tasks',
        name: 'TaskList',
        meta: { section: 'dispatch' },
        component: () => import('../views/dispatch/TaskList.vue')
      },
      {
        path: 'analytics',
        redirect: '/admin/analytics/overview'
      },
      {
        path: 'analytics/overview',
        name: 'AnalyticsOverview',
        meta: { section: 'analytics' },
        component: () => import('../views/analytics/Overview.vue')
      },
      {
        path: 'ai',
        redirect: '/admin/ai/conversation'
      },
      {
        path: 'ai/conversation',
        name: 'AIConversation',
        meta: { section: 'ai' },
        component: () => import('../views/ai/Conversation.vue')
      },
      {
        path: 'faults',
        redirect: '/admin/faults/alerts'
      },
      {
        path: 'faults/alerts',
        name: 'FaultAlerts',
        meta: { section: 'faults' },
        component: () => import('../views/faults/Alerts.vue')
      },
      {
        path: 'faults/orders',
        name: 'FaultOrders',
        meta: { section: 'faults' },
        component: () => import('../views/faults/Orders.vue')
      },
      {
        path: 'settings',
        redirect: '/admin/settings/users'
      },
      {
        path: 'settings/users',
        name: 'SettingsUsers',
        meta: { section: 'settings' },
        component: () => import('../views/settings/Users.vue')
      },
      {
        path: 'settings/roles',
        name: 'SettingsRoles',
        meta: { section: 'settings' },
        component: () => import('../views/settings/Roles.vue')
      },
      {
        path: 'settings/config',
        name: 'SettingsConfig',
        meta: { section: 'settings' },
        component: () => import('../views/settings/Config.vue')
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    redirect: '/login'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, from) => {
  const authStore = useAuthStore()

  // 检测无效 token 并清除
  if (authStore.isLoggedIn) {
    const token = authStore.token
    if (!token || token.split('.').length !== 3) {
      authStore.logout()
    } else {
      // Check JWT expiry
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          authStore.logout()
        }
      } catch {
        authStore.logout()
      }
    }
  }

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    return '/login'
  } else if (to.meta.public && authStore.isLoggedIn) {
    return '/admin'
  }

  // 角色级路由守卫
  if (to.meta.section && authStore.user) {
    const role = authStore.user.role || 'viewer'
    const allowed = rolePermissions[role] || rolePermissions.viewer
    if (!allowed.includes(to.meta.section)) {
      return '/admin/dashboard'
    }
  }
})

export default router
