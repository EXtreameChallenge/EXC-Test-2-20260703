<template>
  <div class="alerts-page">
    <PageHeader :title="t('alert.realtime')" subtitle="实时监控车辆故障与系统告警">
      <template #actions>
        <button class="btn btn-secondary" @click="markAllRead"><Check class="btn-icon" />全部已读</button>
      </template>
    </PageHeader>

    <div class="stats-grid anim-stagger-child">
      <div class="stat-card stat-red">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">严重告警</div><div class="stat-value">{{ stats.critical }}</div></div><div class="stat-icon-wrapper icon-red"><Warning class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">警告</div><div class="stat-value">{{ stats.warning }}</div></div><div class="stat-icon-wrapper icon-orange"><InfoFilled class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-blue">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">信息</div><div class="stat-value">{{ stats.info }}</div></div><div class="stat-icon-wrapper icon-blue"><Bell class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">未读</div><div class="stat-value">{{ stats.unread }}</div></div><div class="stat-icon-wrapper icon-purple"><Message class="stat-icon-svg" /></div></div>
      </div>
    </div>

    <!-- AI 告警态势总结 -->
    <div class="ai-card ai-summary-card anim-slide-up">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 告警态势总结</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiSummaryTimestamp" class="ai-cache-time">上次更新：{{ aiSummaryTimestamp }}</span>
          <el-button text size="small" @click="refreshAISummary" :loading="aiSummaryLoading">
            {{ aiSummaryLoading ? 'AI 分析中...' : (aiSummaryData ? '刷新AI分析' : '获取AI分析') }}
          </el-button>
        </div>
      </div>
      <div v-if="aiSummaryData" class="ai-alert-visual">
        <div class="alert-summary-bar">
          <div class="alert-score-ring">
            <svg viewBox="0 0 60 60" class="score-svg">
              <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-raised)" stroke-width="4" />
              <circle cx="30" cy="30" r="26" fill="none" :stroke="getThreatScoreColor(aiSummaryData.threatScore || 0)" stroke-width="4" stroke-linecap="round"
                :stroke-dasharray="(aiSummaryData.threatScore || 0) * 1.64 + ' 164'" transform="rotate(-90 30 30)" />
            </svg>
            <span class="score-num" :style="{ color: getThreatScoreColor(aiSummaryData.threatScore || 0) }">{{ aiSummaryData.threatScore || '-' }}</span>
          </div>
          <div class="alert-summary-text">
            <span class="threat-level-badge" :class="getThreatLevelClass(aiSummaryData.threatLevel)">{{ aiSummaryData.threatLevel || '未知' }}威胁</span>
            <span class="alert-summary-desc">{{ aiSummaryData.summary || '暂无总结' }}</span>
          </div>
        </div>
        <div v-if="aiSummaryData.patterns && aiSummaryData.patterns.length" class="alert-section">
          <div class="alert-section-title"><span class="section-icon pattern-icon">~</span>告警规律</div>
          <div v-for="(p, i) in aiSummaryData.patterns" :key="'p'+i" class="alert-analysis-card pattern-analysis-card">
            <div class="alert-analysis-header"><span class="pattern-label">{{ p.pattern }}</span></div>
            <div class="alert-analysis-detail">{{ p.detail }}</div>
            <div class="alert-analysis-action">{{ p.action }}</div>
          </div>
        </div>
        <div v-if="aiSummaryData.topConcerns && aiSummaryData.topConcerns.length" class="alert-section">
          <div class="alert-section-title"><span class="section-icon concern-icon">!</span>重点关注</div>
          <div v-for="(c, i) in aiSummaryData.topConcerns" :key="'c'+i" class="alert-analysis-card concern-analysis-card">
            <div class="alert-analysis-header">
              <span class="concern-source-tag">{{ c.source }}</span>
              <span class="concern-count-tag">{{ c.count }} 条</span>
            </div>
            <div class="alert-analysis-detail">{{ c.issue }}</div>
            <div class="alert-analysis-action">{{ c.suggestion }}</div>
          </div>
        </div>
        <div v-if="aiSummaryData.recommendations && aiSummaryData.recommendations.length" class="alert-section">
          <div class="alert-section-title"><span class="section-icon rec-icon">*</span>处置建议</div>
          <div v-for="(r, i) in aiSummaryData.recommendations" :key="'r'+i" class="rec-tip">
            <span class="tip-num">{{ i + 1 }}</span><span class="tip-text">{{ r }}</span>
          </div>
        </div>
      </div>
      <div v-else-if="aiSummaryLoading" class="ai-loading-wrap"><span class="ai-loading-text">正在分析告警态势...</span></div>
      <div v-else class="ai-empty-hint">
        <span>💡</span><span>点击右侧「获取AI分析」按钮，让 AI 为您总结告警态势</span>
      </div>
    </div>

    <div class="filter-bar anim-slide-up">
      <div class="search-box"><Search class="search-icon" /><input v-model="searchQuery" type="text" placeholder="搜索告警内容..." class="search-input" /><button v-if="searchQuery" class="search-clear" @click="searchQuery = ''"><Close class="clear-icon" /></button></div>
      <el-select v-model="filterLevel" style="width: 120px"><el-option label="全部级别" value="all" /><el-option :label="t('alert.critical')" value="critical" /><el-option label="警告" value="warning" /><el-option label="信息" value="info" /></el-select>
      <el-select v-model="filterRead" style="width: 120px"><el-option :label="t('common.all')" value="all" /><el-option label="未读" value="unread" /><el-option label="已读" value="read" /></el-select>
      <button class="btn btn-secondary" @click="handleReset">{{ t('common.reset') }}</button>
    </div>

    <div class="card" role="table" aria-label="告警列表">
      <template v-if="filteredAlerts.length > 0">
        <template v-for="alert in filteredAlerts" :key="alert.id">
          <div class="alert-item" :class="{ unread: !alert.read }" @click="markRead(alert)">
            <div class="alert-dot" :class="'dot-' + alert.level"></div>
            <div class="alert-body">
              <div class="alert-header">
                <span class="badge" :class="levelBadgeClass(alert.level)">{{ levelText(alert.level) }}</span>
                <span class="alert-source">{{ alert.source }}</span>
                <span class="alert-time">{{ alert.time }}</span>
              </div>
              <div class="alert-message">{{ alert.message }}</div>
              <div class="alert-actions">
                <button class="btn btn-ai" @click.stop="analyzeWithAI(alert)" :disabled="aiLoadingId === alert.id">
                  <svg v-if="aiLoadingId !== alert.id" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/></svg>
                  <span v-if="aiLoadingId === alert.id" class="btn-spinner"></span>
                  {{ aiLoadingId === alert.id ? '分析中，请稍候...' : 'AI 分析' }}
                </button>
                <button v-if="alert.source && alert.source !== '系统'" class="btn btn-deep" @click.stop="deepAnalyzeVehicle(alert.source)" :disabled="deepLoadingId === alert.source">
                  <svg v-if="deepLoadingId !== alert.source" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                  <span v-if="deepLoadingId === alert.source" class="btn-spinner"></span>
                  {{ deepLoadingId === alert.source ? '分析中，请稍候...' : '根因分析' }}
                </button>
              </div>
            </div>
          </div>

          <!-- AI 分析结果 -->
          <div v-if="aiResult && aiResult.alertId === alert.id" class="ai-result-card">
            <div class="ai-result-header">
              <span class="ai-result-title">AI 告警分析</span>
              <button class="ai-result-close" @click="closeAIResult">&times;</button>
            </div>
            <div class="ai-result-body" v-html="renderMarkdown(aiResult.content)"></div>
          </div>

          <!-- 根因分析结果 -->
          <div v-if="deepResult && deepResult.vehicleId === alert.source" class="ai-result-card deep-result-card">
            <div class="ai-result-header">
              <span class="ai-result-title">根因分析 - {{ vehicleStore.getVehicleById(deepResult.vehicleId)?.name || deepResult.vehicleId }}</span>
              <button class="ai-result-close" @click="closeDeepResult">&times;</button>
            </div>
            <div class="ai-result-body" v-html="renderMarkdown(deepResult.content)"></div>
          </div>
        </template>
      </template>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <div class="empty-icon">
          <Bell :size="48" />
        </div>
        <h3 class="empty-title">t('alert.noAlerts')</h3>
        <p class="empty-desc">系统运行正常，所有车辆状态良好</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Check, Search, Close, Warning, InfoFilled, Bell, Message } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as api from '../../api/index.js'
