<template>
  <div class="scene-page">
    <PageHeader :title="t('nav.scene')" subtitle="管理地理围栏与区域监控">
      <template #actions>
        <button class="btn btn-secondary" @click="showViolations = true"><Warning class="btn-icon" />违规记录</button>
        <button class="btn btn-primary" @click="openCreateDialog"><Plus class="btn-icon" />新建围栏</button>
      </template>
    </PageHeader>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">围栏总数</div><div class="stat-value">{{ geofences.length }}</div></div><div class="stat-icon-wrapper icon-blue"><MapLocation class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-teal">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">启用中</div><div class="stat-value">{{ enabledCount }}</div></div><div class="stat-icon-wrapper icon-teal"><CircleCheck class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">多边形</div><div class="stat-value">{{ polygonCount }}</div></div><div class="stat-icon-wrapper icon-purple"><MapLocation class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">违规记录</div><div class="stat-value">{{ violations.length }}</div></div><div class="stat-icon-wrapper icon-orange"><Warning class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-red">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">今日违规</div><div class="stat-value">{{ todayViolations }}</div></div><div class="stat-icon-wrapper icon-red"><CircleClose class="stat-icon-svg" /></div></div>
      </div>
    </div>

    <!-- AI 围栏安全分析 -->
    <div class="ai-card anim-slide-up">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 围栏安全分析</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiAnalysisTimestamp" class="ai-cache-time">上次更新：{{ aiAnalysisTimestamp }}</span>
          <el-button text size="small" @click="refreshAIAnalysis" :loading="aiAnalysisLoading">
            {{ aiAnalysisLoading ? 'AI 分析中...' : (aiAnalysisResult ? '刷新AI分析' : '获取AI分析') }}
          </el-button>
        </div>
      </div>
      <!-- 结构化AI分析结果 -->
      <div v-if="aiAnalysisResult" class="ai-fence-visual">
        <!-- 安全评分栏 -->
        <div class="fence-summary-bar">
          <div class="fence-score-ring">
            <svg viewBox="0 0 60 60" class="score-svg">
              <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-raised)" stroke-width="4" />
              <circle cx="30" cy="30" r="26" fill="none" :stroke="getSafetyColor(aiAnalysisResult.safetyScore || 0)" stroke-width="4" stroke-linecap="round"
                :stroke-dasharray="(aiAnalysisResult.safetyScore || 0) * 1.64 + ' 164'" transform="rotate(-90 30 30)" />
            </svg>
            <span class="score-num" :style="{ color: getSafetyColor(aiAnalysisResult.safetyScore || 0) }">{{ aiAnalysisResult.safetyScore || '-' }}</span>
          </div>
          <div class="fence-summary-text">
            <span class="safety-level-badge" :class="getSafetyLevelClass(aiAnalysisResult.safetyLevel)">{{ aiAnalysisResult.safetyLevel || '未知' }}</span>
            <span class="fence-summary-desc">{{ aiAnalysisResult.summary || '暂无总结' }}</span>
          </div>
        </div>
        <!-- 问题围栏 -->
        <div v-if="aiAnalysisResult.problemFences && aiAnalysisResult.problemFences.length" class="fence-section">
          <div class="fence-section-title"><span class="section-icon fence-risk-icon">!</span>问题围栏</div>
          <div v-for="(f, i) in aiAnalysisResult.problemFences" :key="'f'+i" class="fence-card problem-fence-card">
            <div class="fence-card-header">
              <span class="fence-name-tag">{{ f.fence }}</span>
            </div>
            <div class="fence-card-issue">{{ f.issue }}</div>
            <div class="fence-card-suggestion">{{ f.suggestion }}</div>
          </div>
        </div>
        <!-- 违规模式 -->
        <div v-if="aiAnalysisResult.violationPatterns && aiAnalysisResult.violationPatterns.length" class="fence-section">
          <div class="fence-section-title"><span class="section-icon pattern-icon">~</span>违规规律</div>
          <div v-for="(p, i) in aiAnalysisResult.violationPatterns" :key="'p'+i" class="fence-card pattern-card">
            <div class="fence-card-header">
              <span class="pattern-label">{{ p.pattern }}</span>
            </div>
            <div class="fence-card-detail">{{ p.detail }}</div>
            <div class="fence-card-suggestion">{{ p.suggestion }}</div>
          </div>
        </div>
        <!-- 高风险车辆 -->
        <div v-if="aiAnalysisResult.riskVehicles && aiAnalysisResult.riskVehicles.length" class="fence-section">
          <div class="fence-section-title"><span class="section-icon vehicle-risk-icon">V</span>高风险车辆</div>
          <div v-for="(rv, i) in aiAnalysisResult.riskVehicles" :key="'rv'+i" class="fence-card risk-vehicle-card">
            <div class="fence-card-header">
              <span class="fence-name-tag">{{ rv.vehicle }}</span>
              <span class="violation-count">{{ rv.violations }} 次违规</span>
            </div>
            <div class="fence-card-suggestion">{{ rv.suggestion }}</div>
          </div>
        </div>
        <!-- 优化建议 -->
        <div v-if="aiAnalysisResult.optimizationTips && aiAnalysisResult.optimizationTips.length" class="fence-section">
          <div class="fence-section-title"><span class="section-icon opt-icon">*</span>优化建议</div>
          <div v-for="(tip, i) in aiAnalysisResult.optimizationTips" :key="'o'+i" class="opt-tip">
            <span class="opt-num">{{ i + 1 }}</span>
            <span class="opt-text">{{ tip }}</span>
          </div>
        </div>
      </div>
      <!-- 加载中 -->
      <div v-else-if="aiAnalysisLoading" class="ai-suggestions">
        <div class="ai-loading">正在分析围栏安全数据...</div>
      </div>
      <!-- 无缓存，提示用户点击刷新 -->
      <div v-else class="ai-empty-hint">
        <span>💡</span>
        <span>点击右侧「获取AI分析」按钮，让 AI 为您分析围栏安全状况</span>
      </div>
    </div>

    <!-- 搜索筛选 -->
    <div class="filter-bar">
      <div class="search-box"><Search class="search-icon" /><input v-model="searchQuery" type="text" placeholder="搜索围栏名称..." class="search-input" /><button v-if="searchQuery" class="search-clear" @click="searchQuery = ''"><Close class="clear-icon" /></button></div>
      <el-select v-model="filterType" style="width: 120px"><el-option label="全部类型" value="all" /><el-option label="圆形" value="circle" /><el-option label="多边形" value="polygon" /></el-select>
      <el-select v-model="filterEnabled" style="width: 120px"><el-option label="全部状态" value="all" /><el-option label="启用" value="enabled" /><el-option label="禁用" value="disabled" /></el-select>
      <button class="btn btn-secondary" @click="resetFilters">{{ t('common.reset') }}</button>
    </div>

    <!-- 围栏表格 -->
    <div class="card">
      <div v-if="loading" class="loading-state">加载中...</div>
      <div v-else-if="filteredGeofences.length === 0" class="empty-state">
        <div class="empty-icon-wrap"><MapLocation :size="48" /></div>
        <h3 class="empty-title">{{ searchQuery || filterType !== 'all' || filterEnabled !== 'all' ? '没有匹配的围栏' : '暂无地理围栏' }}</h3>
        <p class="empty-desc">{{ searchQuery || filterType !== 'all' || filterEnabled !== 'all' ? '请调整搜索条件' : '创建地理围栏，限定车辆活动区域' }}</p>
        <button v-if="!searchQuery && filterType === 'all' && filterEnabled === 'all'" class="btn btn-primary" @click="openCreateDialog"><Plus class="btn-icon" />新建围栏</button>
      </div>
      <el-table v-else :data="filteredGeofences" stripe style="width: 100%" :header-cell-style="{ background: 'var(--bg-raised)', color: 'var(--text-secondary)' }">
        <el-table-column prop="name" label="围栏名称" min-width="140">
          <template #default="{ row }"><span class="td-name">{{ row.name || '未命名围栏' }}</span></template>
        </el-table-column>
        <el-table-column label="类型" width="90">
          <template #default="{ row }"><span class="badge" :class="row.type === 'circle' ? 'badge-blue' : 'badge-purple'">{{ row.type === 'circle' ? '圆形' : '多边形' }}</span></template>
        </el-table-column>
        <el-table-column label="中心坐标" width="170">
          <template #default="{ row }"><span class="td-mono">{{ row.lat && row.lng ? `${row.lat.toFixed(4)}, ${row.lng.toFixed(4)}` : '-' }}</span></template>
        </el-table-column>
        <el-table-column label="半径" width="100">
          <template #default="{ row }"><span class="td-secondary">{{ row.radius ? row.radius + '米' : '-' }}</span></template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="160" show-overflow-tooltip>
          <template #default="{ row }"><span class="td-secondary">{{ row.description || '-' }}</span></template>
        </el-table-column>
        <el-table-column :label="t('task.status')" width="90">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" @change="handleToggle(row)" size="small" />
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" :label="t('settings.createdAt')" width="160">
          <template #default="{ row }"><span class="td-time">{{ row.createdAt }}</span></template>
        </el-table-column>
        <el-table-column :label="t('common.action')" width="100" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <button class="action-btn edit" @click="openEditDialog(row)" title="编辑"><Edit class="action-icon" /></button>
              <button class="action-btn delete" @click="handleDelete(row.id)" title="删除"><Delete class="action-icon" /></button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新建围栏对话框 -->
    <el-dialog v-model="showCreate" title="新建地理围栏" width="500px" :close-on-click-modal="false">
      <el-form :model="createForm" label-position="top">
        <el-form-item label="围栏名称"><el-input v-model="createForm.name" placeholder="请输入围栏名称" /></el-form-item>
        <el-form-item label="围栏类型"><el-select v-model="createForm.type" style="width:100%"><el-option label="圆形" value="circle" /><el-option label="多边形" value="polygon" /></el-select></el-form-item>
        <template v-if="createForm.type === 'circle'">
          <div class="form-row">
            <el-form-item label="中心纬度" class="flex-1"><el-input-number v-model="createForm.lat" :min="-90" :max="90" :step="0.0001" :precision="4" style="width:100%" /></el-form-item>
            <el-form-item label="中心经度" class="flex-1"><el-input-number v-model="createForm.lng" :min="-180" :max="180" :step="0.0001" :precision="4" style="width:100%" /></el-form-item>
          </div>
          <el-form-item label="半径(米)"><el-input-number v-model="createForm.radius" :min="50" :max="50000" :step="100" style="width:100%" /></el-form-item>
        </template>
        <el-form-item label="描述"><el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="围栏用途描述（选填）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">创建围栏</el-button>
      </template>
    </el-dialog>

    <!-- 编辑围栏对话框 -->
    <el-dialog v-model="showEdit" title="编辑地理围栏" width="500px" :close-on-click-modal="false">
      <el-form :model="editForm" label-position="top">
        <el-form-item label="围栏名称"><el-input v-model="editForm.name" placeholder="请输入围栏名称" /></el-form-item>
        <el-form-item label="围栏类型"><el-select v-model="editForm.type" style="width:100%"><el-option label="圆形" value="circle" /><el-option label="多边形" value="polygon" /></el-select></el-form-item>
        <template v-if="editForm.type === 'circle'">
          <div class="form-row">
            <el-form-item label="中心纬度" class="flex-1"><el-input-number v-model="editForm.lat" :min="-90" :max="90" :step="0.0001" :precision="4" style="width:100%" /></el-form-item>
            <el-form-item label="中心经度" class="flex-1"><el-input-number v-model="editForm.lng" :min="-180" :max="180" :step="0.0001" :precision="4" style="width:100%" /></el-form-item>
          </div>
          <el-form-item label="半径(米)"><el-input-number v-model="editForm.radius" :min="50" :max="50000" :step="100" style="width:100%" /></el-form-item>
        </template>
        <el-form-item label="描述"><el-input v-model="editForm.description" type="textarea" :rows="2" placeholder="围栏用途描述（选填）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEdit = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" :loading="submitting" @click="handleEdit">保存修改</el-button>
      </template>
    </el-dialog>

    <!-- 违规记录对话框 -->
    <el-dialog v-model="showViolations" title="围栏违规记录" width="700px">
      <div v-if="violations.length === 0" class="violations-empty">暂无违规记录</div>
      <el-table v-else :data="violations" stripe style="width: 100%" :header-cell-style="{ background: 'var(--bg-raised)', color: 'var(--text-secondary)' }">
        <el-table-column label="围栏" min-width="100"><template #default="{ row }">{{ row.geofenceName || row.geofenceId || '-' }}</template></el-table-column>
        <el-table-column label="车辆" min-width="100"><template #default="{ row }">{{ row.vehicleName || row.vehicleId || '-' }}</template></el-table-column>
        <el-table-column label="违规类型" width="100"><template #default="{ row }"><span class="badge badge-red">{{ row.type === 'exit' ? '越界' : row.type === 'enter' ? '进入禁区' : row.type || '违规' }}</span></template></el-table-column>
        <el-table-column label="时间" width="160"><template #default="{ row }"><span class="td-time">{{ row.time || row.createdAt || '-' }}</span></template></el-table-column>
        <el-table-column :label="t('task.status')" width="90"><template #default="{ row }"><span class="badge" :class="row.resolved ? 'badge-green' : 'badge-yellow'">{{ row.resolved ? '已处理' : '待处理' }}</span></template></el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { Plus, Search, Close, Edit, Delete, Warning, MapLocation, CircleCheck, CircleClose } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getGeofences, createGeofence, deleteGeofence, updateGeofence, toggleGeofence, getGeofenceViolations } from '../../api/index.js'
