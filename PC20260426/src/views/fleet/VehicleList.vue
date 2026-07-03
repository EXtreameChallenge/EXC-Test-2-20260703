<template>
  <div class="vehicle-page">
    <PageHeader :title="t('nav.vehicles')" :subtitle="t('nav.vehicles')">
      <template #actions>
        <el-button class="btn-glow" @click="openAddDialog">
          <el-icon class="mr-1"><Plus /></el-icon>添加车辆
        </el-button>
      </template>
    </PageHeader>

    <!-- 统计卡片 -->
    <div class="stats-grid anim-stagger-child">
      <div class="stat-card stat-blue">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-label">{{ t('dash.totalVehicles') }}</div>
            <div class="stat-value">{{ stats.total }}</div>
          </div>
          <div class="stat-icon-wrapper icon-blue"><el-icon :size="24"><Van /></el-icon></div>
        </div>
      </div>
      <div class="stat-card stat-teal">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-label">{{ t('status.idle') }}</div>
            <div class="stat-value">{{ stats.idle }}</div>
          </div>
          <div class="stat-icon-wrapper icon-teal"><el-icon :size="24"><CircleCheck /></el-icon></div>
        </div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-label">{{ t('status.busy') }}</div>
            <div class="stat-value">{{ stats.running }}</div>
          </div>
          <div class="stat-icon-wrapper icon-green"><el-icon :size="24"><CircleCheck /></el-icon></div>
        </div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-label">{{ t('status.charging') }}</div>
            <div class="stat-value">{{ stats.charging }}</div>
          </div>
          <div class="stat-icon-wrapper icon-orange"><el-icon :size="24"><Lightning /></el-icon></div>
        </div>
      </div>
      <div class="stat-card stat-red">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-label">{{ t('status.fault') }}</div>
            <div class="stat-value">{{ stats.maintenance }}</div>
          </div>
          <div class="stat-icon-wrapper icon-red"><el-icon :size="24"><Warning /></el-icon></div>
        </div>
      </div>
    </div>

    <!-- AI 车辆健康预测 -->
    <div class="ai-card anim-slide-up">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 车辆健康预测</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiHealthTimestamp" class="ai-cache-time">上次更新：{{ aiHealthTimestamp }}</span>
          <el-button text size="small" @click="refreshAIHealth" :loading="aiHealthLoading">
            {{ aiHealthLoading ? 'AI 分析中...' : (aiHealthResult ? '刷新AI分析' : '获取AI分析') }}
          </el-button>
        </div>
      </div>
      <!-- 结构化AI分析结果 -->
      <div v-if="aiHealthResult" class="ai-health-visual">
        <!-- 顶部评分栏 -->
        <div class="health-summary-bar">
          <div class="health-score-ring">
            <svg viewBox="0 0 60 60" class="score-svg">
              <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-raised)" stroke-width="4" />
              <circle cx="30" cy="30" r="26" fill="none" :stroke="getScoreColor(aiHealthResult.healthScore || 0)" stroke-width="4" stroke-linecap="round"
                :stroke-dasharray="(aiHealthResult.healthScore || 0) * 1.64 + ' 164'" transform="rotate(-90 30 30)" />
            </svg>
            <span class="score-num" :style="{ color: getScoreColor(aiHealthResult.healthScore || 0) }">{{ aiHealthResult.healthScore || '-' }}</span>
          </div>
          <div class="health-summary-text">
            <span class="health-level-badge" :class="getLevelClass(aiHealthResult.riskLevel)">{{ aiHealthResult.riskLevel || '未知' }}风险</span>
            <span class="health-summary-desc">{{ aiHealthResult.summary || '暂无总结' }}</span>
          </div>
        </div>
        <!-- 风险车辆 -->
        <div v-if="aiHealthResult.riskVehicles && aiHealthResult.riskVehicles.length" class="health-section">
          <div class="health-section-title"><span class="section-icon risk-icon">!</span>即时风险车辆</div>
          <div v-for="(r, i) in aiHealthResult.riskVehicles" :key="'r'+i" class="health-card">
            <div class="health-card-header">
              <span class="vehicle-tag">{{ r.vehicle }}</span>
              <span class="risk-badge" :class="getRiskBadgeClass(r.level)">{{ r.level === 'high' ? '紧急' : r.level === 'medium' ? '关注' : '轻微' }}</span>
            </div>
            <div class="health-card-issue">{{ r.issue }}</div>
            <div class="health-card-suggestion">{{ r.suggestion }}</div>
          </div>
        </div>
        <!-- 预测性维护 -->
        <div v-if="aiHealthResult.maintenancePredictions && aiHealthResult.maintenancePredictions.length" class="health-section">
          <div class="health-section-title"><span class="section-icon maint-icon">W</span>预测性维护</div>
          <div v-for="(m, i) in aiHealthResult.maintenancePredictions" :key="'m'+i" class="health-card maint-card">
            <div class="health-card-header">
              <span class="vehicle-tag">{{ m.vehicle }}</span>
              <span class="urgency-tag">{{ m.urgency || '待评估' }}</span>
            </div>
            <div class="health-card-issue">{{ m.reason }}</div>
            <div class="health-card-suggestion">{{ m.suggestion }}</div>
          </div>
        </div>
        <!-- 电池警告 -->
        <div v-if="aiHealthResult.batteryWarnings && aiHealthResult.batteryWarnings.length" class="health-section">
          <div class="health-section-title"><span class="section-icon batt-icon">B</span>电池健康警告</div>
          <div v-for="(b, i) in aiHealthResult.batteryWarnings" :key="'b'+i" class="health-card batt-card">
            <div class="health-card-header">
              <span class="vehicle-tag">{{ b.vehicle }}</span>
              <span class="battery-tag" :style="{ background: b.battery <= 10 ? 'rgba(255,59,92,0.15)' : 'rgba(255,149,0,0.15)', color: b.battery <= 10 ? '#ff3b5c' : '#ff9500' }">{{ b.battery }}%</span>
            </div>
            <div class="health-card-suggestion">{{ b.suggestion }}</div>
          </div>
        </div>
        <!-- 效率优化建议 -->
        <div v-if="aiHealthResult.efficiencyTips && aiHealthResult.efficiencyTips.length" class="health-section">
          <div class="health-section-title"><span class="section-icon tip-icon">*</span>效率优化建议</div>
          <div v-for="(tip, i) in aiHealthResult.efficiencyTips" :key="'t'+i" class="efficiency-tip">
            <span class="tip-num">{{ i + 1 }}</span>
            <span class="tip-text">{{ tip }}</span>
          </div>
        </div>
      </div>
      <!-- 加载中 -->
      <div v-else-if="aiHealthLoading" class="ai-suggestions">
        <div class="ai-loading">正在分析车队健康数据...</div>
      </div>
      <!-- 无缓存，提示用户点击刷新 -->
      <div v-else class="ai-empty-hint">
        <span>💡</span>
        <span>点击右侧「获取AI分析」按钮，让 AI 为您分析车队健康状况</span>
      </div>
    </div>

    <!-- 搜索表单 -->
    <el-form :model="searchForm" :inline="true" ref="searchFormRef" class="search-form anim-slide-up">
      <el-form-item label="车辆搜索" prop="keyword">
        <el-input
          v-model="searchForm.keyword"
          placeholder="搜索车辆编号、名称..."
          clearable
          style="width: 240px"
        />
      </el-form-item>
      <el-form-item label="车辆状态" prop="status">
        <el-select v-model="searchForm.status" placeholder="全部状态" clearable style="width: 130px">
          <el-option :label="t('status.idle')" value="idle" />
          <el-option label="配送中" value="running" />
          <el-option :label="t('status.charging')" value="charging" />
          <el-option label="故障" value="maintenance" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">{{ t('common.search') }}</el-button>
        <el-button @click="handleResetSearch">{{ t('common.reset') }}</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作按钮区 -->
    <div class="action-bar">
      <el-button type="primary" @click="openAddDialog">新增车辆</el-button>
      <el-button type="danger" @click="handleBatchDelete">{{ t('common.delete') }}</el-button>
    </div>

    <!-- 数据表格 -->
    <el-table
      v-if="pagedVehicles.length > 0"
      :data="pagedVehicles"
      border
      class="anim-slide-up"
      stripe
      role="table"
      aria-label="车辆列表"
      @selection-change="handleSelectionChange"
      @row-click="openDetailDialog"
      v-loading="loading"
      :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }"
      :cell-style="{ background: 'transparent', color: 'var(--text-primary)' }"
    >
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column prop="vehicleNo" label="编号" width="120" align="center">
        <template #default="{ row }">
          <span class="cell-id">{{ row.vehicleNo || row.id }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" :label="t('vehicle.id')" />
      <el-table-column prop="model" label="型号" width="120" />
      <el-table-column prop="displayStatus" :label="t('task.status')" width="100" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.displayStatus === 'running'" type="success" size="small">{{ t('status.busy') }}</el-tag>
          <el-tag v-else-if="row.displayStatus === 'idle'" type="info" size="small">空闲</el-tag>
          <el-tag v-else-if="row.displayStatus === 'charging'" type="warning" size="small">{{ t('status.charging') }}</el-tag>
          <el-tag v-else-if="row.displayStatus === 'maintenance'" type="danger" size="small">{{ t('status.fault') }}</el-tag>
          <el-tag v-else type="info" size="small">{{ row.displayStatus }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="battery" :label="t('vehicle.battery')" width="140">
        <template #default="{ row }">
          <div class="battery-cell">
            <div class="battery-track">
              <div class="battery-bar" :class="getBatteryClass(row.battery)" :style="{ width: row.battery + '%' }"></div>
            </div>
            <span class="battery-num">{{ row.battery }}%</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="mileage" :label="t('vehicle.mileage')" width="120">
        <template #default="{ row }">
          <span class="cell-muted">{{ row.mileage ? row.mileage.toLocaleString() + ' km' : '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="location" :label="t('vehicle.location')" />
      <el-table-column :label="t('common.action')" width="200" align="center">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click.stop="openEditDialog(row)">{{ t('common.edit') }}</el-button>
          <el-button type="danger" size="small" @click.stop="handleDelete(row)">{{ t('common.delete') }}</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <div class="empty-icon">
        <el-icon :size="48"><Van /></el-icon>
      </div>
      <h3 class="empty-title">暂无车辆数据</h3>
      <p class="empty-desc">添加您的第一辆无人车，开始管理车队</p>
      <el-button type="primary" @click="openAddDialog">
        <el-icon class="mr-1"><Plus /></el-icon>添加车辆
      </el-button>
    </div>

    <!-- 分页组件 -->
    <el-pagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :total="total"
      :page-sizes="[10, 20, 50, 100]"
      background
      layout="total, sizes, prev, pager, next, jumper"
      class="pagination"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />

    <!-- 添加车辆弹窗 -->
    <el-dialog v-model="showAddDialog" :title="t('vehicle.add')" width="520px" :close-on-click-modal="false" @open="handleAddDialogOpen">
      <el-form :model="addForm" :rules="addRules" ref="addFormRef" label-width="80px">
        <el-form-item :label="t('vehicle.id')" prop="id">
          <el-input v-model="addForm.id" placeholder="如 V-013" />
        </el-form-item>
        <el-form-item :label="t('vehicle.id')" prop="name">
          <el-input v-model="addForm.name" placeholder="如 配送车-13" />
        </el-form-item>
        <el-form-item label="车辆型号" prop="model">
          <el-input v-model="addForm.model" placeholder="如 DM-A1" />
        </el-form-item>
        <el-form-item label="初始状态" prop="status">
          <el-select v-model="addForm.status" placeholder="请选择状态">
            <el-option label="空闲" value="standby" />
            <el-option :label="t('status.charging')" value="charging" />
            <el-option label="故障" value="fault" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('vehicle.battery')" prop="battery">
          <el-input v-model.number="addForm.battery" type="number" placeholder="100" />
        </el-form-item>
        <el-form-item :label="t('vehicle.location')" prop="location">
          <AddressPicker
            v-model="addForm.locationId"
            :types="['depot', 'delivery', 'charging', 'landmark']"
            placeholder="选择车辆所在位置"
            @location-change="onAddLocationChange"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="handleAdd" :loading="submitting">确认添加</el-button>
      </template>
    </el-dialog>

    <!-- 车辆详情弹窗 -->
    <el-dialog v-model="showDetailDialog" :title="detailVehicle?.name || '车辆详情'" width="600px" :close-on-click-modal="false">
      <div v-if="detailVehicle" class="detail-dialog-content">
        <div class="detail-section">
          <div class="detail-section-title">基本信息</div>
          <div class="detail-info-grid">
            <div class="detail-info-item"><span class="detail-label">车辆编号</span><span class="detail-value">{{ detailVehicle.vehicleNo || detailVehicle.id }}</span></div>
            <div class="detail-info-item"><span class="detail-label">车型</span><span class="detail-value">{{ detailVehicle.model }}</span></div>
            <div class="detail-info-item"><span class="detail-label">状态</span><el-tag :type="detailTagType" size="small">{{ detailStatusText }}</el-tag></div>
            <div class="detail-info-item"><span class="detail-label">位置</span><span class="detail-value">{{ detailVehicle.location || '-' }}</span></div>
            <div class="detail-info-item"><span class="detail-label">里程</span><span class="detail-value">{{ detailVehicle.mileage ? detailVehicle.mileage.toLocaleString() + ' km' : '-' }}</span></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">电量状态</div>
          <div class="detail-battery-display">
            <div class="detail-battery-bar"><div class="detail-battery-fill" :style="{ width: detailVehicle.battery + '%', background: detailBatteryColor }"></div></div>
            <span class="detail-battery-pct" :style="{ color: detailBatteryColor }">{{ detailVehicle.battery }}%</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="showDetailDialog = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="showDetailDialog = false; openEditDialog(detailVehicle)">编辑</el-button>
      </template>
    </el-dialog>

    <!-- 编辑车辆弹窗 -->
    <el-dialog v-model="showEditDialog" :title="t('vehicle.edit')" width="520px" :close-on-click-modal="false" @open="handleEditDialogOpen">
      <el-form :model="editForm" :rules="editRules" ref="editFormRef" label-width="80px">
        <el-form-item :label="t('vehicle.id')">
          <el-input :value="editForm.vehicleNo" disabled />
        </el-form-item>
        <el-form-item :label="t('vehicle.id')" prop="name">
          <el-input v-model="editForm.name" />
        </el-form-item>
        <el-form-item label="车辆型号" prop="model">
          <el-input v-model="editForm.model" />
        </el-form-item>
        <el-form-item :label="t('task.status')" prop="status">
          <el-select v-model="editForm.status" placeholder="请选择状态">
            <el-option label="空闲" value="standby" />
            <el-option :label="t('status.charging')" value="charging" />
            <el-option label="故障" value="fault" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('vehicle.battery')" prop="battery">
          <el-input :value="editForm.battery + '%'" disabled />
        </el-form-item>
        <el-form-item :label="t('vehicle.mileage')" prop="mileage">
          <el-input :value="editForm.mileage + ' km'" disabled />
        </el-form-item>
        <el-form-item :label="t('vehicle.location')" prop="location">
          <AddressPicker
            v-model="editForm.locationId"
            :types="['depot', 'delivery', 'charging', 'landmark']"
            placeholder="选择车辆所在位置"
            @location-change="onEditLocationChange"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="handleEdit" :loading="submitting">保存修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { Plus, Van, CircleCheck, Lightning, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHeader from '../../components/layout/PageHeader.vue'
import AddressPicker from '../../components/common/AddressPicker.vue'
import { useVehicleStore } from '../../stores/vehicle'
import { analyzeFleetHealthStructured } from '../../api/glm'
import { useAIResult } from '../../composables/useAIResult'
import { t, locale } from '../../i18n'

const vehicleStore = useVehicleStore()
const aiResult = useAIResult('vehicle')

const loading = ref(false)
const submitting = ref(false)

// ===== AI 健康预测（基于真实车辆数据，结构化JSON） =====
const aiHealthLoading = ref(false)
const aiHealthResult = ref(null)
const aiHealthTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))

// 从缓存恢复
const _cachedRaw = aiResult.getCachedResult()
if (_cachedRaw) {
  try { aiHealthResult.value = JSON.parse(_cachedRaw) } catch {}
}

function formatCacheTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

function getScoreColor(score) {
  if (score >= 80) return '#00ff88'
  if (score >= 60) return '#ffab40'
  return '#ff3b5c'
}

function getLevelClass(level) {
  if (level === '低') return 'level-green'
  if (level === '中等') return 'level-orange'
  return 'level-red'
}

function getRiskBadgeClass(level) {
  if (level === 'high') return 'risk-high'
  if (level === 'medium') return 'risk-medium'
  return 'risk-low'
}

async function refreshAIHealth() {
  aiHealthLoading.value = true
  try {
    const vehicles = vehicleStore.vehicleList || []
    if (vehicles.length === 0) {
      ElMessage.info('暂无车辆数据，无法进行分析')
      return
    }
    const alerts = vehicleStore.alerts || []
    const workOrders = vehicleStore.workOrders || []
    const result = await analyzeFleetHealthStructured(vehicles, alerts, workOrders)
    if (result) {
      aiHealthResult.value = result
      aiResult.setCachedResult(JSON.stringify(result))
      aiHealthTimestamp.value = formatCacheTime(Date.now())
      ElMessage.success('AI健康分析已生成')
    }
  } catch (e) {
    console.error('[VehicleList] AI 健康预测失败:', e)
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API 连接'))
  } finally {
    aiHealthLoading.value = false
  }
}

// ===== 搜索表单 =====
const searchFormRef = ref(null)
const searchForm = reactive({ keyword: '', status: '' })

// ===== 分页 =====
const currentPage = ref(1)
const pageSize = ref(10)

// ===== 多选 =====
const selectedRows = ref([])

// ===== 弹窗状态 =====
const showAddDialog = ref(false)
const showEditDialog = ref(false)
const showDetailDialog = ref(false)
const detailVehicle = ref(null)
const addFormRef = ref(null)
const editFormRef = ref(null)

const addForm = ref({ id: '', name: '', model: 'DM-A1', status: 'standby', battery: 100, location: '', locationId: '', latitude: null, longitude: null })
const editForm = ref({ id: 0, vehicleNo: '', name: '', model: '', status: '', battery: 0, mileage: 0, location: '', locationId: '', latitude: null, longitude: null })

// ===== 校验规则 =====
const addRules = reactive({
  name: [{ required: true, message: '请输入车辆名称', trigger: 'blur' }],
  model: [{ required: true, message: '请输入车辆型号', trigger: 'blur' }],
  status: [{ required: true, message: '请选择初始状态', trigger: 'change' }]
})

const editRules = reactive({
  name: [{ required: true, message: '请输入车辆名称', trigger: 'blur' }],
  model: [{ required: true, message: '请输入车辆型号', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

// ===== 数据计算 =====
const statusMap = { standby: 'idle', delivery: 'running', delivering: 'running', charging: 'charging', fault: 'maintenance' }

const vehicles = computed(() => vehicleStore.vehicleList.map(v => ({
  ...v,
  displayStatus: statusMap[v.status] || v.status
})))

const stats = computed(() => ({
  total: vehicles.value.length,
  idle: vehicles.value.filter(v => v.displayStatus === 'idle').length,
  running: vehicles.value.filter(v => v.displayStatus === 'running').length,
  charging: vehicles.value.filter(v => v.displayStatus === 'charging').length,
  maintenance: vehicles.value.filter(v => v.displayStatus === 'maintenance').length
}))

// 搜索过滤
const filteredVehicles = computed(() => {
  let result = vehicles.value
  if (searchForm.keyword) {
    const q = searchForm.keyword.toLowerCase()
    result = result.filter(v =>
      (v.vehicleNo || '').toLowerCase().includes(q) || v.name.toLowerCase().includes(q)
    )
  }
  if (searchForm.status) {
    result = result.filter(v => v.displayStatus === searchForm.status)
  }
  return result
})

// 分页数据
const total = computed(() => filteredVehicles.value.length)

const pagedVehicles = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredVehicles.value.slice(start, start + pageSize.value)
})

// 监听搜索条件变化，自动重置页码
watch(() => searchForm.keyword, () => { currentPage.value = 1 })
watch(() => searchForm.status, () => { currentPage.value = 1 })

// ===== 搜索/重置 =====
const handleSearch = () => {
  currentPage.value = 1
}

const handleResetSearch = () => {
  searchForm.keyword = ''
  searchForm.status = ''
  currentPage.value = 1
}

// ===== 分页事件 =====
const handleSizeChange = (newSize) => {
  pageSize.value = newSize
  currentPage.value = 1
}

const handleCurrentChange = (newPage) => {
  currentPage.value = newPage
}

// ===== 多选 =====
const handleSelectionChange = (selection) => {
  selectedRows.value = selection
}

// ===== 批量删除 =====
const handleBatchDelete = async () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请至少选择一条数据进行删除')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedRows.value.length} 辆车吗？此操作不可撤销。`,
      '批量删除确认',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
    for (const v of selectedRows.value) {
      await vehicleStore.removeVehicle(v.id)
    }
    ElMessage.success('批量删除成功')
    selectedRows.value = []
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('批量删除失败')
  }
}

// ===== 工具函数 =====
function getBatteryClass(b) {
  if (b > 60) return 'bar-green'
  if (b > 30) return 'bar-orange'
  return 'bar-red'
}

// ===== 车辆详情弹窗 =====
function openDetailDialog(row) {
  detailVehicle.value = row
  showDetailDialog.value = true
}

const detailStatusText = computed(() => {
  const map = { idle: '空闲', running: '配送中', charging: '充电中', maintenance: '故障' }
  return map[detailVehicle.value?.displayStatus] || detailVehicle.value?.displayStatus || '-'
})

const detailTagType = computed(() => {
  const map = { idle: 'info', running: 'success', charging: 'warning', maintenance: 'danger' }
  return map[detailVehicle.value?.displayStatus] || 'info'
})

const detailBatteryColor = computed(() => {
  const b = detailVehicle.value?.battery || 0
  return b > 50 ? 'var(--status-green)' : b > 20 ? 'var(--status-orange)' : 'var(--status-red)'
})

// ===== 添加车辆 =====
function openAddDialog() {
  addForm.value = { id: '', name: '', model: 'DM-A1', status: 'standby', battery: 100, location: '', locationId: '', latitude: null, longitude: null }
  showAddDialog.value = true
}

function onAddLocationChange(loc) {
  addForm.value.location = loc.name
  addForm.value.latitude = loc.lat
  addForm.value.longitude = loc.lng
}

function onEditLocationChange(loc) {
  editForm.value.location = loc.name
  editForm.value.latitude = loc.lat
  editForm.value.longitude = loc.lng
}

function handleAddDialogOpen() {
  nextTick(() => { addFormRef.value?.clearValidate() })
}

async function handleAdd() {
  try {
    await addFormRef.value.validate()
  } catch { return }
  submitting.value = true
  try {
    await vehicleStore.addVehicle({
      id: addForm.value.id || ('V-' + Date.now()),
      name: addForm.value.name,
      model: addForm.value.model,
      status: addForm.value.status,
      battery: addForm.value.battery,
      location: addForm.value.location,
      latitude: addForm.value.latitude,
      longitude: addForm.value.longitude,
    })
    ElMessage.success('添加成功')
    showAddDialog.value = false
  } catch (e) { ElMessage.error('添加失败') }
  finally { submitting.value = false }
}

// ===== 编辑车辆 =====
function openEditDialog(v) {
  editForm.value = {
    id: v.id, vehicleNo: v.vehicleNo || v.id, name: v.name, model: v.model,
    status: v.status, battery: v.battery, mileage: v.mileage || 0,
    location: v.location, locationId: v.locationId || '',
    latitude: v.latitude, longitude: v.longitude,
  }
  showEditDialog.value = true
}

function handleEditDialogOpen() {
  nextTick(() => { editFormRef.value?.clearValidate() })
}

async function handleEdit() {
  try {
    await editFormRef.value.validate()
  } catch { return }
  submitting.value = true
  try {
    await vehicleStore.updateVehicle(editForm.value.id, {
      name: editForm.value.name,
      model: editForm.value.model,
      status: editForm.value.status,
      location: editForm.value.location,
      latitude: editForm.value.latitude,
      longitude: editForm.value.longitude,
    })
    ElMessage.success('修改成功')
    showEditDialog.value = false
  } catch (e) { ElMessage.error('修改失败') }
  finally { submitting.value = false }
}

// ===== 单条删除 =====
async function handleDelete(v) {
  try {
    await ElMessageBox.confirm(`确定删除车辆「${v.name}」？此操作不可撤销。`, '确认删除', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    await vehicleStore.removeVehicle(v.id)
    ElMessage.success('删除成功')
  } catch (e) {
    if (e === 'cancel') return
    const msg = e?.response?.data?.message || e?.message || ''
    if (msg.includes('配送中') || msg.includes('delivering') || msg.includes('DELIVERY') || msg.includes('2002')) {
      ElMessage.error('删除失败：车辆正在配送中，请先将状态改为空闲再删除')
    } else {
      ElMessage.error('删除失败：' + (msg || '未知错误'))
    }
  }
}

onMounted(() => { vehicleStore.fetchVehicles() })
</script>

<style scoped>
.vehicle-page {
  padding: 0 0 40px;
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

/* ====== 统计卡片 ====== */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
}
.stat-card {
  background: var(--bg-card);
  backdrop-filter: blur(var(--blur)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: var(--sp-5) var(--sp-6);
  position: relative;
  overflow: hidden;
  transition: all var(--duration-normal) var(--ease-out);
}
.stat-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-hover);
}
.stat-blue { border-top: 2px solid var(--neon-blue); box-shadow: 0 -4px 20px rgba(0, 212, 255, 0.08); }
.stat-teal { border-top: 2px solid var(--status-teal); box-shadow: 0 -4px 20px rgba(0, 229, 176, 0.08); }
.stat-green { border-top: 2px solid var(--status-green); box-shadow: 0 -4px 20px rgba(0, 255, 136, 0.08); }
.stat-orange { border-top: 2px solid var(--status-orange); box-shadow: 0 -4px 20px rgba(255, 149, 0, 0.08); }
.stat-red { border-top: 2px solid var(--status-red); box-shadow: 0 -4px 20px rgba(255, 59, 92, 0.08); }
.stat-purple { border-top: 2px solid var(--neon-purple); box-shadow: 0 -4px 20px rgba(185, 79, 255, 0.08); }
.stat-pink { border-top: 2px solid var(--neon-pink); box-shadow: 0 -4px 20px rgba(255, 0, 110, 0.08); }
.stat-indigo { border-top: 2px solid var(--neon-indigo); box-shadow: 0 -4px 20px rgba(92, 107, 192, 0.08); }

.stat-content { display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 1; }
.stat-label { font-size: var(--text-sm); color: var(--text-tertiary); margin-bottom: var(--sp-2); letter-spacing: 0.5px; text-transform: uppercase; }
.stat-value { font-family: var(--font-display); font-size: 28px; font-weight: 700; color: var(--text-primary); line-height: 1; }

.stat-icon-wrapper {
  width: 44px; height: 44px;
  border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
}
.icon-blue { background: var(--accent-muted); color: var(--neon-blue); box-shadow: 0 0 15px rgba(0, 212, 255, 0.15); }
.icon-teal { background: rgba(0, 229, 176, 0.1); color: var(--status-teal); box-shadow: 0 0 15px rgba(0, 229, 176, 0.15); }
.icon-green { background: rgba(0, 255, 136, 0.1); color: var(--status-green); box-shadow: 0 0 15px rgba(0, 255, 136, 0.15); }
.icon-orange { background: rgba(255, 149, 0, 0.1); color: var(--status-orange); box-shadow: 0 0 15px rgba(255, 149, 0, 0.15); }
.icon-red { background: rgba(255, 59, 92, 0.1); color: var(--status-red); box-shadow: 0 0 15px rgba(255, 59, 92, 0.15); }
.icon-purple { background: rgba(185, 79, 255, 0.1); color: var(--neon-purple); box-shadow: 0 0 15px rgba(185, 79, 255, 0.15); }
.icon-pink { background: rgba(255, 0, 110, 0.1); color: var(--neon-pink); box-shadow: 0 0 15px rgba(255, 0, 110, 0.15); }
.icon-indigo { background: rgba(92, 107, 192, 0.1); color: var(--neon-indigo); box-shadow: 0 0 15px rgba(92, 107, 192, 0.15); }
.icon-amber { background: rgba(255, 171, 64, 0.1); color: var(--neon-amber); box-shadow: 0 0 15px rgba(255, 171, 64, 0.15); }
.icon-lime { background: rgba(170, 255, 0, 0.1); color: var(--neon-lime); box-shadow: 0 0 15px rgba(170, 255, 0, 0.15); }

/* ====== 搜索表单区域 ====== */
.search-form {
  background: var(--bg-card);
  backdrop-filter: blur(var(--blur)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: var(--sp-5) var(--sp-6) var(--sp-1);
  margin-bottom: var(--sp-5);
}

/* ====== 操作按钮区 ====== */
.action-bar { margin-bottom: var(--sp-5); }

/* ====== 表格卡片 ====== */
.vehicle-page :deep(.el-table) {
  background: var(--bg-card) !important;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border) !important;
}

/* ====== 电量条 ====== */
.battery-cell { display: flex; align-items: center; gap: var(--sp-3); min-width: 100px; }
.battery-track {
  flex: 1; height: 6px;
  background: var(--bg-raised);
  border-radius: 3px;
  overflow: hidden;
}
.battery-bar {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s var(--ease-out);
}
.bar-green { background: var(--status-green); box-shadow: 0 0 6px rgba(0, 255, 136, 0.4); }
.bar-orange { background: var(--status-orange); box-shadow: 0 0 6px rgba(255, 149, 0, 0.4); }
.bar-red { background: var(--status-red); box-shadow: 0 0 6px rgba(255, 59, 92, 0.4); }
.battery-num { font-size: var(--text-sm); font-weight: 600; color: var(--text-tertiary); min-width: 36px; font-family: var(--font-mono); }

.cell-id {
  font-family: var(--font-mono);
  font-size: var(--text-sm); color: var(--text-tertiary);
  background: var(--bg-raised);
  padding: var(--sp-1) var(--sp-3);
  border-radius: var(--radius-sm);
}
.cell-muted { color: var(--text-tertiary); font-size: var(--text-base); }

/* ====== 分页 ====== */
.pagination {
  margin-top: var(--sp-5);
  text-align: right;
  padding: var(--sp-4) 0;
}

/* ====== 空状态 ====== */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px var(--sp-10);
  background: var(--bg-card);
  border: 1px dashed var(--border);
  border-radius: var(--radius-lg);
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
  margin-bottom: var(--sp-2);
}

.empty-desc {
  font-size: var(--text-base);
  color: var(--text-tertiary);
  margin-bottom: var(--sp-6);
}

/* ====== 响应式 ====== */
@media (max-width: 1400px) {
  .stats-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 768px) {
  .stats-grid { grid-template-columns: 1fr; }

  .vehicle-page :deep(.el-table) {
    font-size: 12px;
  }

  .vehicle-page :deep(.el-table .el-table__cell) {
    padding: 8px 4px;
  }

  .pagination {
    text-align: center;
  }

  .pagination :deep(.el-pagination__sizes) {
    display: none;
  }

  .empty-state {
    padding: 40px var(--sp-5);
  }
}

.ai-card {
  margin-bottom: var(--sp-5);
  background: var(--bg-card);
  backdrop-filter: blur(var(--blur)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: var(--radius-lg);
  padding: var(--sp-5);
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.04), rgba(185, 79, 255, 0.02));
}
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

/* ====== AI 健康可视化卡片 ====== */
.ai-health-visual { display: flex; flex-direction: column; gap: 16px; }
.health-summary-bar { display: flex; align-items: center; gap: 16px; padding: 16px; background: var(--bg-raised); border-radius: var(--radius-md); border: 1px solid var(--border); }
.health-score-ring { position: relative; width: 60px; height: 60px; flex-shrink: 0; }
.score-svg { width: 60px; height: 60px; }
.score-num { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 18px; font-weight: 700; font-family: var(--font-display); }
.health-summary-text { display: flex; flex-direction: column; gap: 4px; }
.health-level-badge { display: inline-flex; padding: 2px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; width: fit-content; }
.level-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.level-orange { background: rgba(255,149,0,0.12); color: #ff9500; }
.level-red { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.health-summary-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

.health-section { display: flex; flex-direction: column; gap: 8px; }
.health-section-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.section-icon { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.risk-icon { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.maint-icon { background: rgba(255,149,0,0.15); color: #ff9500; }
.batt-icon { background: rgba(255,171,64,0.15); color: #ffab40; }
.tip-icon { background: rgba(0,212,255,0.15); color: #00d4ff; }

.health-card { padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); transition: all 0.2s ease; }
.health-card:hover { border-color: var(--border-hover); }
.health-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.vehicle-tag { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.risk-badge { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 4px; }
.risk-high { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.risk-medium { background: rgba(255,149,0,0.15); color: #ff9500; }
.risk-low { background: rgba(0,255,136,0.12); color: #00ff88; }
.urgency-tag { font-size: 11px; font-weight: 500; padding: 1px 8px; border-radius: 4px; background: rgba(0,212,255,0.12); color: #00d4ff; }
.battery-tag { font-size: 11px; font-weight: 700; padding: 1px 8px; border-radius: 4px; font-family: var(--font-mono); }
.health-card-issue { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; line-height: 1.5; }
.health-card-suggestion { font-size: 12px; color: var(--text-tertiary); line-height: 1.5; }
.health-card-suggestion::before { content: '💡 '; }

.maint-card { border-left: 3px solid #ff9500; }
.batt-card { border-left: 3px solid #ffab40; }

.efficiency-tip { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.tip-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(0,212,255,0.12); color: #00d4ff; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.tip-text { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: var(--radius-md); border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
.ai-loading { display: flex; align-items: center; justify-content: center; padding: 24px; color: var(--text-tertiary); font-size: 13px; }

/* ====== 详情弹窗样式 ====== */
.detail-dialog-content { display: flex; flex-direction: column; gap: 20px; }
.detail-section { background: var(--bg-raised); border-radius: var(--radius-md); padding: 16px; border: 1px solid var(--border); }
.detail-section-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; }
.detail-info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.detail-info-item { display: flex; flex-direction: column; gap: 4px; }
.detail-label { font-size: 12px; color: var(--text-tertiary); }
.detail-value { font-size: 14px; font-weight: 500; color: var(--text-primary); }
.detail-battery-display { display: flex; align-items: center; gap: 12px; }
.detail-battery-bar { flex: 1; height: 10px; background: var(--bg-card); border-radius: 5px; overflow: hidden; }
.detail-battery-fill { height: 100%; border-radius: 5px; transition: width 0.3s; }
.detail-battery-pct { font-size: 22px; font-weight: 700; min-width: 60px; text-align: right; font-family: var(--font-display); }
</style>
