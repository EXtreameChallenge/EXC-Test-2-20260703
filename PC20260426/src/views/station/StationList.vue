<template>
  <div class="station-page">
    <PageHeader title="充电监控" subtitle="充电基础设施与充电状态监控">
    </PageHeader>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-content">
          <div class="stat-info"><div class="stat-label">充电站数</div><div class="stat-value">{{ stations.length }}</div></div>
          <div class="stat-icon-wrapper icon-blue"><Van class="stat-icon-svg" /></div>
        </div>
      </div>
      <div class="stat-card stat-teal">
        <div class="stat-content">
          <div class="stat-info"><div class="stat-label">充电桩数</div><div class="stat-value">{{ totalChargers }}</div></div>
          <div class="stat-icon-wrapper icon-teal"><Lightning class="stat-icon-svg" /></div>
        </div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-content">
          <div class="stat-info"><div class="stat-label">使用中</div><div class="stat-value">{{ activeChargers }}</div></div>
          <div class="stat-icon-wrapper icon-green"><CircleCheck class="stat-icon-svg" /></div>
        </div>
      </div>
      <div class="stat-card stat-amber">
        <div class="stat-content">
          <div class="stat-info"><div class="stat-label">待维护</div><div class="stat-value">{{ maintenanceChargers }}</div></div>
          <div class="stat-icon-wrapper icon-amber"><Warning class="stat-icon-svg" /></div>
        </div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-content">
          <div class="stat-info"><div class="stat-label">使用率</div><div class="stat-value">{{ overallUsageRate }}%</div></div>
          <div class="stat-icon-wrapper icon-purple"><CircleCheck class="stat-icon-svg" /></div>
        </div>
      </div>
    </div>

    <!-- AI 充电优化建议 -->
    <div class="card ai-card">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot ai-pulse-green"></span>
          <span>QingClaw AI 充电优化建议</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiTimestamp" class="ai-cache-time">上次更新：{{ aiTimestamp }}</span>
          <el-button text size="small" @click="refreshAI" :loading="aiLoading">
            {{ aiLoading ? 'AI 分析中...' : (aiHasData ? '刷新AI建议' : '获取AI建议') }}
          </el-button>
        </div>
      </div>
      <!-- 真实AI生成的结果 -->
      <div v-if="aiHasData" class="ai-suggestions">
        <div v-for="(s, i) in aiSuggestions" :key="i" class="ai-suggestion-row">
          <span class="suggestion-num">{{ i + 1 }}</span>
          <div class="suggestion-body">
            <span class="suggestion-vehicle">{{ s.vehicle }}</span>
            <span class="suggestion-arrow">→</span>
            <span class="suggestion-station">{{ s.station }}</span>
            <span class="suggestion-reason">{{ s.reason }}</span>
          </div>
        </div>
      </div>
      <!-- 加载中 -->
      <div v-else-if="aiLoading" class="ai-suggestions">
        <div class="ai-loading">正在分析充电优化方案...</div>
      </div>
      <!-- 无缓存，提示用户点击刷新 -->
      <div v-else class="ai-empty-hint">
        <span>💡</span>
        <span>点击右侧「获取AI建议」按钮，让 AI 为您优化充电方案</span>
      </div>
    </div>

    <!-- 充电站列表 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">充电站列表</span>
      </div>
      <el-table :data="stations" style="width: 100%" stripe :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent', color: 'var(--text-primary)' }">
        <el-table-column prop="name" label="充电站名称" />
        <el-table-column prop="address" label="地址" show-overflow-tooltip />
        <el-table-column label="充电桩" width="120" align="center">
          <template #default="{ row }">
            <span class="charger-count">{{ row.activeCount }}/{{ row.chargerCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="使用率" width="140">
          <template #default="{ row }">
            <div class="usage-bar">
              <div class="usage-fill" :style="{ width: (row.activeCount / Math.max(1, row.chargerCount) * 100) + '%', background: getUsageColor(row.activeCount / Math.max(1, row.chargerCount)) }"></div>
              <span class="usage-text">{{ Math.round(row.activeCount / Math.max(1, row.chargerCount) * 100) }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="t('task.status')" width="100" align="center">
          <template #default="{ row }">
            <span class="badge" :class="row.status === 'normal' ? 'badge-green' : row.status === 'warning' ? 'badge-orange' : 'badge-red'">
              {{ row.status === 'normal' ? '正常' : row.status === 'warning' ? '告警' : '维护' }}
            </span>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Van, Lightning, CircleCheck, Warning } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageHeader from '../../components/layout/PageHeader.vue'
import { useVehicleStore } from '../../stores/vehicle'
import { generateChargingOptimization } from '../../api/glm'
import { useAIResult } from '../../composables/useAIResult'
import { t, locale } from '../../i18n'

const vehicleStore = useVehicleStore()
const aiResult = useAIResult('charging')

interface Station {
  id: string
  name: string
  address: string
  chargerCount: number
  activeCount: number
  status: 'normal' | 'warning' | 'maintenance'
}

const stations = ref<Station[]>([
  { id: '1', name: '唐岛湾公园充电站', address: '青岛市黄岛区唐岛湾公园南门停车场', chargerCount: 6, activeCount: 4, status: 'normal' },
  { id: '2', name: '薛家岛充电中心', address: '青岛市黄岛区薛家岛街道金沙滩路188号', chargerCount: 4, activeCount: 3, status: 'normal' },
  { id: '3', name: '灵山卫充电站', address: '青岛市黄岛区灵山卫街道滨海大道678号', chargerCount: 4, activeCount: 2, status: 'normal' },
  { id: '4', name: '利群商厦充电站', address: '青岛市黄岛区香江路65号利群商厦停车场', chargerCount: 5, activeCount: 4, status: 'warning' },
  { id: '5', name: '万达广场充电站', address: '青岛市黄岛区长江西路168号万达广场地下停车场', chargerCount: 5, activeCount: 3, status: 'normal' }
])

// ===== AI 充电优化建议（真实AI + localStorage缓存） =====
const aiLoading = ref(false)
const aiSuggestions = ref<Array<{ vehicle: string, station: string, reason: string }>>([])
const aiHasData = ref(false)
const aiTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))