import { analyzeGeoFencesStructured } from '../../api/glm'
import PageHeader from '../../components/layout/PageHeader.vue'
import { useAIResult } from '../../composables/useAIResult'
import { t, locale } from '../../i18n'

const aiResult = useAIResult('scene')
const geofences = ref([])

const violations = ref([])
const loading = ref(true)
const submitting = ref(false)
const searchQuery = ref('')
const filterType = ref('all')
const filterEnabled = ref('all')
const showCreate = ref(false)
const showEdit = ref(false)
const showViolations = ref(false)
const editingId = ref(null)
const createForm = reactive({ name: '', type: 'circle', lat: 35.955, lng: 120.120, radius: 1000, description: '' })
const editForm = reactive({ name: '', type: 'circle', lat: 35.955, lng: 120.120, radius: 1000, description: '' })

// ===== AI 围栏安全分析（基于真实围栏配置和违规记录，结构化JSON） =====
const aiAnalysisLoading = ref(false)
const aiAnalysisResult = ref(null)
const aiAnalysisTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))

// 从缓存恢复
const _cachedSceneRaw = aiResult.getCachedResult()
if (_cachedSceneRaw) {
  try { aiAnalysisResult.value = JSON.parse(_cachedSceneRaw) } catch {}
}

function formatCacheTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

