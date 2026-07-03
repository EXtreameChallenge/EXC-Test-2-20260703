<template>
  <div class="orders-page">
    <PageHeader :title="t('alert.workOrder')" subtitle="管理车辆故障维修与保养工单">
      <template #actions>
        <button class="btn btn-primary" @click="showCreate = true"><Plus class="btn-icon" />新建工单</button>
      </template>
    </PageHeader>

    <div class="stats-grid anim-stagger-child">
      <div class="stat-card stat-blue">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">工单总数</div><div class="stat-value">{{ stats.total }}</div></div><div class="stat-icon-wrapper icon-blue"><Document class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-red">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">待处理</div><div class="stat-value">{{ stats.pending }}</div></div><div class="stat-icon-wrapper icon-red"><Warning class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">处理中</div><div class="stat-value">{{ stats.processing }}</div></div><div class="stat-icon-wrapper icon-orange"><SetUp class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('status.completed') }}</div><div class="stat-value">{{ stats.completed }}</div></div><div class="stat-icon-wrapper icon-green"><CircleCheck class="stat-icon-svg" /></div></div>
      </div>
    </div>

    <!-- AI 维修建议 -->
    <div class="ai-card anim-slide-up">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 维修建议</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiMaintTimestamp" class="ai-cache-time">上次更新：{{ aiMaintTimestamp }}</span>
          <el-button text size="small" @click="refreshAIMaintenance" :loading="aiMaintLoading">
            {{ aiMaintLoading ? 'AI 分析中...' : (aiMaintResult ? '刷新AI分析' : '获取AI分析') }}
          </el-button>
        </div>
      </div>
      <div v-if="aiMaintResult" class="ai-maint-visual">
        <div class="maint-summary-bar">
          <div class="maint-score-ring">
            <svg viewBox="0 0 60 60" class="score-svg">
              <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-raised)" stroke-width="4" />
              <circle cx="30" cy="30" r="26" fill="none" :stroke="getMaintScoreColor(aiMaintResult.maintenanceScore || 0)" stroke-width="4" stroke-linecap="round"
                :stroke-dasharray="(aiMaintResult.maintenanceScore || 0) * 1.64 + ' 164'" transform="rotate(-90 30 30)" />
            </svg>
            <span class="score-num" :style="{ color: getMaintScoreColor(aiMaintResult.maintenanceScore || 0) }">{{ aiMaintResult.maintenanceScore || '-' }}</span>
          </div>
          <div class="maint-summary-text">
            <span class="maint-summary-desc">{{ aiMaintResult.summary || '暂无总结' }}</span>
          </div>
        </div>
        <div v-if="aiMaintResult.urgentRepairs && aiMaintResult.urgentRepairs.length" class="maint-section">
          <div class="maint-section-title"><span class="section-icon urgent-icon">!</span>紧急维修</div>
          <div v-for="(u, i) in aiMaintResult.urgentRepairs" :key="'u'+i" class="maint-card urgent-card">
            <div class="maint-card-header">
              <span class="maint-order-tag">{{ u.order }}</span>
              <span class="maint-vehicle-tag">{{ u.vehicle }}</span>
            </div>
            <div class="maint-card-issue">{{ u.issue }}</div>
            <div class="maint-card-suggestion">{{ u.suggestion }}</div>
          </div>
        </div>
        <div v-if="aiMaintResult.maintenancePredictions && aiMaintResult.maintenancePredictions.length" class="maint-section">
          <div class="maint-section-title"><span class="section-icon predict-icon">W</span>预测性维护</div>
          <div v-for="(p, i) in aiMaintResult.maintenancePredictions" :key="'p'+i" class="maint-card predict-card">
            <div class="maint-card-header"><span class="maint-vehicle-tag">{{ p.vehicle }}</span></div>
            <div class="maint-card-issue">{{ p.reason }}</div>
            <div class="maint-card-suggestion">{{ p.suggestion }}</div>
          </div>
        </div>
        <div v-if="aiMaintResult.costOptimization && aiMaintResult.costOptimization.length" class="maint-section">
          <div class="maint-section-title"><span class="section-icon cost-icon">*</span>成本优化</div>
          <div v-for="(tip, i) in aiMaintResult.costOptimization" :key="'c'+i" class="cost-tip">
            <span class="tip-num">{{ i + 1 }}</span><span class="tip-text">{{ tip }}</span>
          </div>
        </div>
      </div>
      <div v-else-if="aiMaintLoading" class="ai-loading-wrap"><span class="ai-loading-text">正在分析维修工单数据...</span></div>
      <div v-else class="ai-empty-hint">
        <span>💡</span><span>点击右侧「获取AI分析」按钮，让 AI 为您提供维修建议</span>
      </div>
    </div>

    <div class="filter-bar anim-slide-up">
      <div class="search-box"><Search class="search-icon" /><input v-model="search" type="text" placeholder="搜索工单编号/车辆..." class="search-input" /><button v-if="search" class="search-clear" @click="search = ''"><Close class="clear-icon" /></button></div>
      <el-select v-model="filterStatus" style="width: 120px"><el-option label="全部状态" value="all" /><el-option label="待处理" value="pending" /><el-option label="处理中" value="processing" /><el-option :label="t('status.completed')" value="completed" /></el-select>
      <el-select v-model="filterLevel" style="width: 120px"><el-option label="全部级别" value="all" /><el-option :label="t('alert.critical')" value="critical" /><el-option label="一般" value="normal" /><el-option label="轻微" value="minor" /></el-select>
      <button class="btn btn-secondary" @click="reset">{{ t('common.reset') }}</button>
    </div>

    <div class="card">
      <table v-if="filtered.length > 0" class="data-table" role="table" aria-label="工单列表">
        <thead><tr><th style="width:90px">编号</th><th>工单标题</th><th style="width:80px">级别</th><th style="width:100px">状态</th><th style="width:80px">车辆</th><th style="width:80px">负责人</th><th style="width:140px">创建时间</th><th style="width:110px">操作</th></tr></thead>
        <tbody>
          <tr v-for="o in filtered" :key="o.id">
            <td class="td-id">{{ o.id }}</td>
            <td class="td-name">{{ o.title }}</td>
            <td><span class="badge" :class="sevBadgeClass(o.severity)">{{ sevText(o.severity) }}</span></td>
            <td><span class="badge status-badge" :class="stBadgeClass(o.status)"><span class="status-dot"></span>{{ stText(o.status) }}</span></td>
            <td class="td-secondary">{{ o.vehicle }}</td>
            <td class="td-secondary">{{ o.assignee }}</td>
            <td class="td-time">{{ o.createdAt }}</td>
            <td><div class="action-btns"><button class="action-btn view" @click="view(o)" title="查看"><View class="action-icon" /></button><button v-if="o.status === 'pending'" class="action-btn run" @click="process(o)" title="执行"><SetUp class="action-icon" /></button><button v-if="o.status === 'processing'" class="action-btn done" @click="complete(o)" title="完成"><CircleCheck class="action-icon" /></button></div></td>
          </tr>
        </tbody>
      </table>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <div class="empty-icon">
          <Document :size="48" />
        </div>
        <h3 class="empty-title">暂无维修工单</h3>
        <p class="empty-desc">创建新的维修工单，跟踪车辆维护进度</p>
        <button class="btn btn-primary empty-action" @click="showCreate = true">
          <Plus class="btn-icon" />新建工单
        </button>
      </div>
    </div>

    <el-dialog v-model="showCreate" title="新建维修工单" width="500px">
      <div class="dialog-form">
        <div class="form-item"><label class="form-label">工单标题</label><input v-model="createForm.title" type="text" placeholder="请输入工单标题" class="form-input" /></div>
        <div class="form-row"><div class="form-item"><label class="form-label">关联车辆</label><el-select v-model="createForm.vehicle" class="form-select" placeholder="选择车辆"><el-option v-for="v in vehicleStore.vehicleList" :key="v.id" :label="v.name" :value="v.id" /></el-select></div><div class="form-item"><label class="form-label">严重级别</label><el-select v-model="createForm.severity" class="form-select"><el-option :label="t('alert.critical')" value="critical" /><el-option label="一般" value="normal" /><el-option label="轻微" value="minor" /></el-select></div></div>
        <div class="form-item"><label class="form-label">问题描述</label><textarea v-model="createForm.desc" placeholder="请描述故障情况..." class="form-textarea" rows="3"></textarea></div>
      </div>
      <template #footer><el-button @click="showCreate = false">{{ t('common.cancel') }}</el-button><el-button type="primary" @click="create">创建</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Search, Close, View, SetUp, CircleCheck, Document, Warning } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as api from '../../api/index.js'
