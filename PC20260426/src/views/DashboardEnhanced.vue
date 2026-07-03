<template>
  <div class="dashboard" v-loading="loading">
    <PageHeader :title="t('nav.dashboard')" subtitle="QingClaw AI 驱动的无人车队智能管理">
      <template #actions>
        <div class="flex items-center gap-3">
          <el-select v-model="timeRange" size="default" style="width: 120px">
            <el-option :label="t('common.today')" value="today" />
            <el-option :label="t('common.thisWeek')" value="week" />
            <el-option :label="t('common.thisMonth')" value="month" />
          </el-select>
          <el-button size="default" @click="refreshData" :loading="loading">
            <el-icon class="mr-1"><Refresh /></el-icon>{{ t('common.refresh') }}
          </el-button>
        </div>
      </template>
    </PageHeader>

    <!-- ═══ AI 日报英雄区 ═══ -->
    <div class="briefing-hero">
      <div class="hero-top">
        <div class="hero-greeting">
          <div class="greeting-row">
            <span class="greeting-text greeting-art">{{ greeting }}</span>
            <span class="greeting-emoji">{{ greetingEmoji }}</span>
          </div>
          <p class="hero-summary hero-summary-art">{{ aiBriefing }}</p>
        </div>
        <div class="hero-right">
          <div class="hero-weather" v-if="weather">
            <div class="weather-icon">{{ weatherEmoji }}</div>
            <div class="weather-info">
              <div class="weather-temp">{{ weather.temp }}°C</div>
              <div class="weather-desc">{{ weather.text }} · {{ weather.city }}</div>
            </div>
          </div>
          <!-- KPI 卡片行 -->
          <div class="kpi-row">
            <div class="kpi-card" v-for="kpi in kpiCards" :key="kpi.label">
              <div class="kpi-left">
                <div class="kpi-icon" :style="{ background: kpi.bg }">
                  <el-icon :size="18"><component :is="kpi.icon" /></el-icon>
                </div>
                <div class="kpi-data">
                  <div class="kpi-value">{{ kpi.value }}</div>
                  <div class="kpi-label">{{ kpi.label }}</div>
                </div>
              </div>
              <svg class="kpi-spark" viewBox="0 0 80 28">
                <polyline :points="kpi.spark" fill="none" :stroke="kpi.color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <div class="kpi-trend" :class="kpi.trend >= 0 ? 'up' : 'down'">
                <span>{{ kpi.trend >= 0 ? '↑' : '↓' }}</span> {{ Math.abs(kpi.trend) }}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ 双栏：车辆状态 + 任务进度 ═══ -->
    <div class="briefing-two-col">
      <!-- 车辆状态分布 -->
      <div class="briefing-card">
        <div class="card-head">
          <span class="card-head-icon">🚗</span>
          <span class="card-head-title">{{ t('dash.vehicleStatusDist') }}</span>
          <span class="card-head-sub">{{ vehicleStore.vehicleList.length }} 辆在线</span>
        </div>
        <div class="donut-row">
          <div class="donut-wrap">
            <svg viewBox="0 0 120 120" class="donut-svg">
              <circle v-for="(seg, i) in donutSegments" :key="i"
                cx="60" cy="60" r="48" fill="none"
                :stroke="seg.color" stroke-width="14"
                :stroke-dasharray="seg.dash" :stroke-dashoffset="seg.offset"
                stroke-linecap="round" class="donut-seg" />
            </svg>
            <div class="donut-center">
              <div class="donut-center-val">{{ vehicleStore.vehicleList.length }}</div>
              <div class="donut-center-label">{{ t('dash.totalVehiclesLabel') }}</div>
            </div>
          </div>
          <div class="donut-right">
            <div class="donut-legend">
              <div class="legend-row" v-for="item in statusLegend" :key="item.label">
                <span class="legend-dot" :style="{ background: item.color }"></span>
                <span class="legend-label">{{ item.label }}</span>
                <span class="legend-count">{{ item.count }}</span>
                <span class="legend-pct">{{ item.pct }}%</span>
                <div class="legend-bar-track">
                  <div class="legend-bar-fill" :style="{ width: item.pct + '%', background: item.color }"></div>
                </div>
              </div>
            </div>
            <!-- 关键指标内嵌到右侧 -->
            <div class="stat-mini-row">
              <div class="stat-mini">
                <div class="stat-mini-val c-cyan">{{ summaryAvgBattery }}%</div>
                <div class="stat-mini-label">{{ t('dash.avgBattery') }}</div>
              </div>
              <div class="stat-mini">
                <div class="stat-mini-val c-purple">{{ avgMileage }}km</div>
                <div class="stat-mini-label">{{ t('dash.avgMileage') }}</div>
              </div>
              <div class="stat-mini">
                <div class="stat-mini-val c-green">{{ onlineRate }}%</div>
                <div class="stat-mini-label">{{ t('dash.onlineRate') }}</div>
              </div>
            </div>
          </div>
        </div>
        <!-- 电量分布条 -->
        <div class="dist-section">
          <div class="dist-label">{{ t('dash.batteryDist') }}</div>
          <div class="dist-bar">
            <div class="dist-seg" v-for="seg in batteryDistBar" :key="seg.label"
              :style="{ width: seg.pct + '%', background: seg.color }"
              :title="seg.label + ': ' + seg.count + '辆'"></div>
          </div>
          <div class="dist-legend">
            <span class="dl"><span class="dl-dot bg-green"></span>&gt;80%</span>
            <span class="dl"><span class="dl-dot bg-cyan"></span>50-80%</span>
            <span class="dl"><span class="dl-dot bg-orange"></span>20-50%</span>
            <span class="dl"><span class="dl-dot bg-red"></span>&lt;20%</span>
          </div>
        </div>
      </div>

      <!-- 今日任务进度 -->
      <div class="briefing-card">
        <div class="card-head">
          <span class="card-head-icon">📦</span>
          <span class="card-head-title">{{ t('dash.taskProgress') }}</span>
          <span class="card-head-sub">{{ taskCompletionPct }}% 完成</span>
        </div>
        <div class="task-progress">
          <div class="progress-ring-wrap">
            <svg viewBox="0 0 100 100" class="progress-ring-svg">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="8" />
              <circle cx="50" cy="50" r="42" fill="none" :stroke="taskCompletionPct >= 80 ? '#00ff88' : taskCompletionPct >= 50 ? '#00d4ff' : '#ff9500'"
                stroke-width="8" stroke-linecap="round"
                :stroke-dasharray="263.9" :stroke-dashoffset="263.9 - (263.9 * taskCompletionPct / 100)"
                transform="rotate(-90 50 50)" style="transition: stroke-dashoffset 1s ease-out" />
            </svg>
            <div class="progress-ring-center">
              <div class="progress-ring-val">{{ taskCompletionPct }}%</div>
            </div>
          </div>
          <div class="task-flow">
            <div v-for="task in recentTasks" :key="task.id" class="task-item">
              <div class="task-dot" :class="'td-' + task.status"></div>
              <div class="task-info">
                <div class="task-name">{{ task.name }}</div>
                <div class="task-dest">{{ task.destination }}</div>
              </div>
              <StatusBadge :status="task.status" type="task" />
            </div>
          </div>
        </div>
        <!-- 任务状态分布条 -->
        <div class="dist-section">
          <div class="dist-label">{{ t('dash.taskStatusDist') }}</div>
          <div class="dist-bar">
            <div class="dist-seg" v-for="seg in taskDistBar" :key="seg.label"
              :style="{ width: seg.pct + '%', background: seg.color }"
              :title="seg.label + ': ' + seg.count + '个'"></div>
          </div>
          <div class="dist-legend">
            <span class="dl"><span class="dl-dot bg-orange"></span>{{ t('status.pending') }}</span>
            <span class="dl"><span class="dl-dot bg-cyan"></span>{{ t('status.confirmed') }}</span>
            <span class="dl"><span class="dl-dot bg-green"></span>{{ t('status.executing') }}</span>
            <span class="dl"><span class="dl-dot bg-gray"></span>{{ t('status.completed') }}</span>
            <span class="dl"><span class="dl-dot bg-red"></span>{{ t('status.cancelled') }}</span>
          </div>
        </div>
        <!-- 关键指标 -->
        <div class="stat-mini-row">
          <div class="stat-mini">
            <div class="stat-mini-val c-green">{{ taskStore.statusCounts.completed || 0 }}</div>
            <div class="stat-mini-label">{{ t('dash.completed') }}</div>
          </div>
          <div class="stat-mini">
            <div class="stat-mini-val c-cyan">{{ taskStore.statusCounts.executing || 0 }}</div>
            <div class="stat-mini-label">{{ t('dash.executing') }}</div>
          </div>
          <div class="stat-mini">
            <div class="stat-mini-val c-orange">{{ taskStore.statusCounts.pending || 0 }}</div>
            <div class="stat-mini-label">{{ t('dash.pending') }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ 三栏：QingClaw AI 洞察 + AI 智能调度 + 优先行动 ═══ -->
    <div class="briefing-three-col">
      <!-- QingClaw AI 洞察 -->
      <div class="briefing-card ai-card-glow">
        <div class="card-head">
          <span class="ai-pulse-dot"></span>
          <span class="card-head-title">{{ t('dash.aiInsight') }}</span>
          <span class="ai-badge">AI</span>
        </div>
        <div class="insight-list">
          <div v-for="insight in aiInsights" :key="insight.id" class="insight-item" :class="'ity-' + insight.type">
            <div class="insight-icon" :class="'ii-' + insight.type">
              <el-icon :size="16"><component :is="insight.icon" /></el-icon>
            </div>
            <div class="insight-body">
              <div class="insight-title">{{ insight.title }}</div>
              <div class="insight-desc">{{ insight.description }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- AI 智能调度 -->
      <div class="briefing-card ai-card-glow">
        <div class="card-head">
          <span class="ai-pulse-dot"></span>
          <span class="card-head-title">{{ t('dash.aiDispatch') }}</span>
          <span class="ai-badge">AI</span>
          <el-icon class="card-refresh-icon" :class="{ 'is-loading': dispatchLoading }" @click="refreshDispatch"><Refresh /></el-icon>
        </div>
        <div class="dispatch-body">
          <div v-if="dispatchLoading && !dispatchPlan" class="ai-summary-loading">
            <el-icon class="loading-spin"><Loading /></el-icon>
            <span>{{ t('dash.aiAnalyzing') }}</span>
          </div>
          <div v-else-if="dispatchPlan && dispatchPlan.assignments && dispatchPlan.assignments.length" class="dispatch-list">
            <div v-for="(a, i) in dispatchPlan.assignments" :key="i" class="dispatch-item">
              <div class="dispatch-pair">
                <span class="dispatch-vehicle"><el-icon><Van /></el-icon> {{ a.vehicleName }}</span>
                <el-icon class="dispatch-arrow"><ArrowRight /></el-icon>
                <span class="dispatch-task"><el-icon><CircleCheck /></el-icon> {{ a.taskName }}</span>
              </div>
              <div class="dispatch-reason">{{ a.reason }}</div>
            </div>
            <div v-if="dispatchPlan.unassigned && dispatchPlan.unassigned.length" class="dispatch-warn">
              <el-icon><Warning /></el-icon>
              {{ dispatchPlan.unassigned.length }} 个任务暂无可用车辆
            </div>
            <div class="dispatch-summary" v-if="dispatchPlan.summary">{{ dispatchPlan.summary }}</div>
          </div>
          <div v-else class="dispatch-empty">
            <el-icon class="dispatch-empty-icon"><CircleCheck /></el-icon>
            <span>{{ t('dash.noAssignNeeded') }}</span>
          </div>
        </div>
      </div>

      <!-- 优先行动 -->
      <div class="briefing-card">
        <div class="card-head">
          <span class="card-head-icon">⚡</span>
          <span class="card-head-title">{{ t('dash.priorityActions') }}</span>
          <span class="action-badge" v-if="priorityActions.length">{{ priorityActions.length }}</span>
        </div>
        <div class="action-list">
          <div v-for="(action, i) in priorityActions" :key="i" class="action-item" :class="'ap-' + action.priority">
            <div class="action-icon">{{ action.icon }}</div>
            <div class="action-body">
              <div class="action-title">{{ action.title }}</div>
              <div class="action-desc">{{ action.desc }}</div>
            </div>
            <div class="action-priority-tag" :class="'apt-' + action.priority">{{ action.priority === 'high' ? t('dash.priorityHigh') : action.priority === 'medium' ? t('dash.priorityMedium') : t('dash.priorityLow') }}</div>
          </div>
          <div v-if="priorityActions.length === 0" class="empty-state">
            <span class="empty-icon">✅</span>
            <span>{{ t('dash.allNormal') }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ AI 输入框 ═══ -->
    <div class="ai-input-row">
      <div class="ai-input-card">
        <el-icon class="ai-input-icon"><Cpu /></el-icon>
        <el-input v-model="aiQuery" :placeholder="t('dash.aiInputPlaceholder')" size="large" class="ai-input-box">
          <template #append>
            <el-button @click="askAI" type="primary">{{ t('dash.aiAnalyze') }}</el-button>
          </template>
        </el-input>
      </div>
    </div>

    <!-- ═══ 图表区 ═══ -->
    <div class="charts-row">
      <div class="card chart-card">
        <div class="card-header"><h3 class="card-title-text">{{ t('dash.hourlyOrders') }}</h3></div>
        <div ref="ordersChartRef" class="chart-area"></div>
      </div>
      <div class="card chart-card">
        <div class="card-header"><h3 class="card-title-text">{{ t('dash.regionDist') }}</h3></div>
        <div ref="regionChartRef" class="chart-area"></div>
      </div>
    </div>

    <!-- ═══ 下方信息区 ═══ -->
    <div class="bottom-row">
      <div class="card bottom-card">
        <div class="card-header"><h3 class="card-title-text">{{ t('dash.vehicleStatusBattery') }}</h3></div>
        <div ref="statusChartRef" class="chart-area-pie"></div>
        <div class="battery-bars">
          <div v-for="v in vehicleBatteryList" :key="v.id" class="battery-bar-row">
            <div class="battery-vehicle">
              <span class="battery-dot" :class="'bstatus-' + v.status"></span>
              <span class="battery-name">{{ v.name }}</span>
            </div>
            <div class="battery-bar-track">
              <div class="battery-bar-fill" :style="{ width: v.battery + '%', background: batteryColor(v.battery) }"></div>
            </div>
            <div class="battery-pct" :style="{ color: batteryColor(v.battery) }">{{ v.battery }}%</div>
          </div>
        </div>
      </div>

      <div class="card bottom-card">
        <div class="card-header">
          <h3 class="card-title-text">{{ t('dash.taskActivity') }}</h3>
          <router-link to="/admin/dispatch/tasks" class="view-all-link">{{ t('dash.viewAll') }} <el-icon><ArrowRight /></el-icon></router-link>
        </div>
        <div class="task-flow-bottom">
          <div v-for="task in recentTasks" :key="task.id" class="task-flow-item">
            <div class="task-flow-icon" :class="'tfc-' + task.status">
              <el-icon :size="14"><component :is="getTaskIcon(task.status)" /></el-icon>
            </div>
            <div class="task-flow-body">
              <div class="task-flow-name">{{ task.name }}</div>
              <div class="task-flow-meta">{{ task.destination }}</div>
            </div>
            <StatusBadge :status="task.status" type="task" />
          </div>
        </div>
      </div>

      <div class="card bottom-card">
        <div class="card-header"><h3 class="card-title-text">{{ t('dash.vehicleRanking') }}</h3></div>
        <div class="rank-list">
          <div v-for="(vehicle, index) in topVehicles" :key="vehicle.id" class="rank-row">
            <div class="rank-num" :class="getRankClass(index)">{{ index + 1 }}</div>
            <div class="rank-name">{{ vehicle.name }}</div>
            <div class="rank-bar-track">
              <div class="rank-bar-fill" :style="{ width: Math.min(100, vehicle.mileage / (topVehicles[0]?.mileage || 1) * 100) + '%' }"></div>
            </div>
            <div class="rank-meta">{{ vehicle.mileage }}km</div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="card-header" style="margin-top:4px"><h3 class="card-title-text">{{ t('dash.realtimeAlerts') }}</h3></div>
        <div class="alert-flow">
          <div v-for="alert in alerts" :key="alert.id" class="alert-row" :class="'ar-' + alert.level">
            <div class="alert-dot" :class="'ad-' + alert.level"></div>
            <div class="alert-msg">{{ alert.message }}</div>
            <div class="alert-time">{{ alert.time }}</div>
          </div>
          <div v-if="alerts.length === 0" class="empty-state-sm">{{ t('dash.noAlerts') }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import echarts from '../utils/echarts'
import {
  Van, CircleCheck, Lightning, Clock, Check, Loading, CircleClose,
  Refresh, Warning, ArrowRight, Timer, Cpu
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageHeader from '../components/layout/PageHeader.vue'
import StatusBadge from '../components/features/StatusBadge.vue'
import { hourlyOrders, regionDistribution, alerts as simAlerts } from '../simulation/mockData'
import { tasks, alerts as mockAlerts } from '../data/mock'
import { getDashboardAnalytics, sendAIMessage, getAlerts, getTasks } from '../api'
import { generateDailySummary, generateDispatchPlan } from '../api/glm'
import { useVehicleStore } from '../stores/vehicle'
import { useTaskStore } from '../stores/task'
import { useOrderStore } from '../stores/order'
import { registerOrbitChartThemeLight } from '../utils/orbitChartTheme'
import { useAIResult } from '../composables/useAIResult'
import { t, locale } from '../i18n'

// ===== AI 智能调度 =====
const aiDispatch = useAIResult('dispatch')
const aiSummary = useAIResult('summary')
const dispatchPlan = ref<any>(null)
try { const c = aiDispatch.getCachedResult(); if (c) dispatchPlan.value = JSON.parse(c) } catch {}
const dispatchLoading = ref(false)

async function refreshDispatch() {
  dispatchLoading.value = true
  try {
    const result = await generateDispatchPlan(taskStore.taskList, vehicleStore.vehicleList)
    if (result) {
      dispatchPlan.value = result
      aiDispatch.setCachedResult(JSON.stringify(result))
    } else {
      dispatchPlan.value = { assignments: [], unassigned: [], summary: '当前无需调度任务' }
    }
  } catch {
    dispatchPlan.value = { assignments: [], unassigned: [], summary: 'AI 调度暂不可用' }
  } finally {
    dispatchLoading.value = false
  }
}

registerOrbitChartThemeLight()

function isLightTheme() { return document.documentElement.classList.contains('orbit-theme-light') }

function chartColors() {
  if (isLightTheme()) {
    return {
      tooltipBg: 'rgba(255,255,255,0.96)', tooltipBorder: '#e2e8f0', tooltipText: '#0f172a',
      axisLine: '#e2e8f0', axisLabel: '#64748b',
      splitLine: '#f1f5f9', borderBase: '#ffffff', legendText: '#64748b',
      lineColor: '#2563eb', barColor1: '#7c3aed', barColor2: '#6366f1',
      pieStandby: '#16a34a', pieDelivery: '#2563eb', pieCharging: '#d97706', pieFault: '#dc2626'
    }
  }
  return {
    tooltipBg: 'rgba(6,6,15,0.95)', tooltipBorder: 'rgba(0,212,255,0.15)', tooltipText: '#ffffff',
    axisLine: 'rgba(0,212,255,0.15)', axisLabel: 'rgba(255,255,255,0.5)',
    splitLine: 'rgba(255,255,255,0.05)', borderBase: '#06060f', legendText: 'rgba(255,255,255,0.5)',
    lineColor: '#00d4ff', barColor1: '#b94fff', barColor2: '#6366f1',
    pieStandby: '#00ff88', pieDelivery: '#00d4ff', pieCharging: '#ff9500', pieFault: '#ff3b5c'
  }
}

const loading = ref(false)
const timeRange = ref('today')
const aiQuery = ref('')
const realtimeStats = ref(null)
const realtimeAlerts = ref([])
const realtimeTasks = ref([])
const dailySummary = ref(aiSummary.getCachedResult() || '')
try { const old = localStorage.getItem('ai_daily_summary_text'); if (old && !aiSummary.getCachedResult()) { dailySummary.value = old; aiSummary.setCachedResult(old); localStorage.removeItem('ai_daily_summary_text'); localStorage.removeItem('ai_daily_summary_date') } } catch {}
const summaryLoading = ref(false)

// ===== 天气 =====
const weather = ref<{ temp: number; text: string; city: string; code: string } | null>(null)

const WEATHER_EMOJI_MAP: Record<string, string> = {
  '100': '☀️', '101': '⛅', '102': '🌤', '103': '⛅', '104': '☁️',
  '150': '🌙', '151': '☁️', '153': '☁️',
  '300': '🌦', '301': '🌧', '302': '⛈', '303': '⛈',
  '304': '⛈', '305': '🌧', '306': '🌧', '307': '🌧',
  '308': '🌧', '309': '🌦', '310': '🌧', '311': '🌧',
  '312': '🌧', '313': '🌧', '314': '🌧', '315': '🌧',
  '316': '🌧', '317': '🌧', '318': '🌧',
  '399': '🌧', '400': '❄️', '401': '❄️', '402': '❄️', '403': '❄️',
  '404': '🌨', '405': '🌨', '406': '🌨', '407': '🌨',
  '408': '❄️', '409': '❄️', '410': '❄️',
  '499': '❄️', '500': '🌫', '501': '🌫', '502': '🌫',
  '503': '🌪', '504': '🌪', '507': '🌪', '508': '🌪',
  '509': '🌫', '510': '🌫', '511': '🌫', '512': '🌫',
  '513': '🌫', '514': '🌫', '515': '🌫',
  '900': '🌡', '901': '❄️'
}

const weatherEmoji = computed(() => WEATHER_EMOJI_MAP[weather.value?.code || ''] || '🌤')

async function fetchWeather() {
  try {
    const weatherKey = import.meta.env.VITE_QWEATHER_KEY || ''
    const res = await fetch(`https://devapi.qweather.com/v7/weather/now?location=120.33,36.09&key=${weatherKey}`)
    const data = await res.json()
    if (data.code === '200' && data.now) {
      weather.value = { temp: Number(data.now.temp), text: data.now.text, city: '青岛黄岛', code: data.now.icon }
    }
  } catch {
    weather.value = { temp: 24, text: '晴', city: '青岛黄岛', code: '100' }
  }
}

// ===== 问候 =====
const greeting = computed(() => {
  locale.value
  const h = new Date().getHours()
  const name = '管理员'
  if (h < 6) return `夜深了，${name}`
  if (h < 9) return `早上好，${name}`
  if (h < 12) return `上午好，${name}`
  if (h < 14) return `中午好，${name}`
  if (h < 18) return `下午好，${name}`
  if (h < 22) return `晚上好，${name}`
  return `夜深了，${name}`
})

const greetingEmoji = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '🌙'
  if (h < 9) return '☀️'
  if (h < 12) return '🌤'
  if (h < 14) return '🍜'
  if (h < 18) return '🌅'
  if (h < 22) return '🌆'
  return '🌙'
})

// ===== AI 日报摘要 =====
const aiBriefing = ref('正在分析今日运营数据...')
const briefingLoading = ref(false)

function generateFallbackBriefing() {
  const v = vehicleStore.vehicleList
  const vc = vehicleStore.statusCounts
  const faults = vc.fault
  const lowBat = v.filter(x => x.battery <= 20).length
  const h = new Date().getHours()

  const warmMorning = [
    '新的一天开始了，车队已经准备好出发啦 🚀',
    '阳光正好，配送员们已经整装待发，一起加油吧！',
    '今天也是充满活力的一天，QingClaw 为你守护每一程。',
  ]
  const warmAfternoon = [
    '午后时光，车辆们正在忙碌地穿梭在城市的大街小巷，辛苦了 ☀️',
    '下午好，今天的配送任务进展顺利，一切尽在掌握中。',
    '阳光洒在路上，每一程都是对品质的承诺，继续加油！',
  ]
  const warmEvening = [
    '夕阳西下，忙碌了一天的车辆们正在陆续归来，晚安前看一眼今日战果 🌅',
    '夜幕降临，今天大家辛苦了，QingClaw 会一直守护着车队的安全。',
    '灯火阑珊，感恩每一位在路上的伙伴，今天也辛苦了。',
  ]
  const warmNight = [
    '夜深了，车辆们都已经休息了，明天又是元气满满的一天 🌙',
    '星光点点，辛苦了一整天，记得早点休息哦。',
    '万籁俱寂，QingClaw 会帮你守好夜班，安心休息吧。',
  ]

  const pool = h < 6 ? warmNight : h < 12 ? warmMorning : h < 18 ? warmAfternoon : warmEvening
  let text = pool[Math.floor(Math.random() * pool.length)]

  if (faults > 0) text += ` 目前有 ${faults} 辆车需要关注，`
  if (lowBat > 0) text += `有 ${lowBat} 辆车电量偏低需要充电，`
  if (faults > 0 || lowBat > 0) text += '别担心，AI 已经为你列好了行动清单。'

  return text
}

async function refreshBriefing() {
  briefingLoading.value = true
  try {
    const vc = vehicleStore.statusCounts
    const tc = taskStore.statusCounts
    const total = vehicleStore.vehicleList.length
    const result = await generateDailySummary({
      totalVehicles: total,
      onlineVehicles: total - vc.fault,
      completedToday: tc.completed || 0,
      successRate: total > 0 ? ((tc.completed || 0) / Math.max(1, (tc.completed || 0) + (tc.cancelled || 0)) * 100).toFixed(1) : '0',
      avgDeliveryTime: 12,
      pendingAlerts: summaryPendingAlerts.value,
      standby: vc.standby, delivery: vc.delivery, charging: vc.charging, fault: vc.fault
    })
    aiBriefing.value = result
    aiSummary.setCachedResult(result)
  } catch {
    aiBriefing.value = generateFallbackBriefing()
  } finally {
    briefingLoading.value = false
  }
}

// ===== 图形化摘要指标 =====
const summaryAvgBattery = computed(() => {
  const v = vehicleStore.vehicleList
  return v.length > 0 ? Math.round(v.reduce((s, x) => s + (x.battery || 0), 0) / v.length) : 0
})
const summaryPendingAlerts = computed(() => {
  const src = simAlerts.value.length > 0 ? simAlerts.value : realtimeAlerts.value.length > 0 ? realtimeAlerts.value : mockAlerts
  return src.filter((a: any) => a.status === 'unconfirmed' || a.status === 'pending').length
})
const summaryCompletionRate = computed(() => {
  const tc = taskStore.statusCounts
  const total = Object.values(tc).reduce((a, b) => a + b, 0) as number
  return total > 0 ? Math.round(((tc.completed || 0) / total) * 100) : 0
})

// ===== KPI 卡片（带 sparkline） =====
function makeSparkline(base: number, variance: number): string {
  const points: string[] = []
  for (let i = 0; i < 8; i++) {
    const y = 28 - ((base + (Math.random() - 0.5) * variance) / 100 * 24) - 2
    points.push(`${i * 11 + 2},${Math.max(2, Math.min(26, y))}`)
  }
  return points.join(' ')
}

const kpiCards = computed(() => {
  locale.value
  const v = vehicleStore.vehicleList
  const tc = taskStore.statusCounts
  const vc = vehicleStore.statusCounts
  const totalTasks = Object.values(tc).reduce((a, b) => a + b, 0) as number
  const completed = tc.completed || 0
  const completionRate = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0
  return [
    { label: t('dash.totalVehicles'), value: v.length, icon: Van, bg: 'rgba(0,212,255,0.15)', color: '#00d4ff', spark: makeSparkline(70, 20), trend: 0 },
    { label: t('dash.statusDelivery'), value: vc.delivery, icon: Lightning, bg: 'rgba(0,255,136,0.15)', color: '#00ff88', spark: makeSparkline(40, 30), trend: 5 },
    { label: t('analytics.completedOrders'), value: completionRate + '%', icon: CircleCheck, bg: 'rgba(185,79,255,0.15)', color: '#b94fff', spark: makeSparkline(completionRate, 15), trend: completionRate >= 60 ? 3 : -2 },
    { label: t('dash.avgBattery'), value: summaryAvgBattery.value + '%', icon: Timer, bg: 'rgba(255,149,0,0.15)', color: '#ff9500', spark: makeSparkline(summaryAvgBattery.value, 10), trend: summaryAvgBattery.value >= 60 ? 2 : -3 },
  ]
})

// ===== 车辆状态环形图 =====
const CIRCUMFERENCE = 2 * Math.PI * 48

const donutSegments = computed(() => {
  const vc = vehicleStore.statusCounts
  const total = vehicleStore.vehicleList.length || 1
  const colors = { standby: '#00ff88', delivery: '#00d4ff', charging: '#ff9500', fault: '#ff3b5c' }
  const items = [
    { key: 'standby', count: vc.standby, color: colors.standby },
    { key: 'delivery', count: vc.delivery, color: colors.delivery },
    { key: 'charging', count: vc.charging, color: colors.charging },
    { key: 'fault', count: vc.fault, color: colors.fault },
  ].filter(x => x.count > 0)

  let cumulative = 0
  return items.map(item => {
    const pct = item.count / total
    const len = pct * CIRCUMFERENCE
    const gap = 4
    const offset = -cumulative * CIRCUMFERENCE + CIRCUMFERENCE * 0.25
    cumulative += pct
    return { color: item.color, dash: `${Math.max(0, len - gap)} ${CIRCUMFERENCE}`, offset }
  })
})

const statusLegend = computed(() => {
  locale.value
  const vc = vehicleStore.statusCounts
  const total = vehicleStore.vehicleList.length || 1
  return [
    { label: t('dash.statusStandby'), count: vc.standby, color: '#00ff88', pct: Math.round(vc.standby / total * 100) },
    { label: t('dash.statusDelivery'), count: vc.delivery, color: '#00d4ff', pct: Math.round(vc.delivery / total * 100) },
    { label: t('dash.statusCharging'), count: vc.charging, color: '#ff9500', pct: Math.round(vc.charging / total * 100) },
    { label: t('dash.statusFault'), count: vc.fault, color: '#ff3b5c', pct: Math.round(vc.fault / total * 100) },
  ]
})

// ===== 任务进度 =====
const taskCompletionPct = computed(() => {
  const tc = taskStore.statusCounts
  const total = Object.values(tc).reduce((a, b) => a + b, 0) as number
  return total > 0 ? Math.round(((tc.completed || 0) / total) * 100) : 0
})

// ===== 电量分布条 =====
const batteryDistBar = computed(() => {
  const v = vehicleStore.vehicleList
  const total = v.length || 1
  const high = v.filter(x => x.battery > 80).length
  const mid = v.filter(x => x.battery > 50 && x.battery <= 80).length
  const low = v.filter(x => x.battery > 20 && x.battery <= 50).length
  const danger = v.filter(x => x.battery <= 20).length
  return [
    { label: '>80%', count: high, pct: Math.round(high / total * 100), color: '#00ff88' },
    { label: '50-80%', count: mid, pct: Math.round(mid / total * 100), color: '#00d4ff' },
    { label: '20-50%', count: low, pct: Math.round(low / total * 100), color: '#ff9500' },
    { label: '<20%', count: danger, pct: Math.round(danger / total * 100), color: '#ff3b5c' },
  ]
})

// ===== 任务状态分布条 =====
const taskDistBar = computed(() => {
  locale.value
  const tc = taskStore.statusCounts
  const total = Object.values(tc).reduce((a, b) => a + b, 0) as number || 1
  const items = [
    { label: t('dash.pending'), count: tc.pending || 0, color: '#ff9500' },
    { label: t('status.confirmed'), count: tc.confirmed || 0, color: '#00d4ff' },
    { label: t('dash.executing'), count: tc.executing || 0, color: '#00ff88' },
    { label: t('dash.completed'), count: tc.completed || 0, color: '#64748b' },
    { label: t('status.cancelled'), count: tc.cancelled || 0, color: '#ff3b5c' },
  ]
  // Largest remainder method to ensure sum is exactly 100%
  const raw = items.map(x => x.count / total * 100)
  const floored = raw.map(x => Math.floor(x))
  let remainder = 100 - floored.reduce((a, b) => a + b, 0)
  const decimals = raw.map((x, i) => ({ i, d: x - floored[i] })).sort((a, b) => b.d - a.d)
  const pcts = [...floored]
  for (const { i } of decimals) {
    if (remainder <= 0) break
    pcts[i]++
    remainder--
  }
  return items.map((x, i) => ({ ...x, pct: pcts[i] }))
})

const avgMileage = computed(() => {
  const v = vehicleStore.vehicleList
  return v.length > 0 ? Math.round(v.reduce((s, x) => s + (x.mileage || 0), 0) / v.length) : 0
})

const onlineRate = computed(() => {
  const v = vehicleStore.vehicleList
  const total = v.length || 1
  return Math.round(((total - vehicleStore.statusCounts.fault) / total) * 100)
})

// ===== AI 洞察 =====
const aiInsights = computed(() => {
  locale.value
  const vehicles = vehicleStore.vehicleList
  const items: Array<{ id: number; type: string; icon: any; title: string; description: string }> = []
  let id = 1
  const delivery = vehicleStore.statusCounts.delivery
  const total = vehicles.length
  if (total > 0) {
    const rate = Math.round((delivery / total) * 100)
    items.push({ id: id++, type: 'success', icon: CircleCheck, title: '车队利用率', description: `${delivery}/${total} 辆配送，利用率 ${rate}%` })
  }
  const lowBat = vehicles.filter(v => v.battery > 0 && v.battery <= 20)
  if (lowBat.length > 0) items.push({ id: id++, type: 'warning', icon: Warning, title: '电量预警', description: `${lowBat.map(v => v.name).join('、')} 电量低于 20%` })
  const faults = vehicles.filter(v => v.status === 'fault')
  if (faults.length > 0) items.push({ id: id++, type: 'critical', icon: Warning, title: '故障告警', description: `${faults.map(v => v.name).join('、')} 需维修` })
  if (vehicleStore.statusCounts.charging > 0) items.push({ id: id++, type: 'info', icon: Timer, title: '充电中', description: `${vehicleStore.statusCounts.charging} 辆正在充电` })
  if (items.length === 0) items.push({ id: 1, type: 'info', icon: Timer, title: '加载中', description: 'QingClaw AI 正在分析...' })
  return items.slice(0, 4)
})

// ===== 优先行动 =====
const priorityActions = computed(() => {
  locale.value
  const actions: Array<{ icon: string; title: string; desc: string; priority: string }> = []
  vehicleStore.vehicleList.filter(v => v.battery <= 15 && v.status !== 'charging').forEach(v => {
    actions.push({ icon: '⚡', title: `${v.name} 需要充电`, desc: `当前电量 ${v.battery}%`, priority: 'high' })
  })
  vehicleStore.vehicleList.filter(v => v.status === 'fault').forEach(v => {
    actions.push({ icon: '🔧', title: `${v.name} 故障`, desc: '需要维修检查', priority: 'high' })
  })
  const now = Date.now()
  vehicleStore.vehicleList.filter(v => v.lastUpdate && v.status === 'delivery').forEach(v => {
    const min = (now - new Date(v.lastUpdate).getTime()) / 60000
    if (min > 30) actions.push({ icon: '📍', title: `${v.name} 位置异常`, desc: `${Math.floor(min)} 分钟未更新`, priority: 'medium' })
  })
  vehicleStore.vehicleList.filter(v => v.battery > 15 && v.battery <= 30 && v.status !== 'charging').forEach(v => {
    actions.push({ icon: '🔋', title: `${v.name} 电量偏低`, desc: `${v.battery}% 建议充电`, priority: 'low' })
  })
  return actions.slice(0, 5)
})

// ===== 其他数据 =====
const vehicleStore = useVehicleStore()
const taskStore = useTaskStore()
const orderStore = useOrderStore()

const recentTasks = computed(() => {
  const src = realtimeTasks.value.length > 0 ? realtimeTasks.value : taskStore.taskList.length > 0 ? taskStore.taskList : tasks
  return src.slice(0, 5)
})

const alerts = computed(() => {
  const src = simAlerts.value.length > 0 ? simAlerts.value : realtimeAlerts.value.length > 0 ? realtimeAlerts.value : mockAlerts
  return src.slice(0, 5)
})

const vehicleBatteryList = computed(() => {
  return [...vehicleStore.vehicleList].sort((a, b) => (a.battery || 0) - (b.battery || 0)).slice(0, 6)
    .map(v => ({ id: v.id, name: v.name, battery: v.battery || 0, status: v.status }))
})

const topVehicles = computed(() => {
  return [...vehicleStore.vehicleList].sort((a, b) => (b.mileage || 0) - (a.mileage || 0)).slice(0, 5)
    .map(v => ({ id: v.id, name: v.name, mileage: v.mileage || 0, battery: v.battery || 0 }))
})

const vehicleStatusChartData = computed(() => {
  locale.value
  const c = vehicleStore.statusCounts
  const cc = chartColors()
  return [
    { status: t('dash.statusStandby'), count: c.standby, color: cc.pieStandby },
    { status: t('dash.statusDelivery'), count: c.delivery, color: cc.pieDelivery },
    { status: t('dash.statusCharging'), count: c.charging, color: cc.pieCharging },
    { status: t('dash.statusFault'), count: c.fault, color: cc.pieFault }
  ].filter(d => d.count > 0)
})

const statusChartRef = ref<HTMLElement>()
const ordersChartRef = ref<HTMLElement>()
const regionChartRef = ref<HTMLElement>()
let charts: echarts.ECharts[] = []

function initCharts() {
  const c = chartColors()
  if (ordersChartRef.value) {
    const chart = echarts.init(ordersChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis', backgroundColor: c.tooltipBg, borderColor: c.tooltipBorder, textStyle: { color: c.tooltipText } },
      grid: { left: '3%', right: '4%', bottom: '3%', top: '8%', containLabel: true },
      xAxis: { type: 'category', data: hourlyOrders.value.map(d => d.hour), axisLine: { lineStyle: { color: c.axisLine } }, axisLabel: { color: c.axisLabel } },
      yAxis: { type: 'value', axisLine: { show: false }, splitLine: { lineStyle: { color: c.splitLine } }, axisLabel: { color: c.axisLabel } },
      series: [{ data: hourlyOrders.value.map(d => d.count), type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, lineStyle: { color: c.lineColor, width: 3 }, itemStyle: { color: c.lineColor, borderWidth: 2, borderColor: c.borderBase }, areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: isLightTheme() ? 'rgba(37,99,235,0.15)' : 'rgba(0,212,255,0.35)' }, { offset: 1, color: 'transparent' }]) } }]
    })
    charts.push(chart)
  }
  if (statusChartRef.value) {
    const chart = echarts.init(statusChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'item', backgroundColor: c.tooltipBg, borderColor: c.tooltipBorder, textStyle: { color: c.tooltipText } },
      legend: { bottom: 0, textStyle: { color: c.legendText, fontSize: 11 }, itemGap: 16 },
      series: [{ type: 'pie', radius: ['40%', '70%'], center: ['50%', '42%'], itemStyle: { borderRadius: 8, borderColor: c.borderBase, borderWidth: 3 }, label: { show: false }, emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold', color: c.tooltipText } }, data: vehicleStatusChartData.value.map(d => ({ name: d.status, value: d.count, itemStyle: { color: d.color } })) }]
    })
    charts.push(chart)
  }
  if (regionChartRef.value) {
    const chart = echarts.init(regionChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis', backgroundColor: c.tooltipBg, borderColor: c.tooltipBorder, textStyle: { color: c.tooltipText }, axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '3%', top: '8%', containLabel: true },
      xAxis: { type: 'category', data: regionDistribution.value.map(d => d.region), axisLine: { lineStyle: { color: c.axisLine } }, axisLabel: { color: c.axisLabel } },
      yAxis: { type: 'value', axisLine: { show: false }, splitLine: { lineStyle: { color: c.splitLine } }, axisLabel: { color: c.axisLabel } },
      series: [{ data: regionDistribution.value.map(d => ({ value: d.count, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: c.barColor1 }, { offset: 1, color: c.barColor2 }]) } })), type: 'bar', barWidth: '50%', itemStyle: { borderRadius: [6, 6, 0, 0] } }]
    })
    charts.push(chart)
  }
}

