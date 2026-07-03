<template>
  <div class="analytics-page">
    <PageHeader :title="t('nav.analytics')" subtitle="数据报表查看与导出">
      <template #actions>
        <div class="flex items-center gap-3">
          <el-button @click="handleQuickReport">
            <el-icon class="mr-1"><Timer /></el-icon>生成定期报告
          </el-button>
          <el-button :loading="aiReportLoading" @click="generateAIReport">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;margin-right:4px"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/></svg>
            AI 生成报告
          </el-button>
          <el-button type="primary" @click="showExportDialog = true">
            <el-icon class="mr-1"><Download /></el-icon>导出报告
          </el-button>
        </div>
      </template>
    </PageHeader>

    <!-- AI 运营洞察 -->
    <div class="ai-insight-card">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 运营洞察</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiInsightTimestamp" class="ai-cache-time">上次更新：{{ aiInsightTimestamp }}</span>
          <el-button text size="small" @click="refreshAIInsight" :loading="aiInsightLoading">
            {{ aiInsightLoading ? 'AI 分析中...' : (aiInsightData ? '刷新AI洞察' : '获取AI洞察') }}
          </el-button>
        </div>
      </div>
      <div v-if="aiInsightData" class="ai-insight-visual">
        <div class="insight-summary-bar">
          <div class="insight-score-ring">
            <svg viewBox="0 0 60 60" class="score-svg">
              <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-raised)" stroke-width="4" />
              <circle cx="30" cy="30" r="26" fill="none" :stroke="getOpScoreColor(aiInsightData.operationScore || 0)" stroke-width="4" stroke-linecap="round"
                :stroke-dasharray="(aiInsightData.operationScore || 0) * 1.64 + ' 164'" transform="rotate(-90 30 30)" />
            </svg>
            <span class="score-num" :style="{ color: getOpScoreColor(aiInsightData.operationScore || 0) }">{{ aiInsightData.operationScore || '-' }}</span>
          </div>
          <div class="insight-summary-text">
            <span class="insight-summary-desc">{{ aiInsightData.summary || '暂无总结' }}</span>
          </div>
        </div>
        <div v-if="aiInsightData.keyFindings && aiInsightData.keyFindings.length" class="insight-section">
          <div class="insight-section-title"><span class="section-icon finding-icon">*</span>关键发现</div>
          <div v-for="(f, i) in aiInsightData.keyFindings" :key="'f'+i" class="insight-card finding-card">
            <div class="insight-card-header">
              <span class="finding-title">{{ f.title }}</span>
              <span class="impact-badge" :class="getImpactClass(f.impact)">{{ f.impact === 'high' ? '高' : f.impact === 'medium' ? '中' : '低' }}</span>
            </div>
            <div class="insight-card-detail">{{ f.detail }}</div>
          </div>
        </div>
        <div v-if="aiInsightData.riskAlerts && aiInsightData.riskAlerts.length" class="insight-section">
          <div class="insight-section-title"><span class="section-icon risk-icon">!</span>风险预警</div>
          <div v-for="(r, i) in aiInsightData.riskAlerts" :key="'r'+i" class="insight-card risk-insight-card">
            <div class="insight-card-header">
              <span class="risk-desc">{{ r.risk }}</span>
              <span class="risk-level-tag" :class="r.level === 'high' ? 'rl-high' : r.level === 'medium' ? 'rl-medium' : 'rl-low'">{{ r.level === 'high' ? '高' : r.level === 'medium' ? '中' : '低' }}</span>
            </div>
            <div class="insight-card-suggestion">{{ r.suggestion }}</div>
          </div>
        </div>
        <div v-if="aiInsightData.optimizationTips && aiInsightData.optimizationTips.length" class="insight-section">
          <div class="insight-section-title"><span class="section-icon opt-icon">*</span>优化建议</div>
          <div v-for="(tip, i) in aiInsightData.optimizationTips" :key="'o'+i" class="insight-tip">
            <span class="tip-num">{{ i + 1 }}</span><span class="tip-text">{{ tip }}</span>
          </div>
        </div>
      </div>
      <div v-else-if="aiInsightLoading" class="ai-loading-wrap"><span class="ai-loading-text">正在分析运营数据...</span></div>
      <div v-else class="ai-empty-hint">
        <span>💡</span><span>点击右侧「获取AI洞察」按钮，让 AI 为您洞察运营全局</span>
      </div>
    </div>

    <!-- Summary Stats -->
    <div class="stats-row">
      <div class="stat-mini">
        <div class="stat-mini-icon icon-blue"><el-icon :size="16"><Van /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">总车辆数</div>
          <div class="stat-mini-value">{{ summary.totalVehicles }}</div>
        </div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-icon icon-purple"><el-icon :size="16"><Document /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">今日订单</div>
          <div class="stat-mini-value">{{ summary.todayOrders }}</div>
        </div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-icon icon-green"><el-icon :size="16"><CircleCheck /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">{{ t('analytics.completedOrders') }}</div>
          <div class="stat-mini-value">{{ summary.completionRate }}%</div>
        </div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-icon icon-orange"><el-icon :size="16"><Notebook /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">活跃工单</div>
          <div class="stat-mini-value">{{ summary.activeWorkOrders }}</div>
        </div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-icon icon-green"><el-icon :size="16"><TrendCharts /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">SLA 达成率</div>
          <div class="stat-mini-value">{{ summary.slaRate }}%</div>
        </div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-icon icon-blue"><el-icon :size="16"><Document /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">单均成本</div>
          <div class="stat-mini-value">¥{{ summary.avgCost }}</div>
        </div>
      </div>
      <div class="stat-mini">
        <div class="stat-mini-icon icon-purple"><el-icon :size="16"><Van /></el-icon></div>
        <div class="stat-mini-info">
          <div class="stat-mini-label">配送中</div>
          <div class="stat-mini-value">{{ summary.deliveringOrders }}</div>
        </div>
      </div>
    </div>

    <!-- Vehicle Fleet Table -->
    <div class="section-card">
      <div class="section-header">
        <h3>车队状态明细</h3>
        <span class="section-count">{{ vehicles.length }} 辆</span>
      </div>
      <el-table :data="vehicles" stripe style="width: 100%" :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent' }">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column prop="name" label="名称" width="120" />
        <el-table-column prop="model" label="型号" width="80" />
        <el-table-column :label="t('task.status')" width="90">
          <template #default="{ row }">
            <el-tag :type="vehicleStatusType(row.status)" size="small">{{ vehicleStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('vehicle.battery')" width="140">
          <template #default="{ row }">
            <div class="battery-cell">
              <div class="battery-bar"><div class="battery-fill" :style="{ width: row.battery + '%', background: batteryColor(row.battery) }"></div></div>
              <span :style="{ color: batteryColor(row.battery) }">{{ row.battery }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="t('vehicle.mileage')" width="100">
          <template #default="{ row }">{{ row.mileage }}km</template>
        </el-table-column>
        <el-table-column prop="location" :label="t('vehicle.location')" min-width="120" show-overflow-tooltip />
        <el-table-column prop="lastUpdate" label="更新时间" width="150" />
      </el-table>
    </div>

    <!-- Task Dispatch Table -->
    <div class="section-card">
      <div class="section-header">
        <h3>任务调度明细</h3>
        <span class="section-count">{{ taskList.length }} 个</span>
      </div>
      <el-table :data="taskList" stripe style="width: 100%" :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent' }">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column prop="name" label="名称" width="130" />
        <el-table-column :label="t('task.status')" width="90">
          <template #default="{ row }">
            <el-tag :type="taskStatusType(row.status)" size="small">{{ taskStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="destination" label="目的地" min-width="110" show-overflow-tooltip />
        <el-table-column prop="cargoType" label="货物类型" width="100" />
        <el-table-column prop="vehicleName" label="执行车辆" width="100">
          <template #default="{ row }">{{ row.vehicleName || '-' }}</template>
        </el-table-column>
        <el-table-column label="进度" width="130">
          <template #default="{ row }">
            <el-progress :percentage="row.progress ?? 0" :stroke-width="6" :color="progressColor(row.progress ?? 0)" />
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Alert History Table -->
    <div class="section-card">
      <div class="section-header">
        <h3>告警记录</h3>
        <span class="section-count">{{ alertList.length }} 条</span>
      </div>
      <el-table :data="alertList" stripe style="width: 100%" :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent' }">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column label="级别" width="80">
          <template #default="{ row }">
            <el-tag :type="alertLevelType(row.level)" size="small">{{ alertLevelText(row.level) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="message" label="内容" min-width="200" show-overflow-tooltip />
        <el-table-column prop="vehicleName" label="关联车辆" width="100">
          <template #default="{ row }">{{ row.vehicleName || '-' }}</template>
        </el-table-column>
        <el-table-column prop="time" label="时间" width="150" />
        <el-table-column :label="t('task.status')" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'unconfirmed' ? 'warning' : 'info'" size="small">{{ row.status === 'unconfirmed' ? '未确认' : row.status === 'confirmed' ? '已确认' : '已忽略' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Work Orders Table -->
    <div class="section-card">
      <div class="section-header">
        <h3>工单管理</h3>
        <span class="section-count">{{ workOrderList.length }} 个</span>
      </div>
      <el-table :data="workOrderList" stripe style="width: 100%" :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent' }">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column prop="title" label="标题" min-width="150" show-overflow-tooltip />
        <el-table-column :label="t('task.status')" width="90">
          <template #default="{ row }">
            <el-tag :type="woStatusType(row.status)" size="small">{{ woStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('task.priority')" width="80">
          <template #default="{ row }">
            <el-tag :type="woPriorityType(row.priority)" size="small">{{ woPriorityText(row.priority) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="assignee" label="负责人" width="100">
          <template #default="{ row }">{{ row.assignee || '未分配' }}</template>
        </el-table-column>
        <el-table-column prop="createdAt" :label="t('settings.createdAt')" width="150" />
        <el-table-column prop="completedAt" label="完成时间" width="150">
          <template #default="{ row }">{{ row.completedAt || '-' }}</template>
        </el-table-column>
      </el-table>
    </div>

    <!-- User Overview Table -->
    <div class="section-card">
      <div class="section-header">
        <h3>用户概览</h3>
        <span class="section-count">{{ userList.length }} 人</span>
      </div>
      <el-table :data="userList" stripe style="width: 100%" :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent' }">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column prop="username" :label="t('settings.username')" width="110" />
        <el-table-column prop="name" label="姓名" width="110" />
        <el-table-column prop="email" :label="t('settings.email')" min-width="160" show-overflow-tooltip />
        <el-table-column prop="role" :label="t('settings.role')" width="100" />
        <el-table-column :label="t('task.status')" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">{{ row.status === 'active' ? '正常' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Trend Analysis Cards -->
    <div class="trend-grid">
      <div class="trend-card">
        <h4>车辆状态分布</h4>
        <div class="trend-bar">
          <div class="trend-segment" v-for="(item, i) in vehicleTrendData" :key="i" :style="{ flex: item.value, background: item.color }">
            <span>{{ item.label }} {{ item.value }}</span>
          </div>
        </div>
      </div>
      <div class="trend-card">
        <h4>任务完成分析</h4>
        <div class="trend-bar">
          <div class="trend-segment" v-for="(item, i) in taskTrendData" :key="i" :style="{ flex: item.value, background: item.color }">
            <span>{{ item.label }} {{ item.value }}</span>
          </div>
        </div>
      </div>
      <div class="trend-card">
        <h4>告警级别分布</h4>
        <div class="trend-indicators">
          <div class="indicator" v-for="(item, i) in alertTrendData" :key="i">
            <div class="indicator-dot" :style="{ background: item.color }"></div>
            <span class="indicator-label">{{ item.label }}</span>
            <span class="indicator-value" :style="{ color: item.color }">{{ item.value }}</span>
          </div>
        </div>
      </div>
      <div class="trend-card">
        <h4>工单优先级分布</h4>
        <div class="trend-indicators">
          <div class="indicator" v-for="(item, i) in woTrendData" :key="i">
            <div class="indicator-dot" :style="{ background: item.color }"></div>
            <span class="indicator-label">{{ item.label }}</span>
            <span class="indicator-value" :style="{ color: item.color }">{{ item.value }}</span>
          </div>
        </div>
      </div>
    </div>

    <ExportDialog v-model="showExportDialog" />

    <!-- AI 报告对话框 -->
    <el-dialog v-model="showAIReport" title="AI 运营报告" width="680px" :close-on-click-modal="false">
      <div class="ai-report-content" v-html="renderMarkdown(aiReportContent)"></div>
      <template #footer>
        <el-button @click="copyAIReport">复制报告</el-button>
        <el-button type="primary" @click="showAIReport = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Van, Document, CircleCheck, Timer, Download, Notebook, TrendCharts } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageHeader from '../../components/layout/PageHeader.vue'
import ExportDialog from '../../components/report/ExportDialog.vue'
import { useVehicleStore } from '../../stores/vehicle'
import { useTaskStore } from '../../stores/task'
import { useOrderStore } from '../../stores/order'
import { generateReport, analyzeOperationsOverview } from '../../api/glm'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { tasks, alerts, workOrders, users } from '../../data/mock'
import { collectReportData } from '../../utils/report/reportDataCollector'
import { openReportPreview } from '../../utils/report/htmlExporter'
import { t, locale } from '../../i18n'
import { useAIResult } from '../../composables/useAIResult'

function isLightTheme() { return document.documentElement.classList.contains('orbit-theme-light') }

function chartColors() {
  if (isLightTheme()) {
    return {
      standby: '#16a34a', delivery: '#2563eb', charging: '#d97706', fault: '#dc2626',
      pending: '#d97706', confirmed: '#2563eb', executing: '#7c3aed', completed: '#16a34a', cancelled: '#94a3b8',
      critical: '#dc2626', warning: '#d97706', info: '#2563eb',
      high: '#dc2626', medium: '#d97706', low: '#2563eb',
      batteryLow: '#dc2626', batteryMid: '#d97706', batteryHigh: '#2563eb', batteryFull: '#16a34a',
      progressHigh: '#16a34a', progressMid: '#2563eb', progressLow: '#d97706',
    }
  }
  return {
    standby: '#00ff88', delivery: '#00d4ff', charging: '#ff9500', fault: '#ff3b5c',
    pending: '#ff9500', confirmed: '#00d4ff', executing: '#b94fff', completed: '#00ff88', cancelled: '#666',
    critical: '#ff3b5c', warning: '#ff9500', info: '#00d4ff',
    high: '#ff3b5c', medium: '#ff9500', low: '#00d4ff',
    batteryLow: '#ff3b5c', batteryMid: '#ff9500', batteryHigh: '#00d4ff', batteryFull: '#00ff88',
    progressHigh: '#00ff88', progressMid: '#00d4ff', progressLow: '#ff9500',
  }
}

const vehicleStore = useVehicleStore()
const taskStore = useTaskStore()
const orderStore = useOrderStore()

// AI 运营洞察
const aiInsightResult = useAIResult('opsInsight')
const aiInsightLoading = ref(false)
const aiInsightData = ref<any>(null)
const aiInsightTimestamp = ref(formatInsightCacheTime(aiInsightResult.getCachedTimestamp()))

const _cachedInsightRaw = aiInsightResult.getCachedResult()
if (_cachedInsightRaw) {
  try { aiInsightData.value = JSON.parse(_cachedInsightRaw) } catch {}
}

function formatInsightCacheTime(ts: number | null) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

function getOpScoreColor(score: number) {
  if (score >= 80) return '#00ff88'
  if (score >= 60) return '#ffab40'
  return '#ff3b5c'
}

function getImpactClass(impact: string) {
  if (impact === 'high') return 'impact-high'
  if (impact === 'medium') return 'impact-medium'
  return 'impact-low'
}

async function refreshAIInsight() {
  aiInsightLoading.value = true
  try {
    const vList = vehicleStore.vehicleList
    const tList = taskStore.taskList.length > 0 ? taskStore.taskList : tasks
    const oList = orderStore.orderList
    const aList = alerts
    const result = await analyzeOperationsOverview(vList, tList, oList, aList)
    if (result) {
      aiInsightData.value = result
      aiInsightResult.setCachedResult(JSON.stringify(result))
      aiInsightTimestamp.value = formatInsightCacheTime(Date.now())
      ElMessage.success('AI 运营洞察已生成')
    }
  } catch (e: any) {
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API'))
  } finally {
    aiInsightLoading.value = false
  }
}

const showExportDialog = ref(false)

const vehicles = computed(() => vehicleStore.vehicleList)
const taskList = computed(() => taskStore.taskList.length > 0 ? taskStore.taskList : tasks)
const alertList = computed(() => alerts)
const workOrderList = computed(() => workOrders)
const userList = computed(() => users)

const summary = computed(() => {
  const vList = vehicleStore.vehicleList
  const tc = taskStore.statusCounts
  const totalTasks = Object.values(tc).reduce((a: number, b: number) => a + b, 0) as number
  const oStats = orderStore.stats
  const avgCost = oStats.total > 0 ? (orderStore.orderList.reduce((s, o) => s + (o.cost || 0), 0) / oStats.total).toFixed(1) : '0.0'
  return {
    totalVehicles: vList.length,
    todayOrders: oStats.total,
    completionRate: totalTasks > 0 ? ((tc.completed || 0) / totalTasks * 100).toFixed(1) : '0.0',
    activeWorkOrders: workOrders.filter(w => w.status !== 'completed').length,
    slaRate: oStats.slaRate,
    avgCost,
    deliveringOrders: oStats.delivering,
  }
})

const vehicleTrendData = computed(() => {
  const c = vehicleStore.statusCounts
  const cc = chartColors()
  return [
    { label: '待命', value: c.standby, color: cc.standby },
    { label: '配送', value: c.delivery, color: cc.delivery },
    { label: '充电', value: c.charging, color: cc.charging },
    { label: '故障', value: c.fault, color: cc.fault },
  ].filter(d => d.value > 0)
})

const taskTrendData = computed(() => {
  const c = taskStore.statusCounts
  const cc = chartColors()
  return [
    { label: '待执行', value: c.pending || 0, color: cc.pending },
    { label: '已确认', value: c.confirmed || 0, color: cc.confirmed },
    { label: '执行中', value: c.executing || 0, color: cc.executing },
    { label: '已完成', value: c.completed || 0, color: cc.completed },
    { label: '已取消', value: c.cancelled || 0, color: cc.cancelled },
  ].filter(d => d.value > 0)
})

const alertTrendData = computed(() => {
  const cc = chartColors()
  return [
    { label: '严重', value: alerts.filter(a => a.level === 'critical').length, color: cc.critical },
    { label: '警告', value: alerts.filter(a => a.level === 'warning').length, color: cc.warning },
    { label: '提示', value: alerts.filter(a => a.level === 'info').length, color: cc.info },
  ]
})

const woTrendData = computed(() => {
  const cc = chartColors()
  return [
    { label: '高优先级', value: workOrders.filter(w => w.priority === 'high').length, color: cc.high },
    { label: '中优先级', value: workOrders.filter(w => w.priority === 'medium').length, color: cc.medium },
    { label: '低优先级', value: workOrders.filter(w => w.priority === 'low').length, color: cc.low },
  ]
})

function vehicleStatusText(s: string) { return { standby: '待命', delivery: '配送中', charging: '充电中', fault: '故障' }[s] || s }
function vehicleStatusType(s: string) { return { standby: 'success', delivery: '', charging: 'warning', fault: 'danger' }[s] || 'info' }
function taskStatusText(s: string) { return { pending: '待执行', confirmed: '已确认', executing: '执行中', completed: '已完成', cancelled: '已取消' }[s] || s }
function taskStatusType(s: string) { return { pending: 'warning', confirmed: '', executing: '', completed: 'success', cancelled: 'info' }[s] || 'info' }
function alertLevelText(l: string) { return { critical: '严重', warning: '警告', info: '提示' }[l] || l }
function alertLevelType(l: string) { return { critical: 'danger', warning: 'warning', info: 'info' }[l] || 'info' }
function woStatusText(s: string) { return { pending: '待处理', processing: '处理中', completed: '已完成' }[s] || s }
function woStatusType(s: string) { return { pending: 'warning', processing: '', completed: 'success' }[s] || 'info' }
function woPriorityText(p: string) { return { high: '高', medium: '中', low: '低' }[p] || p }
function woPriorityType(p: string) { return { high: 'danger', medium: 'warning', low: '' }[p] || 'info' }
function batteryColor(b: number) { const cc = chartColors(); return b <= 20 ? cc.batteryLow : b <= 50 ? cc.batteryMid : b <= 80 ? cc.batteryHigh : cc.batteryFull }
function progressColor(p: number) { const cc = chartColors(); return p >= 80 ? cc.progressHigh : p >= 40 ? cc.progressMid : cc.progressLow }

function renderMarkdown(text) {
  if (!text) return ''
  return DOMPurify.sanitize(marked.parse(text, { breaks: true, gfm: true }))
}

const aiReportLoading = ref(false)
const aiReportContent = ref('')
const showAIReport = ref(false)

// Demo AI 报告内容
const demoAIReport = `# 周度运营分析报告

## 运营概况
本周车队整体运营状况良好，共执行配送任务 **42 单**，任务完成率达到 **87.5%**，较上周提升 3.2%。

## 车辆状态
| 状态 | 数量 | 占比 |
|------|------|------|
| 待命 | 5 辆 | 42% |
| 配送中 | 3 辆 | 25% |
| 充电中 | 3 辆 | 25% |
| 故障 | 1 辆 | 8% |

## 关键指标
- **平均配送时长**: 12 分钟（目标 < 15 分钟）
- **电量利用率**: 78%（全队平均）
- **告警处理率**: 95%（本周 20 条告警，已处理 19 条）

## AI 分析与建议
1. **配送效率提升**: 建议优化香江路商圈配送路线，可缩短平均配送时间 2 分钟
2. **充电调度优化**: 建议在 14:00-16:00 低谷时段集中充电，可节省电费约 15%
3. **故障预防**: 无人车-005已连续运行 72 小时，建议安排预防性维护
4. **运力调配**: 早高峰期间建议增加 1-2 辆待命车辆，减少订单等待时间

## 风险提示
- 无人车-005电池健康度下降，建议本周内安排检修
- 薛家岛充电中心使用率过高（85%），建议分流至其他站点

---
*报告由 QingClaw AI 自动生成*`

async function generateAIReport() {
  // 先显示demo数据
  if (!aiReportContent.value) {
    aiReportContent.value = demoAIReport
    showAIReport.value = true
    return
  }
  // 已有内容时刷新真实数据
  aiReportLoading.value = true
  try {
    const vCounts = vehicleStore.statusCounts
    const tCounts = taskStore.statusCounts
    const total = vehicleStore.vehicleList.length
    const totalTasks = Object.values(tCounts).reduce((a, b) => a + b, 0)
    aiReportContent.value = await generateReport({
      total,
      delivery: vCounts.delivery,
      charging: vCounts.charging,
      fault: vCounts.fault,
      completionRate: totalTasks > 0 ? ((tCounts.completed / totalTasks) * 100).toFixed(1) : '0',
      avgDeliveryTime: 12,
      totalAlerts: alerts.length,
      pendingAlerts: alerts.filter(a => a.status !== 'resolved').length
    }, 'week')
    showAIReport.value = true
  } catch { ElMessage.error('AI 报告生成失败') }
  finally { aiReportLoading.value = false }
}

function copyAIReport() {
  navigator.clipboard.writeText(aiReportContent.value)
  ElMessage.success('报告已复制到剪贴板')
}

function handleQuickReport() {
  const data = collectReportData('日报')
  openReportPreview(data, { includeCover: true })
}

onMounted(() => {
  vehicleStore.fetchVehicles()
  taskStore.fetchTasks()
})
</script>

<style scoped>
.analytics-page {
  padding: 0 0 40px;
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 10px;
}

.stat-mini {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.stat-mini-icon {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.icon-blue { background: rgba(0, 212, 255, 0.15); color: #00d4ff; }
.icon-purple { background: rgba(185, 79, 255, 0.15); color: #b94fff; }
.icon-green { background: rgba(0, 255, 136, 0.15); color: #00ff88; }
.icon-orange { background: rgba(255, 149, 0, 0.15); color: #ff9500; }

.stat-mini-label {
  font-size: 10px;
  color: var(--text-secondary);
}

.stat-mini-value {
  font-size: 18px;
  font-weight: 700;
  font-family: var(--font-display);
  color: var(--text-primary);
  line-height: 1.2;
}

.section-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 10px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.section-header h3 {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--text-primary);
}

.section-count {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
  font-family: var(--font-mono);
}

.battery-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}

.battery-bar {
  width: 60px;
  height: 8px;
  background: var(--bg-raised);
  border-radius: 4px;
  overflow: hidden;
}

.battery-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.trend-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.trend-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 12px;
}

.trend-card h4 {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}

.trend-bar {
  display: flex;
  height: 28px;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.trend-segment {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  min-width: 30px;
}

.trend-indicators {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.indicator {
  display: flex;
  align-items: center;
  gap: 8px;
}

.indicator-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.indicator-label {
  font-size: var(--text-xs);
  color: var(--text-secondary);
  flex: 1;
}

.indicator-value {
  font-size: var(--text-sm);
  font-weight: 700;
  font-family: var(--font-mono);
}

@media (max-width: 1024px) {
  .stats-row { grid-template-columns: repeat(2, 1fr); }
  .trend-grid { grid-template-columns: repeat(2, 1fr); }
}

.ai-report-content { font-size: 14px; color: var(--text-primary); line-height: 1.8; max-height: 60vh; overflow-y: auto; }
.ai-report-content :deep(h1), .ai-report-content :deep(h2), .ai-report-content :deep(h3) { margin: var(--sp-4) 0 var(--sp-2); }
.ai-report-content :deep(ul), .ai-report-content :deep(ol) { padding-left: var(--sp-5); }
.ai-report-content :deep(code) { background: var(--bg-raised); padding: 2px 6px; border-radius: 3px; font-size: 13px; font-family: var(--font-mono); }
.ai-report-content :deep(table) { width: 100%; border-collapse: collapse; margin: var(--sp-3) 0; }
.ai-report-content :deep(th), .ai-report-content :deep(td) { padding: 8px 12px; border: 1px solid var(--border); text-align: left; }
.ai-report-content :deep(th) { background: var(--bg-raised); font-weight: 600; }

@media (max-width: 768px) {
  .stats-row { grid-template-columns: 1fr; }
  .trend-grid { grid-template-columns: 1fr; }
}

.ai-insight-card { margin-bottom: 16px; background: var(--bg-card); border: 1px solid rgba(0,212,255,0.3); border-radius: var(--radius-lg); padding: 20px; background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.02)); }
.ai-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.ai-card-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.ai-card-actions { display: flex; align-items: center; gap: 12px; }
.ai-cache-time { font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: #00d4ff; box-shadow: 0 0 8px #00d4ff; animation: ai-insight-pulse 2s ease-in-out infinite; }
@keyframes ai-insight-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.ai-insight-visual { display: flex; flex-direction: column; gap: 14px; }
.insight-summary-bar { display: flex; align-items: center; gap: 16px; padding: 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.insight-score-ring { position: relative; width: 56px; height: 56px; flex-shrink: 0; }
.score-svg { width: 56px; height: 56px; }
.score-num { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 17px; font-weight: 700; font-family: var(--font-display); }
.insight-summary-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

.insight-section { display: flex; flex-direction: column; gap: 6px; }
.insight-section-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.section-icon { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.finding-icon { background: rgba(0,212,255,0.15); color: #00d4ff; }
.risk-icon { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.opt-icon { background: rgba(0,255,136,0.15); color: #00ff88; }

.insight-card { padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); transition: all 0.2s ease; }
.insight-card:hover { border-color: var(--border-hover); }
.insight-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.finding-title { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.impact-badge { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 4px; }
.impact-high { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.impact-medium { background: rgba(255,149,0,0.12); color: #ff9500; }
.impact-low { background: rgba(0,255,136,0.12); color: #00ff88; }
.finding-card { border-left: 3px solid #00d4ff; }
.insight-card-detail { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.risk-insight-card { border-left: 3px solid #ff3b5c; }
.risk-desc { font-size: 12px; color: var(--text-secondary); }
.risk-level-tag { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 4px; }
.rl-high { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.rl-medium { background: rgba(255,149,0,0.12); color: #ff9500; }
.rl-low { background: rgba(0,255,136,0.12); color: #00ff88; }
.insight-card-suggestion { font-size: 12px; color: var(--text-tertiary); line-height: 1.5; margin-top: 4px; }
.insight-card-suggestion::before { content: '💡 '; }

.insight-tip { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.tip-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(0,255,136,0.12); color: #00ff88; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.tip-text { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.ai-loading-wrap { display: flex; align-items: center; justify-content: center; padding: 24px; }
.ai-loading-text { color: var(--text-tertiary); font-size: 13px; }
.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: 8px; border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
</style>