import { useVehicleStore } from '../../stores/vehicle'
import PageHeader from '../../components/layout/PageHeader.vue'
import { analyzeMaintenanceAdvice } from '../../api/glm'
import { useAIResult } from '../../composables/useAIResult'
import { t, locale } from '../../i18n'

const vehicleStore = useVehicleStore()
const aiResult = useAIResult('maintenance')
const aiMaintLoading = ref(false)
const aiMaintResult = ref<any>(null)
const aiMaintTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))

const _cachedMaintRaw = aiResult.getCachedResult()
if (_cachedMaintRaw) {
  try { aiMaintResult.value = JSON.parse(_cachedMaintRaw) } catch {}
}

function formatCacheTime(ts: number | null) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

function getMaintScoreColor(score: number) {
  if (score >= 80) return '#00ff88'
  if (score >= 60) return '#ffab40'
  return '#ff3b5c'
}

async function refreshAIMaintenance() {
  aiMaintLoading.value = true
  try {
    if (orders.value.length === 0) { ElMessage.info('暂无工单数据'); return }
    const result = await analyzeMaintenanceAdvice(orders.value, vehicleStore.vehicleList)
    if (result) {
      aiMaintResult.value = result
      aiResult.setCachedResult(JSON.stringify(result))
      aiMaintTimestamp.value = formatCacheTime(Date.now())
      ElMessage.success('AI 维修建议已生成')
    }
  } catch (e: any) {
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API'))
  } finally {
    aiMaintLoading.value = false
  }
}