import { analyzeAlert, analyzeAlertSummary } from '../../api/glm'
import { useVehicleStore } from '../../stores/vehicle'
import { useAIAlertStore } from '../../stores/aiAlert'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import PageHeader from '../../components/layout/PageHeader.vue'
import { useAIResult } from '../../composables/useAIResult'
import { t, locale } from '../../i18n'

const aiAlertResult = useAIResult('alert')
const aiDeepResult = useAIResult('deep')

const vehicleStore = useVehicleStore()
const aiAlertStore = useAIAlertStore()

// AI 告警态势总结
const aiSummaryResult = useAIResult('alertSummary')
const aiSummaryLoading = ref(false)
const aiSummaryData = ref<any>(null)
const aiSummaryTimestamp = ref(formatCacheTimeForSummary(aiSummaryResult.getCachedTimestamp()))

const _cachedSummaryRaw = aiSummaryResult.getCachedResult()
if (_cachedSummaryRaw) {
  try { aiSummaryData.value = JSON.parse(_cachedSummaryRaw) } catch {}
}

function formatCacheTimeForSummary(ts: number | null) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

function getThreatScoreColor(score: number) {
  if (score >= 80) return '#00ff88'
  if (score >= 60) return '#ffab40'
  return '#ff3b5c'
}

function getThreatLevelClass(level: string) {
  if (level === '低') return 'threat-green'
  if (level === '中等') return 'threat-orange'
  return 'threat-red'
}