const enabledCount = computed(() => geofences.value.filter(g => g.enabled).length)

function getSafetyColor(score) {
  if (score >= 80) return '#00ff88'
  if (score >= 60) return '#ffab40'
  return '#ff3b5c'
}

function getSafetyLevelClass(level) {
  if (level === '优秀' || level === '良好') return 'safety-green'
  if (level === '中等') return 'safety-orange'
  return 'safety-red'
}

async function refreshAIAnalysis() {
  aiAnalysisLoading.value = true
  try {
    const result = await analyzeGeoFencesStructured(geofences.value, violations.value)
    if (result) {
      aiAnalysisResult.value = result
      aiResult.setCachedResult(JSON.stringify(result))
      aiAnalysisTimestamp.value = formatCacheTime(Date.now())
      ElMessage.success('AI围栏分析已生成')
    }
  } catch (e) {
    console.error('[SceneList] AI 围栏分析失败:', e)
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API 连接'))
  } finally {
    aiAnalysisLoading.value = false
  }
}

const polygonCount = computed(() => geofences.value.filter(g => g.type === 'polygon').length)
const todayViolations = computed(() => {
  const today = new Date().toISOString().slice(0, 10)
  return violations.value.filter(v => (v.time || v.createdAt || '').startsWith(today)).length
})