const search = ref('')

const filterStatus = ref('all')
const filterLevel = ref('all')
const showCreate = ref(false)
const createForm = ref({ title: '', vehicle: '', severity: 'normal', desc: '' })
const orders = ref<any[]>([])

const stats = computed(() => ({ total: orders.value.length, pending: orders.value.filter(o => o.status === 'pending').length, processing: orders.value.filter(o => o.status === 'processing').length, completed: orders.value.filter(o => o.status === 'completed').length }))

const filtered = computed(() => {
  let r = orders.value
  if (search.value) { const q = search.value.toLowerCase(); r = r.filter(o => o.id.toLowerCase().includes(q) || o.title.toLowerCase().includes(q)) }
  if (filterStatus.value !== 'all') r = r.filter(o => o.status === filterStatus.value)
  if (filterLevel.value !== 'all') r = r.filter(o => o.severity === filterLevel.value)
  return r
})

async function fetchOrders() {
  try {
    const res = await api.getWorkOrders({ page: 1, size: 50 })
    const list = res.data?.data?.list || res.data?.data?.records || res.data?.records || []
    if (Array.isArray(list) && list.length > 0) {
      orders.value = list.map((o: any) => ({
        id: o.id || o.workOrderId,
        title: o.title || o.description || '',
        severity: o.priority === 'urgent' || o.priority === 'high' ? 'critical' : o.priority === 'medium' ? 'normal' : 'minor',
        status: o.status === 'in_progress' ? 'processing' : o.status === 'done' || o.status === 'completed' ? 'completed' : 'pending',
        vehicle: o.vehicleId || '-',
        assignee: o.assignee || '-',
        createdAt: o.createdAt ? new Date(o.createdAt).toLocaleString('zh-CN') : ''
      }))
    }
  } catch (e: any) {
    console.error('Failed to fetch work orders:', e.message)
  }
}