async function refreshAISummary() {
  aiSummaryLoading.value = true
  try {
    if (alerts.value.length === 0) { ElMessage.info('暂无告警数据'); return }
    const result = await analyzeAlertSummary(alerts.value, vehicleStore.vehicleList)
    if (result) {
      aiSummaryData.value = result
      aiSummaryResult.setCachedResult(JSON.stringify(result))
      aiSummaryTimestamp.value = formatCacheTimeForSummary(Date.now())
      ElMessage.success('AI 告警态势分析已生成')
    }
  } catch (e: any) {
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API'))
  } finally {
    aiSummaryLoading.value = false
  }
}

const searchQuery = ref('')
const filterLevel = ref('all')
const filterRead = ref('all')
const alerts = ref<any[]>([])

// 从缓存恢复
const _cachedAlert = (() => { try { const r = aiAlertResult.getCachedResult(); return r ? JSON.parse(r) : null } catch { return null } })()
const aiResult = ref<{ alertId: any; content: string } | null>(_cachedAlert)
const aiLoadingId = ref<any>(null)

// 根因分析
const _cachedDeep = (() => { try { const r = aiDeepResult.getCachedResult(); return r ? JSON.parse(r) : null } catch { return null } })()
const deepResult = ref<{ vehicleId: string; content: string } | null>(_cachedDeep)
const deepLoadingId = ref<string | null>(null)

async function analyzeWithAI(alert) {
  aiLoadingId.value = alert.id
  aiResult.value = null
  try {
    const vehicle = vehicleStore.getVehicleById(alert.source)
    const related = alerts.value.filter(a => a.source === alert.source && a.id !== alert.id).slice(0, 10)
    const result = await analyzeAlert(alert, related, vehicle)
    if (!result || result.trim() === '') {
      ElMessage.warning('AI 返回了空结果，请检查 GLM API 配置')
      return
    }
    aiResult.value = { alertId: alert.id, content: result }
    aiAlertResult.setCachedResult(JSON.stringify(aiResult.value))
  } catch (e) {
    console.error('[Alerts] AI 分析失败:', e)
    ElMessage.error('AI 分析失败: ' + (e.message || '网络错误，请检查 GLM API 连接'))
  } finally {
    aiLoadingId.value = null
  }
}