const filteredGeofences = computed(() => {
  let r = geofences.value
  if (searchQuery.value) { const q = searchQuery.value.toLowerCase(); r = r.filter(g => (g.name || '').toLowerCase().includes(q)) }
  if (filterType.value !== 'all') r = r.filter(g => g.type === filterType.value)
  if (filterEnabled.value !== 'all') r = r.filter(g => filterEnabled.value === 'enabled' ? g.enabled : !g.enabled)
  return r
})

function resetFilters() { searchQuery.value = ''; filterType.value = 'all'; filterEnabled.value = 'all' }

async function loadGeofences() {
  loading.value = true
  try {
    const res = await getGeofences()
    const data = res.data?.data || res.data || []
    geofences.value = (Array.isArray(data) ? data : []).map(g => {
      let lat = null, lng = null, radius = null
      try {
        const b = typeof g.boundary === 'string' ? JSON.parse(g.boundary) : g.boundary
        if (b) { lat = b.lat ?? null; lng = b.lng ?? null; radius = b.radius ?? null }
      } catch {}
      return {
        ...g,
        enabled: g.status === 1 || g.status === undefined,
        lat, lng, radius,
        description: g.rules || '',
        createdAt: g.createdAt ? new Date(g.createdAt).toLocaleString('zh-CN') : ''
      }
    })
  } catch { geofences.value = [] } finally { loading.value = false }
}