function sevText(s: string) { return { critical: '严重', normal: '一般', minor: '轻微' }[s] }
function sevBadgeClass(s: string) { return { critical: 'badge-red', normal: 'badge-yellow', minor: 'badge-blue' }[s] || 'badge-default' }
function stText(s: string) { return { pending: '待处理', processing: '处理中', completed: '已完成' }[s] }
function stBadgeClass(s: string) { return { pending: 'badge-red', processing: 'badge-yellow', completed: 'badge-green' }[s] || 'badge-default' }
function reset() { search.value = ''; filterStatus.value = 'all'; filterLevel.value = 'all' }
function view(o: any) { ElMessage.info(`查看工单: ${o.title}`) }
async function process(o: any) {
  const prev = o.status
  o.status = 'processing'
  try { await api.startWorkOrder(o.id); ElMessage.success('工单已开始处理') } catch(e: any) { o.status = prev; ElMessage.error('操作失败: ' + (e.response?.data?.message || e.message || '未知错误')) }
}
async function complete(o: any) {
  const prev = o.status
  o.status = 'completed'
  try { await api.completeWorkOrder(o.id); ElMessage.success('工单已完成') } catch(e: any) { o.status = prev; ElMessage.error('操作失败: ' + (e.response?.data?.message || e.message || '未知错误')) }
}
async function create() {
  if (!createForm.value.title) { ElMessage.warning('请填写工单标题'); return }
  try {
    const id = `WO-${String(Date.now()).slice(-6)}`
    await api.createWorkOrder({ id, title: createForm.value.title, vehicleId: createForm.value.vehicle, priority: createForm.value.severity === 'critical' ? 'high' : 'medium', description: createForm.value.desc })
    showCreate.value = false; createForm.value = { title: '', vehicle: '', severity: 'normal', desc: '' }; ElMessage.success('工单已创建'); await fetchOrders()
  } catch(e: any) { ElMessage.error('创建失败: ' + (e.response?.data?.message || e.message || '未知错误')) }
}

onMounted(() => { fetchOrders() })
</script>

<style scoped>
.orders-page {
  padding: 0 0 40px;
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

.btn { display: flex; align-items: center; gap: var(--sp-2); padding: 10px var(--sp-4); border-radius: var(--radius-md); font-size: var(--text-base); font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); border: none; }
.btn-primary { background: var(--accent); color: white; box-shadow: 0 4px 16px rgba(0, 212, 255, 0.3); }
.btn-primary:hover { background: var(--accent-hover); box-shadow: 0 6px 20px rgba(0, 212, 255, 0.4); }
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
.stat-blue { border-top: 2px solid var(--neon-blue); box-shadow: 0 -4px 20px rgba(0, 212, 255, 0.08); }
.stat-red { border-top: 2px solid var(--status-red); box-shadow: 0 -4px 20px rgba(255, 59, 92, 0.08); }
.stat-orange { border-top: 2px solid var(--status-orange); box-shadow: 0 -4px 20px rgba(255, 149, 0, 0.08); }
.stat-green { border-top: 2px solid var(--status-green); box-shadow: 0 -4px 20px rgba(0, 255, 136, 0.08); }
.stat-content { display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 1; }
.stat-label { font-size: var(--text-sm); color: var(--text-tertiary); margin-bottom: var(--sp-2); text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-family: var(--font-display); font-size: 28px; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
.stat-icon-wrapper { width: 48px; height: 48px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; }
.stat-icon-svg { width: 24px; height: 24px; }
.icon-blue { background: var(--accent-muted); color: var(--neon-blue); box-shadow: 0 0 15px rgba(0, 212, 255, 0.15); }
.icon-red { background: rgba(255, 59, 92, 0.12); color: var(--status-red); box-shadow: 0 0 15px rgba(255, 59, 92, 0.15); }
.icon-orange { background: rgba(255, 149, 0, 0.12); color: var(--status-orange); box-shadow: 0 0 15px rgba(255, 149, 0, 0.15); }
.icon-green { background: rgba(0, 255, 136, 0.1); color: var(--status-green); box-shadow: 0 0 15px rgba(0, 255, 136, 0.15); }

.filter-bar { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-4) var(--sp-5); margin-bottom: var(--sp-5); background: var(--bg-card); backdrop-filter: blur(var(--blur-light)); -webkit-backdrop-filter: blur(var(--blur-light)); border-radius: var(--radius-lg); border: 1px solid var(--border); }
.search-box { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
.search-icon { position: absolute; left: 14px; color: var(--text-tertiary); width: 16px; height: 16px; z-index: 1; }
.search-input { width: 100%; height: 40px; padding: 0 36px 0 40px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: var(--text-base); outline: none; transition: all var(--duration-normal) var(--ease-out); }
.search-input:focus { border-color: var(--border-accent); background: var(--accent-muted); }
.search-input::placeholder { color: var(--text-disabled); }
.search-clear { position: absolute; right: 10px; background: none; border: none; color: var(--text-tertiary); cursor: pointer; padding: 4px; display: flex; }
.clear-icon { width: 14px; height: 14px; }

.card { background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--sp-5); overflow-x: auto; }