// 初始化时加载缓存
const cachedRaw = aiResult.getCachedResult()
if (cachedRaw) {
  try {
    const parsed = JSON.parse(cachedRaw)
    if (Array.isArray(parsed) && parsed.length > 0) {
      aiSuggestions.value = parsed
      aiHasData.value = true
    }
  } catch {}
}

function formatCacheTime(ts: number | null) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

const totalChargers = computed(() => stations.value.reduce((s, st) => s + st.chargerCount, 0))
const activeChargers = computed(() => stations.value.reduce((s, st) => s + st.activeCount, 0))
const maintenanceChargers = computed(() => stations.value.filter(st => st.status === 'maintenance').length)
const overallUsageRate = computed(() => totalChargers.value > 0 ? Math.round(activeChargers.value / totalChargers.value * 100) : 0)

function isLightTheme() {
  return document.documentElement.classList.contains('orbit-theme-light')
}

function getUsageColor(ratio: number) {
  if (isLightTheme()) {
    if (ratio >= 0.8) return '#dc2626'
    if (ratio >= 0.6) return '#d97706'
    return '#16a34a'
  }
  if (ratio >= 0.8) return '#ff3b5c'
  if (ratio >= 0.6) return '#ff9500'
  return '#00ff88'
}

async function refreshAI() {
  aiLoading.value = true
  try {
    const vehicles = vehicleStore.vehicleList || []
    if (vehicles.length === 0) {
      await vehicleStore.fetchVehicles()
    }
    const result = await generateChargingOptimization(vehicleStore.vehicleList || [], stations.value)
    if (result && result.length > 0) {
      aiSuggestions.value = result
      aiHasData.value = true
      aiResult.setCachedResult(JSON.stringify(result))
      aiTimestamp.value = formatCacheTime(Date.now())
      ElMessage.success('AI充电优化建议已生成')
    } else {
      ElMessage.info('当前无需优化的充电方案')
    }
  } catch (e: any) {
    console.error('[StationList] AI 充电优化失败:', e)
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API 连接'))
  } finally {
    aiLoading.value = false
  }
}