async function loadViolations() {
  try {
    const res = await getGeofenceViolations()
    const data = res.data?.data || res.data || []
    violations.value = Array.isArray(data) ? data : []
  } catch { violations.value = [] }
}

function openCreateDialog() {
  createForm.name = ''; createForm.type = 'circle'; createForm.lat = 35.955; createForm.lng = 120.120; createForm.radius = 1000; createForm.description = ''
  showCreate.value = true
}

function openEditDialog(gf) {
  editingId.value = gf.id
  editForm.name = gf.name || ''; editForm.type = gf.type || 'circle'; editForm.lat = gf.lat || 35.955; editForm.lng = gf.lng || 120.120; editForm.radius = gf.radius || 1000; editForm.description = gf.description || ''
  showEdit.value = true
}

async function handleCreate() {
  if (!createForm.name) { ElMessage.warning('请填写围栏名称'); return }
  if (createForm.type === 'circle' && (!createForm.lat || !createForm.lng)) { ElMessage.warning('请设置围栏坐标'); return }
  submitting.value = true
  try {
    await createGeofence({ name: createForm.name, type: createForm.type, boundary: JSON.stringify({ lat: createForm.lat, lng: createForm.lng, radius: createForm.radius }), rules: createForm.description, status: 1 })
    showCreate.value = false; ElMessage.success('围栏创建成功'); await loadGeofences()
  } catch (e) { ElMessage.error('创建围栏失败: ' + (e.response?.data?.message || e.message || '')) } finally { submitting.value = false }
}