function handleResize() { charts.forEach(ch => ch?.resize()) }

function updateCharts() {
  const cc = chartColors()
  if (charts[0]) charts[0].setOption({ xAxis: { data: hourlyOrders.value.map(d => d.hour) }, series: [{ data: hourlyOrders.value.map(d => d.count) }] })
  if (charts[1]) charts[1].setOption({ series: [{ data: vehicleStatusChartData.value.map(d => ({ name: d.status, value: d.count, itemStyle: { color: d.color } })) }] })
  if (charts[2]) charts[2].setOption({ xAxis: { data: regionDistribution.value.map(d => d.region) }, series: [{ data: regionDistribution.value.map(d => ({ value: d.count, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: cc.barColor1 }, { offset: 1, color: cc.barColor2 }]) } })) }] })
}

function getTaskIcon(status: string) { return ({ pending: Clock, confirmed: Check, executing: Loading, completed: CircleCheck, cancelled: CircleClose })[status] || Clock }
function batteryColor(b: number) { return b <= 20 ? '#ff3b5c' : b <= 50 ? '#ff9500' : b <= 80 ? '#00d4ff' : '#00ff88' }
function getRankClass(i: number) { return ['rank-gold', 'rank-silver', 'rank-bronze'][i] || 'rank-default' }

async function fetchDashboardData() {
  try { const res = await getDashboardAnalytics(); const d = res.data?.data || res.data; if (d) realtimeStats.value = d } catch {}
}
async function fetchAlertsAndTasks() {
  try {
    const [ar, tr] = await Promise.allSettled([getAlerts({ page: 1, size: 5 }), getTasks({ page: 1, size: 5 })])
    if (ar.status === 'fulfilled') { const d = ar.value?.data?.data; if (d?.records) realtimeAlerts.value = d.records; else if (Array.isArray(d)) realtimeAlerts.value = d }
    if (tr.status === 'fulfilled') { const d = tr.value?.data?.data; if (d?.records) realtimeTasks.value = d.records; else if (Array.isArray(d)) realtimeTasks.value = d }
  } catch {}
}
async function refreshData() {
  loading.value = true
  try { await Promise.allSettled([fetchDashboardData(), fetchAlertsAndTasks(), vehicleStore.fetchVehicles(), taskStore.fetchTasks()]); updateCharts(); refreshBriefing(); ElMessage.success(t('common.success')) }
  catch { ElMessage.warning(t('common.error')) } finally { loading.value = false }
}
async function askAI() {
  const q = aiQuery.value.trim(); if (!q) return
  try { aiQuery.value = ''; const res = await sendAIMessage(q, null); const r = res.data?.data?.reply || res.data?.reply; if (r) ElMessage({ message: r, type: 'info', duration: 8000 }) }
  catch { ElMessage.error('QingClaw AI 分析失败') }
}