function closeAIResult() { aiResult.value = null; aiAlertResult.clearCache() }
function closeDeepResult() { deepResult.value = null; aiDeepResult.clearCache() }

async function deepAnalyzeVehicle(vehicleId: string) {
  if (!vehicleId || vehicleId === '系统') return
  deepLoadingId.value = vehicleId
  deepResult.value = null
  try {
    for (const a of alerts.value) {
      if (a.source === vehicleId) {
        aiAlertStore.addAlert({
          type: 'system_alert',
          level: a.level,
          vehicleId: a.source,
          vehicleName: vehicleStore.getVehicleById(a.source)?.name || a.source,
          message: a.message,
          time: a.time
        })
      }
    }
    const result = await aiAlertStore.deepAnalyze(vehicleId)
    if (!result || result.trim() === '') {
      ElMessage.warning('AI 返回了空结果，请检查 GLM API 配置')
      return
    }
    deepResult.value = { vehicleId, content: result }
    aiDeepResult.setCachedResult(JSON.stringify(deepResult.value))
  } catch (e) {
    console.error('[Alerts] 根因分析失败:', e)
    ElMessage.error('根因分析失败: ' + (e.message || '网络错误，请检查 GLM API 连接'))
  } finally {
    deepLoadingId.value = null
  }
}

const stats = computed(() => ({ critical: alerts.value.filter(a => a.level === 'critical' || a.level === 'high').length, warning: alerts.value.filter(a => a.level === 'warning' || a.level === 'medium').length, info: alerts.value.filter(a => a.level === 'low' || a.level === 'info').length, unread: alerts.value.filter(a => !a.read).length }))

const filteredAlerts = computed(() => {
  let r = alerts.value
  if (searchQuery.value) { const q = searchQuery.value.toLowerCase(); r = r.filter(a => (a.message || a.description || '').toLowerCase().includes(q) || (a.source || a.vehicleId || '').toLowerCase().includes(q)) }
  if (filterLevel.value !== 'all') r = r.filter(a => a.level === filterLevel.value)
  if (filterRead.value !== 'all') r = r.filter(a => filterRead.value === 'unread' ? !a.read : a.read)
  return r
})

function renderMarkdown(text) {
  if (!text) return ''
  const rawHtml = marked.parse(text, { breaks: true, gfm: true })
  return DOMPurify.sanitize(rawHtml)
}

async function fetchAlerts() {
  try {
    const res = await api.getAlerts({ page: 1, size: 50 })
    const list = res.data?.data?.list || res.data?.data?.records || res.data?.records || []
    if (Array.isArray(list) && list.length > 0) {
      alerts.value = list.map((a: any) => ({
        id: a.id,
        level: a.level === 'critical' || a.level === 'high' ? 'critical' : a.level === 'medium' ? 'warning' : 'info',
        source: a.vehicleId || a.source || '系统',
        message: a.description || a.message || a.title || '',
        time: a.createdAt ? new Date(a.createdAt).toLocaleString('zh-CN') : '',
        read: a.status === 'resolved' || a.status === 'confirmed'
      }))
    }
  } catch (e: any) {
    console.error('Failed to fetch alerts:', e.message)
  }
}

function levelText(l: string) { return { critical: '严重', warning: '警告', info: '信息' }[l] }
function levelBadgeClass(l: string) { return { critical: 'badge-red', warning: 'badge-yellow', info: 'badge-blue' }[l] || 'badge-default' }
function handleReset() { searchQuery.value = ''; filterLevel.value = 'all'; filterRead.value = 'all' }
async function markRead(a: any) {
  const prev = a.read
  a.read = true
  try {
    await api.confirmAlert(a.id)
  } catch {
    // 离线模式下保持本地已读状态
  }
}
async function markAllRead() {
  alerts.value.forEach(a => a.read = true)
  try { await api.readAllAlerts() } catch { /* 离线模式 */ }
}