.data-table { width: 100%; border-collapse: collapse; }
.data-table th { padding: var(--sp-3) var(--sp-4); text-align: left; font-size: var(--text-sm); font-weight: 600; color: var(--text-tertiary); background: var(--bg-raised); border-bottom: 1px solid var(--border); white-space: nowrap; text-transform: uppercase; letter-spacing: 0.5px; }
.data-table td { padding: var(--sp-4); font-size: var(--text-base); color: var(--text-primary); border-bottom: 1px solid var(--bg-raised); }
.data-table tbody tr { transition: background var(--duration-fast) ease; }
.data-table tbody tr:hover { background: var(--bg-overlay); }
.td-id { font-family: var(--font-mono); font-size: var(--text-sm); color: var(--text-tertiary); }
.td-name { font-weight: 500; }
.td-secondary { color: var(--text-tertiary); }
.td-time { color: var(--text-disabled); font-size: var(--text-sm); font-family: var(--font-mono); }

.badge { display: inline-flex; padding: var(--sp-1) var(--sp-3); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 500; }
.badge-red { background: rgba(255, 59, 92, 0.12); color: var(--status-red); }
.badge-yellow { background: rgba(255, 149, 0, 0.12); color: var(--status-orange); }
.badge-blue { background: var(--accent-muted); color: var(--neon-blue); }
.badge-green { background: rgba(0, 255, 136, 0.12); color: var(--status-green); }
.badge-purple { background: rgba(185, 79, 255, 0.12); color: var(--neon-purple); }
.badge-teal { background: rgba(0, 229, 176, 0.12); color: var(--status-teal); }
.badge-pink { background: rgba(255, 0, 110, 0.12); color: var(--neon-pink); }
.badge-default { background: var(--bg-raised); color: var(--text-tertiary); }

.status-badge { align-items: center; gap: var(--sp-2); }
.status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
.badge-red .status-dot { background: var(--status-red); box-shadow: 0 0 6px var(--status-red); }
.badge-yellow .status-dot { background: var(--status-orange); box-shadow: 0 0 6px var(--status-orange); }
.badge-green .status-dot { background: var(--status-green); box-shadow: 0 0 6px var(--status-green); }
.badge-blue .status-dot { background: var(--neon-blue); box-shadow: 0 0 6px var(--neon-blue); }
.badge-purple .status-dot { background: var(--neon-purple); box-shadow: 0 0 6px var(--neon-purple); }
.badge-teal .status-dot { background: var(--status-teal); box-shadow: 0 0 6px var(--status-teal); }