onMounted(async () => {
  initCharts(); window.addEventListener('resize', handleResize); window.addEventListener('orbit-theme-changed', handleThemeChange)
  await Promise.allSettled([fetchDashboardData(), fetchAlertsAndTasks(), vehicleStore.fetchVehicles(), taskStore.fetchTasks(), fetchWeather()])
  updateCharts()
  refreshBriefing()
  refreshDispatch()
})
watch(() => vehicleStore.vehicleList.length, () => { updateCharts() })
watch(hourlyOrders, () => { updateCharts() }, { deep: true })
watch(regionDistribution, () => { updateCharts() }, { deep: true })
watch(timeRange, () => { fetchDashboardData() })
onUnmounted(() => { window.removeEventListener('resize', handleResize); window.removeEventListener('orbit-theme-changed', handleThemeChange); charts.forEach(c => c?.dispose()) })
function handleThemeChange() { charts.forEach(c => c?.dispose()); charts = []; initCharts(); updateCharts() }
</script>

<style scoped>
.dashboard { min-height: 100vh; animation: anim-fade-in 0.4s var(--ease-out); }

/* ═══ AI 日报英雄区 ═══ */
.briefing-hero {
  background: linear-gradient(135deg, rgba(0,212,255,0.07), rgba(185,79,255,0.04), rgba(0,255,136,0.03));
  border: 1px solid rgba(0,212,255,0.2);
  border-radius: 16px;
  padding: 24px 28px;
  margin-bottom: 14px;
  position: relative;
  overflow: hidden;
}
.briefing-hero::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -20%;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, rgba(0,212,255,0.08) 0%, transparent 70%);
  pointer-events: none;
}
.hero-top { display: flex; justify-content: space-between; align-items: stretch; gap: 24px; }
.hero-greeting { flex: 1; min-width: 0; }
.hero-right { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; flex-shrink: 0; padding: 16px; }
.greeting-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.greeting-text { font-size: 40px; font-weight: 700; color: var(--text-primary); font-family: var(--font-display); }
.greeting-art {
  font-family: var(--font-artistic);
  font-size: 44px;
  background: linear-gradient(135deg, #00d4ff, #b94fff, #00ff88);
  background-size: 200% 200%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: gradientShift 4s ease-in-out infinite;
}
.hero-summary-art {
  font-family: var(--font-artistic);
  font-size: 28px;
  line-height: 1.8;
  background: linear-gradient(90deg, var(--text-secondary), #00d4ff, var(--text-secondary));
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: shimmer 6s ease-in-out infinite;
}
@keyframes gradientShift {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}
@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}
.greeting-emoji { font-size: 28px; }
.hero-summary { font-size: 22px; color: var(--text-secondary); line-height: 1.6; max-width: 600px; }
.hero-weather {
  display: flex; align-items: center; gap: 12px;
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 12px; padding: 12px 16px;
  min-width: 160px;
}
.weather-icon { font-size: 32px; }
.weather-temp { font-size: 22px; font-weight: 700; color: var(--text-primary); font-family: var(--font-display); }
.weather-desc { font-size: 12px; color: var(--text-tertiary); }

/* KPI 卡片行 */
.kpi-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; width: 520px; }
.kpi-card {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: 14px;
  padding: 20px 22px; display: flex; align-items: center; justify-content: space-between;
  transition: all 0.3s var(--ease-out); position: relative; overflow: hidden;
  min-height: 80px;
}
.kpi-card:hover { border-color: var(--border-hover); transform: translateY(-2px); box-shadow: 0 4px 16px rgba(0,0,0,0.12); }
.kpi-left { display: flex; align-items: center; gap: 12px; z-index: 1; }
.kpi-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.kpi-value { font-size: 24px; font-weight: 700; color: var(--text-primary); font-family: var(--font-display); line-height: 1.2; }
.kpi-label { font-size: 13px; color: var(--text-tertiary); margin-top: 2px; }
.kpi-spark { width: 70px; height: 28px; opacity: 0.5; z-index: 1; }
.kpi-trend { font-size: 12px; font-weight: 600; z-index: 1; }
.kpi-trend.up { color: var(--status-green); }
.kpi-trend.down { color: var(--status-red); }