async function handleEdit() {
  if (!editForm.name) { ElMessage.warning('请填写围栏名称'); return }
  submitting.value = true
  try {
    await updateGeofence(editingId.value, { name: editForm.name, type: editForm.type, boundary: JSON.stringify({ lat: editForm.lat, lng: editForm.lng, radius: editForm.radius }), rules: editForm.description, status: 1 })
    showEdit.value = false; ElMessage.success('围栏更新成功'); await loadGeofences()
  } catch (e) { ElMessage.error('更新围栏失败: ' + (e.response?.data?.message || e.message || '')) } finally { submitting.value = false }
}

async function handleToggle(gf) {
  const newStatus = gf.enabled ? 1 : 0
  try {
    await updateGeofence(gf.id, { name: gf.name, type: gf.type, boundary: gf.boundary || '', rules: gf.rules || '', status: newStatus })
    ElMessage.success(gf.enabled ? '围栏已启用' : '围栏已禁用')
  } catch { gf.enabled = !gf.enabled; ElMessage.error('操作失败') }
}

async function handleDelete(id) {
  try {
    await ElMessageBox.confirm('确定删除该地理围栏吗？', '删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    await deleteGeofence(id); ElMessage.success('围栏已删除'); await loadGeofences()
  } catch (e) { if (e !== 'cancel' && e?.message !== 'cancel') ElMessage.error('删除围栏失败') }
}

onMounted(async () => { await Promise.all([loadGeofences(), loadViolations()]) })
</script>

<style scoped>
.scene-page { padding: 0 0 40px; animation: anim-fade-in var(--duration-slow) var(--ease-out); }

.btn { display: flex; align-items: center; gap: var(--sp-2); padding: 10px var(--sp-4); border-radius: var(--radius-md); font-size: var(--text-base); font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); border: none; }
.btn-primary { background: var(--accent); color: white; box-shadow: 0 4px 16px rgba(0, 212, 255, 0.3); }
.btn-primary:hover { background: var(--accent-hover); box-shadow: 0 6px 20px rgba(0, 212, 255, 0.4); }
.btn-secondary { background: var(--bg-raised); color: var(--text-primary); border: 1px solid var(--border); }
.btn-secondary:hover { background: var(--bg-overlay); border-color: var(--border-hover); }
.btn-icon { width: 16px; height: 16px; }

.stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: var(--sp-4); margin-bottom: var(--sp-5); }
.stat-card { background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--sp-5); position: relative; overflow: hidden; transition: all var(--duration-normal) var(--ease-out); }
.stat-card:hover { transform: translateY(-2px); border-color: var(--border-hover); }
.stat-blue { border-top: 2px solid var(--neon-blue); box-shadow: 0 -4px 20px rgba(0, 212, 255, 0.08); }
.stat-teal { border-top: 2px solid var(--status-teal); box-shadow: 0 -4px 20px rgba(0, 229, 176, 0.08); }
.stat-purple { border-top: 2px solid var(--neon-purple); box-shadow: 0 -4px 20px rgba(185, 79, 255, 0.08); }
.stat-green { border-top: 2px solid var(--status-green); box-shadow: 0 -4px 20px rgba(0, 255, 136, 0.08); }
.stat-orange { border-top: 2px solid var(--status-orange); box-shadow: 0 -4px 20px rgba(255, 149, 0, 0.08); }
.stat-red { border-top: 2px solid var(--status-red); box-shadow: 0 -4px 20px rgba(255, 59, 92, 0.08); }
.stat-content { display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 1; }
.stat-label { font-size: var(--text-sm); color: var(--text-tertiary); margin-bottom: var(--sp-2); text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-family: var(--font-display); font-size: 28px; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
.stat-icon-wrapper { width: 48px; height: 48px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; }
.stat-icon-svg { width: 24px; height: 24px; }
.icon-blue { background: var(--accent-muted); color: var(--neon-blue); }
.icon-teal { background: rgba(0, 229, 176, 0.1); color: var(--status-teal); }
.icon-purple { background: rgba(185, 79, 255, 0.1); color: var(--neon-purple); }
.icon-green { background: rgba(0, 255, 136, 0.1); color: var(--status-green); }
.icon-orange { background: rgba(255, 149, 0, 0.1); color: var(--status-orange); }
.icon-red { background: rgba(255, 59, 92, 0.1); color: var(--status-red); }

.filter-bar { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-4) var(--sp-5); margin-bottom: var(--sp-5); background: var(--bg-card); backdrop-filter: blur(var(--blur-light)); -webkit-backdrop-filter: blur(var(--blur-light)); border-radius: var(--radius-lg); border: 1px solid var(--border); }
.search-box { flex: 1; min-width: 200px; position: relative; display: flex; align-items: center; }
.search-icon { position: absolute; left: 14px; color: var(--text-tertiary); width: 16px; height: 16px; z-index: 1; }
.search-input { width: 100%; height: 40px; padding: 0 36px 0 40px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: var(--text-base); outline: none; transition: all var(--duration-normal) var(--ease-out); }
.search-input:focus { border-color: var(--border-accent); background: var(--accent-muted); }
.search-input::placeholder { color: var(--text-disabled); }
.search-clear { position: absolute; right: 10px; background: none; border: none; color: var(--text-tertiary); cursor: pointer; padding: 4px; display: flex; }
.clear-icon { width: 14px; height: 14px; }