onMounted(() => { vehicleStore.fetchVehicles() })
</script>

<style scoped>
.station-page { padding: 0 0 40px; animation: anim-fade-in 0.4s var(--ease-out); }

.stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 10px; }
.stat-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 20px 16px; display: flex; align-items: center; gap: 16px; transition: all 0.3s var(--ease-out); min-height: 90px; }
.stat-card:hover { border-color: var(--border-hover); transform: translateY(-2px); box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
.stat-card.stat-blue { border-top: 3px solid #00d4ff; }
.stat-card.stat-teal { border-top: 3px solid #00e5b0; }
.stat-card.stat-green { border-top: 3px solid #00ff88; }
.stat-card.stat-amber { border-top: 3px solid #ffab40; }
.stat-card.stat-purple { border-top: 3px solid #b94fff; }
.stat-content { display: flex; justify-content: space-between; align-items: flex-start; width: 100%; }
.stat-info { flex: 1; }
.stat-label { font-size: 12px; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-size: 28px; font-weight: 700; font-family: var(--font-display); color: var(--text-primary); }
.stat-icon-wrapper { width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.stat-icon-svg { width: 24px; height: 24px; }
.icon-blue { background: rgba(0,212,255,0.12); color: #00d4ff; }
.icon-teal { background: rgba(0,229,176,0.12); color: #00e5b0; }
.icon-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.icon-amber { background: rgba(255,171,64,0.12); color: #ffab40; }
.icon-purple { background: rgba(185,79,255,0.12); color: #b94fff; }

.card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 20px; margin-bottom: 10px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.card-title { font-size: 15px; font-weight: 600; color: var(--text-primary); }

.ai-card { border-color: rgba(0,212,255,0.3); background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.02)); }
.ai-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.ai-card-title { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: var(--text-primary); }
.ai-card-actions { display: flex; align-items: center; gap: 12px; }
.ai-cache-time { font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: #00ff88; animation: pulse 2s infinite; }
.ai-suggestions { display: flex; flex-direction: column; gap: 8px; }
.ai-suggestion-row { display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.suggestion-num { width: 24px; height: 24px; border-radius: 50%; background: rgba(0,212,255,0.15); color: #00d4ff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; }
.ai-suggestion-row:nth-child(1) .suggestion-num { background: rgba(0,255,136,0.15); color: #00ff88; }
.ai-suggestion-row:nth-child(2) .suggestion-num { background: rgba(0,212,255,0.15); color: #00d4ff; }
.ai-suggestion-row:nth-child(3) .suggestion-num { background: rgba(185,79,255,0.15); color: #b94fff; }
.suggestion-body { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; font-size: 13px; }
.suggestion-vehicle { font-weight: 600; color: var(--text-primary); white-space: nowrap; }
.suggestion-arrow { color: var(--text-tertiary); }
.suggestion-station { color: #00d4ff; font-weight: 500; white-space: nowrap; }
.suggestion-reason { color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: 8px; border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
.ai-loading { display: flex; align-items: center; justify-content: center; padding: 24px; color: var(--text-tertiary); font-size: 13px; }

.charger-count { font-weight: 600; color: var(--text-primary); }
.usage-bar { display: flex; align-items: center; gap: 8px; height: 20px; background: var(--bg-raised); border-radius: 4px; overflow: hidden; position: relative; }
.usage-fill { height: 100%; border-radius: 4px; transition: width 0.6s var(--ease-out); }
.usage-text { position: absolute; right: 8px; font-size: 11px; font-weight: 600; color: var(--text-primary); font-family: var(--font-mono); }

.badge { display: inline-flex; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
.badge-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.badge-orange { background: rgba(255,149,0,0.12); color: #ff9500; }
.badge-red { background: rgba(255,59,92,0.12); color: #ff3b5c; }

@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
@media (max-width: 1200px) { .stats-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 1024px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .stats-grid { grid-template-columns: 1fr; } }
</style>