/* ═══ 双栏布局 ═══ */
.briefing-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
.briefing-three-col { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; margin-bottom: 14px; }
.briefing-card {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: 14px;
  padding: 20px; display: flex; flex-direction: column;
  transition: all 0.3s var(--ease-out);
}
.briefing-card:hover { border-color: var(--border-hover); }
.ai-card-glow { background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.03)); border-color: rgba(0,212,255,0.2); }
.card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
.card-head-icon { font-size: 18px; }
.card-head-title { font-size: 15px; font-weight: 600; color: var(--text-primary); }
.card-head-sub { font-size: 12px; color: var(--text-tertiary); margin-left: auto; }
.ai-badge { font-size: 10px; padding: 2px 8px; border-radius: 10px; background: rgba(185,79,255,0.15); color: var(--neon-purple); font-weight: 600; }
.action-badge { font-size: 11px; padding: 1px 8px; border-radius: 10px; background: rgba(255,59,92,0.15); color: var(--status-red); font-weight: 600; margin-left: auto; }

/* 环形图 */
.donut-row { display: flex; align-items: center; gap: 24px; flex: 1; }
.donut-wrap { position: relative; width: 140px; height: 140px; flex-shrink: 0; }
.donut-svg { width: 100%; height: 100%; }
.donut-seg { transition: stroke-dasharray 1s ease-out, stroke-dashoffset 1s ease-out; }
.donut-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.donut-center-val { font-size: 28px; font-weight: 700; color: var(--text-primary); font-family: var(--font-display); }
.donut-center-label { font-size: 11px; color: var(--text-tertiary); }
.donut-right { flex: 1; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.donut-legend { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.legend-row { display: flex; align-items: center; gap: 8px; font-size: 13px; flex-wrap: wrap; }
.legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.legend-label { color: var(--text-secondary); min-width: 48px; }
.legend-count { color: var(--text-primary); font-weight: 600; font-size: 15px; min-width: 24px; text-align: right; }
.legend-pct { color: var(--text-tertiary); font-size: 12px; min-width: 36px; text-align: right; }
.legend-bar-track { width: 100%; height: 4px; background: var(--bg-raised); border-radius: 2px; overflow: hidden; margin-top: 2px; flex-basis: 100%; }
.legend-bar-fill { height: 100%; border-radius: 2px; transition: width 0.6s ease-out; opacity: 0.6; }

/* 分布条 */
.dist-section { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border); }
.dist-label { font-size: 11px; color: var(--text-tertiary); margin-bottom: 6px; }
.dist-bar { display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: var(--bg-raised); gap: 2px; }
.dist-seg { border-radius: 4px; transition: width 0.6s ease-out; min-width: 2px; }
.dist-legend { display: flex; gap: 12px; margin-top: 6px; flex-wrap: wrap; }
.dl { display: flex; align-items: center; gap: 4px; font-size: 10px; color: var(--text-tertiary); }
.dl-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

/* 关键指标小卡片 */
.stat-mini-row { display: flex; gap: 8px; }
.stat-mini { flex: 1; text-align: center; padding: 6px 4px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.stat-mini-val { font-size: 16px; font-weight: 700; font-family: var(--font-display); }
.stat-mini-label { font-size: 10px; color: var(--text-tertiary); margin-top: 2px; }

/* 任务进度 */
.task-progress { display: flex; align-items: center; gap: 20px; flex: 1; }
.progress-ring-wrap { position: relative; width: 100px; height: 100px; flex-shrink: 0; }
.progress-ring-svg { width: 100%; height: 100%; }
.progress-ring-center { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
.progress-ring-val { font-size: 20px; font-weight: 700; color: var(--text-primary); font-family: var(--font-display); }
.task-flow { display: flex; flex-direction: column; gap: 6px; flex: 1; overflow-y: auto; max-height: 140px; }
.task-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px; transition: background 0.2s; }
.task-item:hover { background: var(--bg-raised); }
.task-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.td-pending { background: var(--status-orange); }
.td-confirmed { background: var(--neon-blue); }
.td-executing { background: var(--status-green); box-shadow: 0 0 6px rgba(0,255,136,0.5); }
.td-completed { background: #64748b; }
.td-cancelled { background: #ff3b5c; }
.task-info { flex: 1; min-width: 0; }
.task-name { font-size: 12px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.task-dest { font-size: 11px; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* AI 洞察 */
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--neon-blue); box-shadow: 0 0 8px var(--neon-blue); animation: pulse 2s ease-in-out infinite; flex-shrink: 0; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
.insight-list { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.insight-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 10px; transition: all 0.2s; }
.insight-item:hover { border-color: var(--border-hover); }
.insight-icon { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.ii-success { background: rgba(0,255,136,0.15); color: #00ff88; }
.ii-warning { background: rgba(255,149,0,0.15); color: #ff9500; }
.ii-critical { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.ii-info { background: rgba(0,212,255,0.15); color: #00d4ff; }
.insight-body { flex: 1; min-width: 0; }
.insight-title { font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.insight-desc { font-size: 12px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 车辆健康 */
.health-list { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.health-row { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
.health-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.health-name { font-size: 12px; color: var(--text-secondary); min-width: 70px; }
.health-bar-track { flex: 1; height: 6px; background: var(--bg-raised); border-radius: 3px; overflow: hidden; }
.health-bar-fill { height: 100%; border-radius: 3px; transition: width 0.6s ease-out; }
.health-pct { font-size: 12px; font-weight: 600; min-width: 36px; text-align: right; }

/* AI 智能调度 */
.dispatch-body { display: flex; flex-direction: column; gap: 10px; flex: 1; }
.dispatch-list { display: flex; flex-direction: column; gap: 8px; }
.dispatch-item { padding: 10px 12px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 10px; transition: border-color 0.2s; }
.dispatch-item:hover { border-color: var(--border-hover); }
.dispatch-pair { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.dispatch-vehicle { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neon-blue); }
.dispatch-arrow { font-size: 14px; color: var(--text-tertiary); }
.dispatch-task { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--status-green); }
.dispatch-reason { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }
.dispatch-warn { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--status-orange); padding: 6px 10px; background: rgba(255,149,0,0.08); border-radius: 8px; }
.dispatch-summary { font-size: 12px; color: var(--text-tertiary); padding-top: 4px; border-top: 1px solid var(--border); }
.dispatch-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 20px 0; color: var(--text-tertiary); font-size: 13px; }
.dispatch-empty-icon { font-size: 28px; color: var(--status-green); }
.ai-summary-loading { display: flex; align-items: center; gap: 8px; color: var(--text-tertiary); font-size: 13px; padding: 16px 0; }
.card-refresh-icon { margin-left: auto; cursor: pointer; font-size: 16px; color: var(--text-tertiary); transition: color 0.2s, transform 0.5s; }
.card-refresh-icon:hover { color: var(--text-primary); }
.card-refresh-icon.is-loading { animation: spin 1s linear infinite; }
.loading-spin { animation: spin 1s linear infinite; }

/* 优先行动 */
.action-list { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.action-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 10px; transition: all 0.2s; }
.action-item:hover { border-color: var(--border-hover); }
.ap-high { border-left: 3px solid #ff3b5c; }
.ap-medium { border-left: 3px solid #ff9500; }
.ap-low { border-left: 3px solid #00d4ff; }
.action-icon { font-size: 20px; flex-shrink: 0; }
.action-body { flex: 1; min-width: 0; }
.action-title { font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.action-desc { font-size: 12px; color: var(--text-secondary); }
.action-priority-tag { font-size: 10px; padding: 2px 8px; border-radius: 6px; font-weight: 600; flex-shrink: 0; }
.apt-high { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.apt-medium { background: rgba(255,149,0,0.15); color: #ff9500; }
.apt-low { background: rgba(0,212,255,0.15); color: #00d4ff; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 24px; color: var(--text-tertiary); font-size: 13px; }
.empty-icon { font-size: 28px; }
.empty-state-sm { font-size: 12px; color: var(--text-tertiary); text-align: center; padding: 12px; }

/* ═══ AI 输入框 ═══ */
.ai-input-row { margin-bottom: 14px; }
.ai-input-card {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: 12px;
  padding: 12px 16px; display: flex; align-items: center; gap: 12px;
}
.ai-input-icon { color: var(--neon-purple); font-size: 20px; }
.ai-input-box { flex: 1; }
.ai-input-box :deep(.el-input__wrapper) { background: var(--bg-raised); border-radius: 8px; }

/* ═══ 图表区 ═══ */
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
.card {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: 14px;
  padding: 16px; overflow: hidden;
}
.chart-card { display: flex; flex-direction: column; }
.card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.card-title-text { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.chart-area { height: 220px; }

/* ═══ 下方信息区 ═══ */
.bottom-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
.bottom-card { display: flex; flex-direction: column; }
.chart-area-pie { height: 160px; }
.view-all-link { font-size: 12px; color: var(--neon-blue); text-decoration: none; display: flex; align-items: center; gap: 2px; }
.view-all-link:hover { text-decoration: underline; }

.battery-bars { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
.battery-bar-row { display: flex; align-items: center; gap: 8px; }
.battery-vehicle { display: flex; align-items: center; gap: 6px; min-width: 90px; }
.battery-dot { width: 6px; height: 6px; border-radius: 50%; }
.bstatus-standby { background: #00ff88; }
.bstatus-delivery { background: #00d4ff; }
.bstatus-charging { background: #ff9500; }
.bstatus-fault { background: #ff3b5c; }
.battery-name { font-size: 12px; color: var(--text-secondary); }
.battery-bar-track { flex: 1; height: 6px; background: var(--bg-raised); border-radius: 3px; overflow: hidden; }
.battery-bar-fill { height: 100%; border-radius: 3px; transition: width 0.6s var(--ease-spring-gentle); }
.battery-pct { font-size: 12px; font-weight: 600; min-width: 36px; text-align: right; }

.task-flow-bottom { display: flex; flex-direction: column; gap: 4px; }
.task-flow-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px; transition: background 0.2s; }
.task-flow-item:hover { background: var(--bg-raised); }
.task-flow-icon { width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.tfc-pending { background: rgba(255,149,0,0.15); color: var(--status-orange); }
.tfc-confirmed { background: rgba(0,212,255,0.15); color: var(--neon-blue); }
.tfc-executing { background: rgba(0,255,136,0.15); color: var(--status-green); }
.tfc-completed { background: rgba(100,116,139,0.15); color: #64748b; }
.tfc-cancelled { background: rgba(255,59,92,0.15); color: var(--status-red); }
.task-flow-body { flex: 1; min-width: 0; }
.task-flow-name { font-size: 12px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.task-flow-meta { font-size: 11px; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.rank-list { display: flex; flex-direction: column; gap: 6px; }
.rank-row { display: flex; align-items: center; gap: 8px; }
.rank-num { width: 22px; height: 22px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.rank-gold { background: linear-gradient(135deg, #fbbf24, #f59e0b); color: #000; }
.rank-silver { background: linear-gradient(135deg, #94a3b8, #64748b); color: #fff; }
.rank-bronze { background: linear-gradient(135deg, #d97706, #b45309); color: #fff; }
.rank-default { background: var(--bg-raised); color: var(--text-tertiary); }
.rank-name { font-size: 12px; color: var(--text-secondary); min-width: 70px; }
.rank-bar-track { flex: 1; height: 6px; background: var(--bg-raised); border-radius: 3px; overflow: hidden; }
.rank-bar-fill { height: 100%; border-radius: 3px; background: linear-gradient(90deg, #00d4ff, #b94fff); transition: width 0.6s var(--ease-spring-gentle); }
.rank-meta { font-size: 11px; color: var(--text-tertiary); min-width: 50px; text-align: right; }

/* Color utilities (replaces inline style colors for light mode support) */
.c-cyan { color: var(--neon-blue); }
.c-green { color: var(--status-green); }
.c-orange { color: var(--status-orange); }
.c-red { color: var(--status-red); }
.c-purple { color: var(--neon-purple); }
.c-gray { color: #64748b; }
.bg-cyan { background: var(--neon-blue); }
.bg-green { background: var(--status-green); }
.bg-orange { background: var(--status-orange); }
.bg-red { background: var(--status-red); }
.bg-gray { background: #64748b; }

.divider { height: 1px; background: var(--border); margin: 8px 0; }
.alert-flow { display: flex; flex-direction: column; gap: 4px; }
.alert-row { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 8px; font-size: 12px; }
.ar-critical { background: rgba(255,59,92,0.1); color: var(--status-red); }
.ar-warning { background: rgba(255,149,0,0.1); color: var(--status-orange); }
.ar-info { background: rgba(0,212,255,0.1); color: var(--neon-blue); }
.alert-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.ad-critical { background: var(--status-red); box-shadow: 0 0 4px var(--status-red); }
.ad-warning { background: var(--status-orange); }
.ad-info { background: #00d4ff; }
.alert-msg { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.alert-time { font-size: 10px; opacity: 0.7; flex-shrink: 0; }

/* ═══ Responsive ═══ */
@media (max-width: 1200px) {
  .kpi-row { grid-template-columns: repeat(2, 1fr); }
  .briefing-two-col { grid-template-columns: 1fr; }
  .briefing-three-col { grid-template-columns: 1fr; }
  .hero-top { flex-direction: column; gap: 12px; }
}
@media (max-width: 1024px) {
  .charts-row { grid-template-columns: 1fr; }
  .bottom-row { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .kpi-row { grid-template-columns: 1fr; }
  .greeting-text { font-size: 24px; }
}
</style>