.card { background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--sp-5); overflow-x: auto; }

.td-name { font-weight: 500; color: var(--text-primary); }
.td-secondary { color: var(--text-tertiary); font-size: 13px; }
.td-mono { font-family: var(--font-mono); font-size: 12px; color: var(--text-secondary); }
.td-time { color: var(--text-disabled); font-size: var(--text-sm); font-family: var(--font-mono); }

.badge { display: inline-flex; padding: var(--sp-1) var(--sp-3); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 500; }
.badge-blue { background: var(--accent-muted); color: var(--neon-blue); }
.badge-purple { background: rgba(185, 79, 255, 0.12); color: var(--neon-purple); }
.badge-red { background: rgba(255, 59, 92, 0.12); color: var(--status-red); }
.badge-green { background: rgba(0, 255, 136, 0.12); color: var(--status-green); }
.badge-yellow { background: rgba(255, 149, 0, 0.12); color: var(--status-orange); }

.action-btns { display: flex; gap: 4px; }
.action-btn { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: none; background: var(--bg-raised); border-radius: var(--radius-sm); cursor: pointer; transition: all var(--duration-fast) ease; color: var(--text-tertiary); }
.action-icon { width: 16px; height: 16px; }
.action-btn:hover { background: var(--bg-overlay); color: var(--text-primary); }
.action-btn.edit:hover { color: var(--neon-purple); box-shadow: 0 0 8px rgba(185, 79, 255, 0.3); }
.action-btn.delete:hover { color: var(--status-red); box-shadow: 0 0 8px rgba(255, 59, 92, 0.3); }

.form-row { display: flex; gap: 16px; }
.form-row .flex-1 { flex: 1; }

.violations-empty { text-align: center; padding: 40px; color: var(--text-disabled); }

.loading-state { text-align: center; padding: 48px; color: var(--text-tertiary); font-size: 14px; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 80px 48px; color: var(--text-tertiary); }
.empty-icon-wrap { width: 80px; height: 80px; border-radius: var(--radius-xl); background: var(--accent-muted); color: var(--accent); display: flex; align-items: center; justify-content: center; margin-bottom: var(--sp-4); }
.empty-title { font-size: var(--text-lg); font-weight: 600; color: var(--text-primary); margin: 0; }
.empty-desc { font-size: var(--text-base); color: var(--text-tertiary); margin: 0 0 var(--sp-4) 0; }

@media (max-width: 1200px) { .stats-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 1024px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .filter-bar { flex-direction: column; } .search-box { width: 100%; } .stats-grid { grid-template-columns: 1fr; } }