onMounted(() => { fetchAlerts() })
</script>

<style scoped>
.alerts-page {
  padding: 0 0 40px;
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

.btn { display: flex; align-items: center; gap: var(--sp-2); padding: 10px var(--sp-4); border-radius: var(--radius-md); font-size: var(--text-base); font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); border: none; }
.btn-secondary { background: var(--bg-raised); color: var(--text-primary); border: 1px solid var(--border); }
.btn-secondary:hover { background: var(--bg-overlay); border-color: var(--border-hover); }
.btn-icon { width: 16px; height: 16px; }

.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sp-5); margin-bottom: var(--sp-6); }
.stat-card {
  background: var(--bg-card);
  backdrop-filter: blur(var(--blur)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: var(--sp-5);
  position: relative;
  overflow: hidden;
  transition: all var(--duration-normal) var(--ease-out);
}
.stat-card:hover { transform: translateY(-2px); border-color: var(--border-hover); }
.stat-red { border-top: 2px solid var(--status-red); box-shadow: 0 -4px 20px rgba(255, 59, 92, 0.08); }
.stat-orange { border-top: 2px solid var(--status-orange); box-shadow: 0 -4px 20px rgba(255, 149, 0, 0.08); }
.stat-blue { border-top: 2px solid var(--neon-blue); box-shadow: 0 -4px 20px rgba(0, 212, 255, 0.08); }
.stat-purple { border-top: 2px solid var(--neon-purple); box-shadow: 0 -4px 20px rgba(185, 79, 255, 0.08); }
.stat-content { display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 1; }
.stat-label { font-size: var(--text-sm); color: var(--text-tertiary); margin-bottom: var(--sp-2); text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-family: var(--font-display); font-size: 28px; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
.stat-icon-wrapper { width: 48px; height: 48px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; }
.stat-icon-svg { width: 24px; height: 24px; }
.icon-red { background: rgba(255, 59, 92, 0.12); color: var(--status-red); box-shadow: 0 0 15px rgba(255, 59, 92, 0.15); }
.icon-orange { background: rgba(255, 149, 0, 0.12); color: var(--status-orange); box-shadow: 0 0 15px rgba(255, 149, 0, 0.15); }
.icon-blue { background: var(--accent-muted); color: var(--neon-blue); box-shadow: 0 0 15px rgba(0, 212, 255, 0.15); }
.icon-purple { background: rgba(185, 79, 255, 0.12); color: var(--neon-purple); box-shadow: 0 0 15px rgba(185, 79, 255, 0.15); }

.filter-bar { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-4) var(--sp-5); margin-bottom: var(--sp-5); background: var(--bg-card); backdrop-filter: blur(var(--blur-light)); -webkit-backdrop-filter: blur(var(--blur-light)); border-radius: var(--radius-lg); border: 1px solid var(--border); }
.search-box { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
.search-icon { position: absolute; left: 14px; color: var(--text-tertiary); width: 16px; height: 16px; z-index: 1; }
.search-input { width: 100%; height: 40px; padding: 0 36px 0 40px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: var(--text-base); outline: none; transition: all var(--duration-normal) var(--ease-out); }
.search-input:focus { border-color: var(--border-accent); background: var(--accent-muted); }
.search-input::placeholder { color: var(--text-disabled); }
.search-clear { position: absolute; right: 10px; background: none; border: none; color: var(--text-tertiary); cursor: pointer; padding: 4px; display: flex; }
.clear-icon { width: 14px; height: 14px; }

.card { background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--sp-5); display: flex; flex-direction: column; gap: var(--sp-2); }

.alert-item { display: flex; align-items: flex-start; gap: var(--sp-3); padding: var(--sp-4); background: var(--bg-raised); border: 1px solid transparent; border-radius: var(--radius-md); cursor: pointer; transition: all var(--duration-normal) var(--ease-out); }
.alert-item:hover { background: var(--bg-overlay); border-color: var(--border); }
.alert-item.unread { background: var(--bg-overlay); border-color: var(--border); }

.alert-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; }
.dot-critical { background: var(--status-red); box-shadow: 0 0 10px var(--status-red); animation: dotPulse 2s infinite; }
.dot-warning { background: var(--status-orange); box-shadow: 0 0 6px rgba(255, 149, 0, 0.3); }
.dot-info { background: var(--neon-blue); box-shadow: 0 0 6px rgba(0, 212, 255, 0.4); }