.action-btns { display: flex; gap: 4px; }
.action-btn { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: none; background: var(--bg-raised); border-radius: var(--radius-sm); cursor: pointer; transition: all var(--duration-fast) ease; color: var(--text-tertiary); }
.action-icon { width: 16px; height: 16px; }
.action-btn:hover { background: var(--bg-overlay); color: var(--text-primary); }
.action-btn.view:hover { color: var(--neon-blue); box-shadow: 0 0 8px rgba(0, 212, 255, 0.3); }
.action-btn.run:hover { color: var(--status-orange); box-shadow: 0 0 8px rgba(255, 149, 0, 0.3); }
.action-btn.done:hover { color: var(--status-green); box-shadow: 0 0 8px rgba(0, 255, 136, 0.3); }

.dialog-form { display: flex; flex-direction: column; gap: var(--sp-4); }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); }
.form-item { display: flex; flex-direction: column; gap: var(--sp-2); }
.form-label { font-size: var(--text-sm); color: var(--text-tertiary); font-weight: 500; }
.form-input { height: 42px; padding: 0 14px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: var(--text-base); outline: none; transition: all var(--duration-normal) var(--ease-out); }
.form-input:focus { border-color: var(--border-accent); background: var(--accent-muted); }
.form-input::placeholder { color: var(--text-disabled); }
.form-textarea { padding: var(--sp-3) 14px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: var(--text-base); outline: none; resize: vertical; font-family: inherit; }
.form-textarea:focus { border-color: var(--border-accent); }
.form-textarea::placeholder { color: var(--text-disabled); }
.form-select { width: 100%; }

@media (max-width: 1024px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .filter-bar { flex-direction: column; } .search-box { width: 100%; } .stats-grid { grid-template-columns: 1fr; } }

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px var(--sp-10);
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
  margin: 0 0 var(--sp-6) 0;
}

.ai-card { margin-bottom: 10px; background: var(--bg-card); border: 1px solid rgba(0,212,255,0.3); border-radius: var(--radius-md); padding: 20px; background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.02)); }
.ai-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.ai-card-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.ai-card-actions { display: flex; align-items: center; gap: 12px; }
.ai-cache-time { font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: #00d4ff; box-shadow: 0 0 8px #00d4ff; animation: ai-pulse 2s ease-in-out infinite; }
@keyframes ai-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.ai-maint-visual { display: flex; flex-direction: column; gap: 14px; }
.maint-summary-bar { display: flex; align-items: center; gap: 16px; padding: 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.maint-score-ring { position: relative; width: 56px; height: 56px; flex-shrink: 0; }
.score-svg { width: 56px; height: 56px; }
.score-num { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 17px; font-weight: 700; font-family: var(--font-display); }
.maint-summary-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

.maint-section { display: flex; flex-direction: column; gap: 6px; }
.maint-section-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.section-icon { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.urgent-icon { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.predict-icon { background: rgba(255,149,0,0.15); color: #ff9500; }
.cost-icon { background: rgba(0,212,255,0.15); color: #00d4ff; }

.maint-card { padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); transition: all 0.2s ease; }
.maint-card:hover { border-color: var(--border-hover); }
.maint-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.maint-order-tag { font-size: 12px; font-weight: 600; color: var(--text-primary); font-family: var(--font-mono); }
.maint-vehicle-tag { font-size: 11px; font-weight: 500; padding: 1px 8px; border-radius: 4px; background: rgba(0,212,255,0.12); color: #00d4ff; }
.urgent-card { border-left: 3px solid #ff3b5c; }
.predict-card { border-left: 3px solid #ff9500; }
.maint-card-issue { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; line-height: 1.5; }
.maint-card-suggestion { font-size: 12px; color: var(--text-tertiary); line-height: 1.5; }
.maint-card-suggestion::before { content: '💡 '; }

.cost-tip { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.tip-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(0,212,255,0.12); color: #00d4ff; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.tip-text { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.ai-loading-wrap { display: flex; align-items: center; justify-content: center; padding: 24px; }
.ai-loading-text { color: var(--text-tertiary); font-size: 13px; }
.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: 8px; border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
</style>