.ai-card { margin-bottom: var(--sp-5); background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid rgba(0, 212, 255, 0.3); border-radius: var(--radius-lg); padding: var(--sp-5); background: linear-gradient(135deg, rgba(0, 212, 255, 0.04), rgba(185, 79, 255, 0.02)); }
.ai-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.ai-card-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.ai-card-actions { display: flex; align-items: center; gap: 12px; }
.ai-cache-time { font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--neon-blue); box-shadow: 0 0 8px var(--neon-blue); animation: ai-pulse 2s ease-in-out infinite; }
@keyframes ai-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.6; transform: scale(1.2); } }

.ai-suggestions { display: flex; flex-direction: column; gap: 12px; }
.ai-suggestion-row { display: flex; align-items: flex-start; gap: 12px; padding: 12px; background: var(--bg-raised); border-radius: var(--radius-md); border: 1px solid var(--border); transition: all 0.2s ease; }
.ai-suggestion-row:hover { border-color: var(--border-accent); background: var(--accent-muted); }
.suggestion-num { width: 24px; height: 24px; border-radius: 50%; background: var(--accent-muted); color: var(--neon-blue); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; }
.suggestion-body { display: flex; flex-direction: column; gap: 4px; }
.suggestion-action { font-size: 14px; font-weight: 500; color: var(--text-primary); }
.suggestion-reason { font-size: 12px; color: var(--text-tertiary); }

/* ====== AI 围栏可视化卡片 ====== */
.ai-fence-visual { display: flex; flex-direction: column; gap: 16px; }
.fence-summary-bar { display: flex; align-items: center; gap: 16px; padding: 16px; background: var(--bg-raised); border-radius: var(--radius-md); border: 1px solid var(--border); }
.fence-score-ring { position: relative; width: 60px; height: 60px; flex-shrink: 0; }
.score-svg { width: 60px; height: 60px; }
.score-num { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 18px; font-weight: 700; font-family: var(--font-display); }
.fence-summary-text { display: flex; flex-direction: column; gap: 4px; }
.safety-level-badge { display: inline-flex; padding: 2px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; width: fit-content; }
.safety-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.safety-orange { background: rgba(255,149,0,0.12); color: #ff9500; }
.safety-red { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.fence-summary-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

.fence-section { display: flex; flex-direction: column; gap: 8px; }
.fence-section-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.section-icon { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.fence-risk-icon { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.pattern-icon { background: rgba(255,149,0,0.15); color: #ff9500; }
.vehicle-risk-icon { background: rgba(185,79,255,0.15); color: #b94fff; }
.opt-icon { background: rgba(0,212,255,0.15); color: #00d4ff; }

.fence-card { padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); transition: all 0.2s ease; }
.fence-card:hover { border-color: var(--border-hover); }
.fence-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.fence-name-tag { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.violation-count { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 4px; background: rgba(255,59,92,0.12); color: #ff3b5c; }
.fence-card-issue { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; line-height: 1.5; }
.fence-card-detail { font-size: 12px; color: var(--text-tertiary); margin-bottom: 4px; line-height: 1.5; }
.fence-card-suggestion { font-size: 12px; color: var(--text-tertiary); line-height: 1.5; }
.fence-card-suggestion::before { content: '💡 '; }

.problem-fence-card { border-left: 3px solid #ff3b5c; }
.pattern-card { border-left: 3px solid #ff9500; }
.risk-vehicle-card { border-left: 3px solid #b94fff; }

.pattern-label { font-size: 13px; font-weight: 500; color: var(--neon-blue); }

.opt-tip { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.opt-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(0,212,255,0.12); color: #00d4ff; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.opt-text { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: var(--radius-md); border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
.ai-loading { display: flex; align-items: center; justify-content: center; padding: 24px; color: var(--text-tertiary); font-size: 13px; }
</style>