@keyframes dotPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.7; }
}

.alert-body { flex: 1; }
.alert-header { display: flex; align-items: center; gap: var(--sp-3); margin-bottom: var(--sp-2); }
.alert-source { font-size: var(--text-sm); color: var(--text-tertiary); font-weight: 500; }
.alert-time { font-size: 11px; color: var(--text-disabled); margin-left: auto; font-family: var(--font-mono); }
.alert-message { font-size: var(--text-base); color: var(--text-primary); line-height: 1.5; }

.badge { display: inline-flex; padding: var(--sp-1) var(--sp-3); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 500; }
.badge-red { background: rgba(255, 59, 92, 0.12); color: var(--status-red); }
.badge-yellow { background: rgba(255, 149, 0, 0.12); color: var(--status-orange); }
.badge-blue { background: var(--accent-muted); color: var(--neon-blue); }
.badge-green { background: rgba(0, 255, 136, 0.12); color: var(--status-green); }
.badge-purple { background: rgba(185, 79, 255, 0.12); color: var(--neon-purple); }
.badge-teal { background: rgba(0, 229, 176, 0.12); color: var(--status-teal); }
.badge-default { background: var(--bg-raised); color: var(--text-tertiary); }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px var(--sp-10);
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

.empty-icon {
  width: 80px;
  height: 80px;
  border-radius: var(--radius-xl);
  background: var(--accent-muted);
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--sp-6);
  box-shadow: 0 0 40px rgba(0, 212, 255, 0.1);
}

.empty-title {
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--sp-2) 0;
}

.empty-desc {
  font-size: var(--text-base);
  color: var(--text-tertiary);
  margin: 0;
}

.alert-actions { margin-top: var(--sp-2); display: flex; gap: var(--sp-2); }
.btn-ai { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; background: rgba(185, 79, 255, 0.1); color: var(--neon-purple); border: 1px solid rgba(185, 79, 255, 0.2); border-radius: var(--radius-sm); font-size: 12px; font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); }
.btn-ai:hover { background: rgba(185, 79, 255, 0.2); border-color: rgba(185, 79, 255, 0.4); }
.btn-ai:disabled { opacity: 0.7; cursor: wait; background: rgba(185, 79, 255, 0.15); border-color: rgba(185, 79, 255, 0.3); }
.btn-ai .btn-icon { width: 14px; height: 14px; }
.btn-deep { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; background: rgba(0, 212, 255, 0.1); color: var(--neon-blue); border: 1px solid rgba(0, 212, 255, 0.2); border-radius: var(--radius-sm); font-size: 12px; font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); }
.btn-deep:hover { background: rgba(0, 212, 255, 0.2); border-color: rgba(0, 212, 255, 0.4); }
.btn-deep:disabled { opacity: 0.7; cursor: wait; background: rgba(0, 212, 255, 0.15); border-color: rgba(0, 212, 255, 0.3); }
.btn-deep .btn-icon { width: 14px; height: 14px; }
.btn-spinner { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.2); border-top-color: currentColor; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.ai-result-card { margin: var(--sp-2) 0 var(--sp-2) var(--sp-8); background: var(--bg-card); border: 1px solid rgba(185, 79, 255, 0.2); border-left: 3px solid var(--neon-purple); border-radius: var(--radius-md); overflow: hidden; animation: anim-slide-up var(--duration-normal) var(--ease-out); }
.ai-result-header { display: flex; align-items: center; justify-content: space-between; padding: var(--sp-3) var(--sp-4); background: rgba(185, 79, 255, 0.05); border-bottom: 1px solid var(--border); }
.ai-result-title { font-size: 13px; font-weight: 600; color: var(--neon-purple); }
.ai-result-close { background: none; border: none; color: var(--text-tertiary); font-size: 18px; cursor: pointer; padding: 0 4px; line-height: 1; }
.ai-result-close:hover { color: var(--text-primary); }
.ai-result-body { padding: var(--sp-4); font-size: 13px; color: var(--text-primary); line-height: 1.7; }
.ai-result-body :deep(h1), .ai-result-body :deep(h2), .ai-result-body :deep(h3) { margin: var(--sp-3) 0 var(--sp-2); font-size: 14px; }
.ai-result-body :deep(ul), .ai-result-body :deep(ol) { padding-left: var(--sp-5); }
.ai-result-body :deep(code) { background: var(--bg-raised); padding: 2px 6px; border-radius: 3px; font-size: 12px; font-family: var(--font-mono); }
.ai-result-body :deep(table) { width: 100%; border-collapse: collapse; margin: var(--sp-2) 0; }
.ai-result-body :deep(th), .ai-result-body :deep(td) { padding: 6px 10px; border: 1px solid var(--border); text-align: left; font-size: 12px; }
.ai-result-body :deep(th) { background: var(--bg-raised); font-weight: 600; }

.deep-result-card { border-color: rgba(0, 212, 255, 0.2); border-left-color: var(--neon-blue); }
.deep-result-card .ai-result-title { color: var(--neon-blue); }

@media (max-width: 1024px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .filter-bar { flex-direction: column; } .search-box { width: 100%; } .stats-grid { grid-template-columns: 1fr; } }

.ai-summary-card { margin-bottom: 10px; background: var(--bg-card); border: 1px solid rgba(0,212,255,0.3); border-radius: var(--radius-md); padding: 20px; background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.02)); }
.ai-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.ai-card-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.ai-card-actions { display: flex; align-items: center; gap: 12px; }
.ai-cache-time { font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: #00d4ff; box-shadow: 0 0 8px #00d4ff; animation: ai-pulse-dot 2s ease-in-out infinite; }
@keyframes ai-pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.ai-alert-visual { display: flex; flex-direction: column; gap: 14px; }
.alert-summary-bar { display: flex; align-items: center; gap: 16px; padding: 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.alert-score-ring { position: relative; width: 56px; height: 56px; flex-shrink: 0; }
.score-svg { width: 56px; height: 56px; }
.score-num { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 17px; font-weight: 700; font-family: var(--font-display); }
.alert-summary-text { display: flex; flex-direction: column; gap: 4px; }
.threat-level-badge { display: inline-flex; padding: 2px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; width: fit-content; }
.threat-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.threat-orange { background: rgba(255,149,0,0.12); color: #ff9500; }
.threat-red { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.alert-summary-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

.alert-section { display: flex; flex-direction: column; gap: 6px; }
.alert-section-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.section-icon { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.pattern-icon { background: rgba(255,149,0,0.15); color: #ff9500; }
.concern-icon { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.rec-icon { background: rgba(0,212,255,0.15); color: #00d4ff; }

.alert-analysis-card { padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); transition: all 0.2s ease; }
.alert-analysis-card:hover { border-color: var(--border-hover); }
.alert-analysis-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.pattern-label { font-size: 13px; font-weight: 500; color: #00d4ff; }
.concern-source-tag { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.concern-count-tag { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 4px; background: rgba(255,59,92,0.12); color: #ff3b5c; }
.pattern-analysis-card { border-left: 3px solid #ff9500; }
.concern-analysis-card { border-left: 3px solid #ff3b5c; }
.alert-analysis-detail { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; line-height: 1.5; }
.alert-analysis-action { font-size: 12px; color: var(--text-tertiary); line-height: 1.5; }
.alert-analysis-action::before { content: '💡 '; }

.rec-tip { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.tip-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(0,212,255,0.12); color: #00d4ff; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.tip-text { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.ai-loading-wrap { display: flex; align-items: center; justify-content: center; padding: 24px; }
.ai-loading-text { color: var(--text-tertiary); font-size: 13px; }
.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: 8px; border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
</style>