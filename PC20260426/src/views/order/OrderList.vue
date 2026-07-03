<template>
  <div class="order-page">
    <PageHeader :title="t('nav.orders')" subtitle="管理配送订单全生命周期">
      <template #actions>
        <el-button type="primary" @click="showCreate = true"><Plus class="btn-icon" />新建订单</el-button>
      </template>
    </PageHeader>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">总订单</div><div class="stat-value">{{ orderStore.stats.total }}</div></div><div class="stat-icon-wrapper icon-blue"><Document class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-amber">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">待调度</div><div class="stat-value">{{ orderStore.stats.pending }}</div></div><div class="stat-icon-wrapper icon-amber"><Clock class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-teal">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">已调度</div><div class="stat-value">{{ orderStore.stats.dispatched }}</div></div><div class="stat-icon-wrapper icon-teal"><Van class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-cyan">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">配送中</div><div class="stat-value">{{ orderStore.stats.delivering }}</div></div><div class="stat-icon-wrapper icon-cyan"><Location class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">已签收</div><div class="stat-value">{{ orderStore.stats.signed }}</div></div><div class="stat-icon-wrapper icon-green"><CircleCheck class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">SLA 达成率</div><div class="stat-value">{{ orderStore.stats.slaRate }}%</div></div><div class="stat-icon-wrapper icon-purple"><TrendCharts class="stat-icon-svg" /></div></div>
      </div>
    </div>

    <!-- AI 订单调度建议 -->
    <div class="ai-card anim-slide-up">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 订单调度建议</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiOrderTimestamp" class="ai-cache-time">上次更新：{{ aiOrderTimestamp }}</span>
          <el-button text size="small" @click="refreshAIOrder" :loading="aiOrderLoading">
            {{ aiOrderLoading ? 'AI 分析中...' : (aiOrderResult ? '刷新AI分析' : '获取AI分析') }}
          </el-button>
        </div>
      </div>
      <div v-if="aiOrderResult" class="ai-order-visual">
        <div class="order-summary-bar">
          <div class="order-score-ring">
            <svg viewBox="0 0 60 60" class="score-svg">
              <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-raised)" stroke-width="4" />
              <circle cx="30" cy="30" r="26" fill="none" :stroke="getEffScoreColor(aiOrderResult.efficiencyScore || 0)" stroke-width="4" stroke-linecap="round"
                :stroke-dasharray="(aiOrderResult.efficiencyScore || 0) * 1.64 + ' 164'" transform="rotate(-90 30 30)" />
            </svg>
            <span class="score-num" :style="{ color: getEffScoreColor(aiOrderResult.efficiencyScore || 0) }">{{ aiOrderResult.efficiencyScore || '-' }}</span>
          </div>
          <div class="order-summary-text">
            <span class="order-summary-desc">{{ aiOrderResult.summary || '暂无总结' }}</span>
          </div>
        </div>
        <div v-if="aiOrderResult.slaRisks && aiOrderResult.slaRisks.length" class="order-section">
          <div class="order-section-title"><span class="section-icon sla-icon">!</span>SLA 风险预警</div>
          <div v-for="(s, i) in aiOrderResult.slaRisks" :key="'s'+i" class="order-card sla-card">
            <div class="order-card-header"><span class="order-tag">{{ s.order }}</span></div>
            <div class="order-card-issue">{{ s.risk }}</div>
            <div class="order-card-suggestion">{{ s.suggestion }}</div>
          </div>
        </div>
        <div v-if="aiOrderResult.dispatchSuggestions && aiOrderResult.dispatchSuggestions.length" class="order-section">
          <div class="order-section-title"><span class="section-icon dispatch-icon">D</span>调度建议</div>
          <div v-for="(d, i) in aiOrderResult.dispatchSuggestions" :key="'d'+i" class="order-card dispatch-card-item">
            <div class="order-card-header">
              <span class="order-tag">{{ d.order }}</span>
              <span class="vehicle-assign-tag">{{ d.vehicle }}</span>
            </div>
            <div class="order-card-suggestion">{{ d.reason }}</div>
          </div>
        </div>
        <div v-if="aiOrderResult.routeOptimizations && aiOrderResult.routeOptimizations.length" class="order-section">
          <div class="order-section-title"><span class="section-icon route-icon">R</span>路线优化</div>
          <div v-for="(r, i) in aiOrderResult.routeOptimizations" :key="'r'+i" class="order-card route-card-item">
            <div class="order-card-header"><span class="route-label">{{ r.route }}</span><span class="saving-tag">{{ r.saving }}</span></div>
            <div class="order-card-suggestion">{{ r.suggestion }}</div>
          </div>
        </div>
        <div v-if="aiOrderResult.efficiencyTips && aiOrderResult.efficiencyTips.length" class="order-section">
          <div class="order-section-title"><span class="section-icon tip-icon">*</span>效率建议</div>
          <div v-for="(tip, i) in aiOrderResult.efficiencyTips" :key="'t'+i" class="eff-tip">
            <span class="tip-num">{{ i + 1 }}</span><span class="tip-text">{{ tip }}</span>
          </div>
        </div>
      </div>
      <div v-else-if="aiOrderLoading" class="ai-loading-wrap"><span class="ai-loading-text">正在分析订单数据...</span></div>
      <div v-else class="ai-empty-hint">
        <span>💡</span><span>点击右侧「获取AI分析」按钮，让 AI 为您优化订单调度</span>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar anim-slide-up">
      <div class="search-box">
        <Search class="search-icon" />
        <input v-model="orderStore.searchQuery" type="text" placeholder="搜索订单号/客户/地址..." class="search-input" />
        <button v-if="orderStore.searchQuery" class="search-clear" @click="orderStore.searchQuery = ''"><Close class="clear-icon" /></button>
      </div>
      <el-select v-model="orderStore.filterStatus" style="width: 130px">
        <el-option label="全部状态" value="all" />
        <el-option label="待调度" value="pending" />
        <el-option label="已调度" value="dispatched" />
        <el-option label="拣货中" value="picking" />
        <el-option label="已装车" value="loaded" />
        <el-option label="配送中" value="delivering" />
        <el-option label="已送达" value="delivered" />
        <el-option label="已签收" value="signed" />
        <el-option label="已退回" value="returned" />
        <el-option :label="t('status.cancelled')" value="cancelled" />
      </el-select>
      <el-select v-model="orderStore.filterPriority" style="width: 120px">
        <el-option label="全部优先级" value="all" />
        <el-option label="加急" value="urgent" />
        <el-option :label="t('task.high')" value="high" />
        <el-option :label="t('task.medium')" value="medium" />
        <el-option :label="t('task.low')" value="low" />
      </el-select>
      <button class="btn btn-secondary" @click="resetFilters">{{ t('common.reset') }}</button>
    </div>

    <!-- 订单表格 -->
    <div class="card anim-slide-up">
      <el-table :data="orderStore.filteredOrders" style="width: 100%" stripe :header-cell-style="{ background: 'transparent', color: 'var(--text-secondary)' }" :cell-style="{ background: 'transparent', color: 'var(--text-primary)' }" @row-click="goDetail">
        <el-table-column prop="orderNo" label="订单号" width="140">
          <template #default="{ row }">
            <span class="cell-id">{{ row.orderNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="customerName" :label="t('order.customer')" width="160" show-overflow-tooltip />
        <el-table-column prop="recipientAddress" label="收件地址" min-width="200" show-overflow-tooltip />
        <el-table-column label="货物" width="100">
          <template #default="{ row }">
            <span>{{ row.cargoType }} {{ row.cargoWeight }}kg</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('task.priority')" width="80" align="center">
          <template #default="{ row }">
            <span class="badge" :class="'badge-' + row.priority">{{ priorityLabel(row.priority) }}</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('task.status')" width="100" align="center">
          <template #default="{ row }">
            <span class="badge" :class="'badge-' + getStatusClass(row.status)">{{ statusLabel(row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="车辆" width="110">
          <template #default="{ row }">
            <span v-if="row.assignedVehicleName">{{ row.assignedVehicleName }}</span>
            <span v-else class="cell-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="SLA" width="70" align="center">
          <template #default="{ row }">
            <span v-if="row.slaMet === true" class="badge badge-green">达标</span>
            <span v-else-if="row.slaMet === false" class="badge badge-red">超时</span>
            <span v-else class="cell-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('common.action')" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click.stop="goDetail(row)">查看</el-button>
            <el-button v-if="row.status === 'pending'" text size="small" type="primary" @click.stop="openDispatch(row)">调度</el-button>
            <el-button v-if="row.status === 'delivering' || row.status === 'delivered'" text size="small" type="success" @click.stop="goDetail(row)">签收</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新建订单弹窗 -->
    <el-dialog v-model="showCreate" title="新建订单" width="600px" :close-on-click-modal="false">
      <el-form :model="createForm" label-width="100px">
        <div class="form-row">
          <el-form-item label="客户名称" class="flex-1"><el-input v-model="createForm.customerName" /></el-form-item>
          <el-form-item label="客户电话" class="flex-1"><el-input v-model="createForm.customerPhone" /></el-form-item>
        </div>
        <div class="form-row">
          <el-form-item label="收件人" class="flex-1"><el-input v-model="createForm.recipientName" /></el-form-item>
          <el-form-item label="收件电话" class="flex-1"><el-input v-model="createForm.recipientPhone" /></el-form-item>
        </div>
        <el-form-item label="收件地址">
          <AddressPicker
            v-model="createForm.locationId"
            :types="['delivery', 'charging', 'depot', 'landmark']"
            placeholder="选择收件地址"
            @location-change="onOrderLocationChange"
          />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="货物类型" class="flex-1">
            <el-select v-model="createForm.cargoType" style="width: 100%">
              <el-option label="文件" value="文件" />
              <el-option label="包裹" value="包裹" />
              <el-option label="生鲜" value="生鲜" />
              <el-option label="大件" value="大件" />
            </el-select>
          </el-form-item>
          <el-form-item label="重量(kg)" class="flex-1"><el-input-number v-model="createForm.cargoWeight" :min="0.1" :precision="1" style="width: 100%" /></el-form-item>
        </div>
        <div class="form-row">
          <el-form-item :label="t('task.priority')" class="flex-1">
            <el-select v-model="createForm.priority" style="width: 100%">
              <el-option label="加急" value="urgent" />
              <el-option :label="t('task.high')" value="high" />
              <el-option :label="t('task.medium')" value="medium" />
              <el-option :label="t('task.low')" value="low" />
            </el-select>
          </el-form-item>
          <el-form-item label="送达时间" class="flex-1"><el-input v-model="createForm.estimatedDelivery" placeholder="如: 2026-06-25 16:00" /></el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="submitCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 订单详情弹窗 -->
    <el-dialog v-model="showDetailDialog" :title="detailOrder?.orderNo || '订单详情'" width="700px" :close-on-click-modal="false">
      <div v-if="detailOrder" class="order-detail-dialog">
        <div class="od-status-bar">
          <div class="od-step" :class="{ active: isStepActive('pending') }"><div class="od-dot"></div><span>待调度</span></div>
          <div class="od-line" :class="{ active: isStepActive('dispatched') }"></div>
          <div class="od-step" :class="{ active: isStepActive('dispatched') }"><div class="od-dot"></div><span>已调度</span></div>
          <div class="od-line" :class="{ active: isStepActive('delivering') }"></div>
          <div class="od-step" :class="{ active: isStepActive('delivering') }"><div class="od-dot"></div><span>配送中</span></div>
          <div class="od-line" :class="{ active: isStepActive('signed') }"></div>
          <div class="od-step" :class="{ active: isStepActive('signed') }"><div class="od-dot"></div><span>已签收</span></div>
        </div>
        <div class="od-grid">
          <div class="od-card"><div class="od-card-title">基本信息</div>
            <div class="od-info-grid">
              <div class="od-info-item"><span class="od-info-label">订单状态</span><span class="badge" :class="'badge-' + getStatusClass(detailOrder.status)">{{ statusLabel(detailOrder.status) }}</span></div>
              <div class="od-info-item"><span class="od-info-label">优先级</span><span class="badge" :class="'badge-' + detailOrder.priority">{{ priorityLabel(detailOrder.priority) }}</span></div>
              <div class="od-info-item"><span class="od-info-label">客户</span><span>{{ detailOrder.customerName }}</span></div>
              <div class="od-info-item"><span class="od-info-label">电话</span><span>{{ detailOrder.customerPhone }}</span></div>
              <div class="od-info-item"><span class="od-info-label">创建时间</span><span>{{ detailOrder.createdAt }}</span></div>
              <div class="od-info-item"><span class="od-info-label">更新时间</span><span>{{ detailOrder.updatedAt }}</span></div>
            </div>
          </div>
          <div class="od-card"><div class="od-card-title">收件信息</div>
            <div class="od-info-grid">
              <div class="od-info-item"><span class="od-info-label">收件人</span><span>{{ detailOrder.recipientName }}</span></div>
              <div class="od-info-item"><span class="od-info-label">电话</span><span>{{ detailOrder.recipientPhone }}</span></div>
              <div class="od-info-item" style="grid-column: 1 / -1"><span class="od-info-label">地址</span><span>{{ detailOrder.recipientAddress }}</span></div>
            </div>
          </div>
          <div class="od-card"><div class="od-card-title">货物信息</div>
            <div class="od-info-grid">
              <div class="od-info-item"><span class="od-info-label">类型</span><span>{{ detailOrder.cargoType }}</span></div>
              <div class="od-info-item"><span class="od-info-label">重量</span><span>{{ detailOrder.cargoWeight }} kg</span></div>
              <div class="od-info-item"><span class="od-info-label">特殊要求</span><span>{{ detailOrder.specialRequirement || '无' }}</span></div>
            </div>
          </div>
          <div class="od-card"><div class="od-card-title">配送信息</div>
            <div class="od-info-grid">
              <div class="od-info-item"><span class="od-info-label">承诺送达</span><span>{{ detailOrder.estimatedDelivery }}</span></div>
              <div class="od-info-item"><span class="od-info-label">实际送达</span><span>{{ detailOrder.actualDelivery || '-' }}</span></div>
              <div class="od-info-item"><span class="od-info-label">分配车辆</span><span>{{ detailOrder.assignedVehicleName || '-' }}</span></div>
              <div class="od-info-item"><span class="od-info-label">SLA</span>
                <span v-if="detailOrder.slaMet === true" class="badge badge-green">达标</span>
                <span v-else-if="detailOrder.slaMet === false" class="badge badge-red">超时</span>
                <span v-else>-</span>
              </div>
              <div class="od-info-item"><span class="od-info-label">配送成本</span><span>{{ detailOrder.cost ? '¥' + detailOrder.cost : '-' }}</span></div>
              <div class="od-info-item" v-if="detailOrder.deliveryNote"><span class="od-info-label">备注</span><span>{{ detailOrder.deliveryNote }}</span></div>
            </div>
          </div>
        </div>
        <!-- 调度操作区 -->
        <div v-if="detailOrder?.status === 'pending'" class="od-dispatch-section">
          <div class="od-card"><div class="od-card-title">选择车辆进行调度</div>
            <div class="od-dispatch-options">
              <div v-for="v in recommendVehicles" :key="v.id" class="od-vehicle-option" :class="{ selected: selectedVehicleForDispatch === v.id }" @click="selectedVehicleForDispatch = v.id">
                <div class="od-vehicle-info">
                  <span class="od-vehicle-name">{{ v.name }}</span>
                  <span class="od-vehicle-battery">电量 {{ v.battery }}%</span>
                  <span class="od-vehicle-distance">{{ v.distance }}</span>
                </div>
                <div class="od-vehicle-score">评分 {{ v.score }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="showDetailDialog = false">{{ t('common.cancel') }}</el-button>
        <el-button v-if="detailOrder?.status === 'pending'" type="primary" :disabled="!selectedVehicleForDispatch" @click="handleDispatchConfirm">确认调度</el-button>
        <el-button v-if="detailOrder?.status === 'delivering' || detailOrder?.status === 'delivered'" type="success" @click="handleSignFromDetail">签收</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, Search, Close, Document, Clock, Van, Location, CircleCheck, TrendCharts } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useOrderStore } from '../../stores/order'
import { useVehicleStore } from '../../stores/vehicle'
import { analyzeOrderOptimization } from '../../api/glm'
import { useAIResult } from '../../composables/useAIResult'
import PageHeader from '../../components/layout/PageHeader.vue'
import AddressPicker from '../../components/common/AddressPicker.vue'
import { t, locale } from '../../i18n'

const router = useRouter()
const orderStore = useOrderStore()
const vehicleStore = useVehicleStore()

const aiResult = useAIResult('order')
const aiOrderLoading = ref(false)
const aiOrderResult = ref<any>(null)
const aiOrderTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))

const _cachedOrderRaw = aiResult.getCachedResult()
if (_cachedOrderRaw) {
  try { aiOrderResult.value = JSON.parse(_cachedOrderRaw) } catch {}
}

function formatCacheTime(ts: number | null) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

function getEffScoreColor(score: number) {
  if (score >= 80) return '#00ff88'
  if (score >= 60) return '#ffab40'
  return '#ff3b5c'
}

async function refreshAIOrder() {
  aiOrderLoading.value = true
  try {
    const orders = orderStore.orderList || []
    if (orders.length === 0) { ElMessage.info('暂无订单数据'); return }
    const vehicles = vehicleStore.vehicleList || []
    const result = await analyzeOrderOptimization(orders, vehicles)
    if (result) {
      aiOrderResult.value = result
      aiResult.setCachedResult(JSON.stringify(result))
      aiOrderTimestamp.value = formatCacheTime(Date.now())
      ElMessage.success('AI 订单分析已生成')
    }
  } catch (e: any) {
    ElMessage.error('AI 分析失败: ' + (e.message || '请检查 GLM API'))
  } finally {
    aiOrderLoading.value = false
  }
}

const showCreate = ref(false)
const showDetailDialog = ref(false)
const detailOrder = ref<any>(null)
const selectedVehicleForDispatch = ref('')
const recommendVehicles = ref([
  { id: 'V004', name: '无人车-004', battery: 91, distance: '500m', score: 95 },
  { id: 'V007', name: '无人车-007', battery: 85, distance: '800m', score: 88 },
  { id: 'V001', name: '无人车-001', battery: 78, distance: '1.2km', score: 82 }
])

const createForm = ref({
  customerName: '', customerPhone: '', recipientName: '', recipientPhone: '',
  recipientAddress: '', locationId: '', cargoType: '包裹', cargoWeight: 1, priority: 'medium', estimatedDelivery: ''
})

function onOrderLocationChange(loc: any) {
  createForm.value.recipientAddress = loc.name
}

const statusMap: Record<string, string> = {
  pending: '待调度', dispatched: '已调度', picking: '拣货中', loaded: '已装车',
  delivering: '配送中', delivered: '已送达', signed: '已签收', returned: '已退回', cancelled: '已取消'
}
const statusClassMap: Record<string, string> = {
  pending: 'amber', dispatched: 'blue', picking: 'teal', loaded: 'cyan',
  delivering: 'blue', delivered: 'green', signed: 'green', returned: 'red', cancelled: 'gray'
}
const priorityMap: Record<string, string> = { urgent: '加急', high: '高', medium: '中', low: '低' }

function statusLabel(s: string) { return statusMap[s] || s }
function getStatusClass(s: string) { return statusClassMap[s] || 'gray' }
function priorityLabel(p: string) { return priorityMap[p] || p }

function resetFilters() {
  orderStore.searchQuery = ''
  orderStore.filterStatus = 'all'
  orderStore.filterPriority = 'all'
}

function goDetail(row: any) {
  detailOrder.value = row
  showDetailDialog.value = true
}

function openDispatch(row: any) {
  detailOrder.value = row
  showDetailDialog.value = true
}

const statusOrder = ['pending', 'dispatched', 'picking', 'loaded', 'delivering', 'delivered', 'signed']

function isStepActive(step: string) {
  if (!detailOrder.value) return false
  const currentIdx = statusOrder.indexOf(detailOrder.value.status)
  const stepIdx = statusOrder.indexOf(step)
  if (detailOrder.value.status === 'returned' || detailOrder.value.status === 'cancelled') return step === 'pending'
  return stepIdx <= currentIdx
}

function handleDispatchFromDetail() {
  showDetailDialog.value = false
  ElMessage.info('请在订单详情中完成调度操作')
}

async function handleDispatchConfirm() {
  if (!detailOrder.value || !selectedVehicleForDispatch.value) return
  try {
    await orderStore.dispatchOrderAction(detailOrder.value.id, selectedVehicleForDispatch.value)
    ElMessage.success('调度成功')
    selectedVehicleForDispatch.value = ''
    showDetailDialog.value = false
  } catch (e: any) {
    ElMessage.error('调度失败: ' + (e.message || '未知错误'))
  }
}

function handleSignFromDetail() {
  showDetailDialog.value = false
  ElMessage.info('请在订单详情中完成签收操作')
}

async function submitCreate() {
  await orderStore.createOrder(createForm.value)
  showCreate.value = false
  createForm.value = { customerName: '', customerPhone: '', recipientName: '', recipientPhone: '', recipientAddress: '', cargoType: '包裹', cargoWeight: 1, priority: 'medium', estimatedDelivery: '' }
}

onMounted(() => { orderStore.fetchOrders() })
</script>

<style scoped>
.order-page { padding: 0 0 40px; animation: anim-fade-in 0.4s var(--ease-out); }

.stats-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 10px; }
.stat-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 20px 16px; display: flex; align-items: center; gap: 16px; transition: all 0.3s var(--ease-out); min-height: 90px; }
.stat-card:hover { border-color: var(--border-hover); transform: translateY(-2px); box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
.stat-card.stat-blue { border-top: 3px solid #00d4ff; }
.stat-card.stat-teal { border-top: 3px solid #00e5b0; }
.stat-card.stat-green { border-top: 3px solid #00ff88; }
.stat-card.stat-amber { border-top: 3px solid #ffab40; }
.stat-card.stat-purple { border-top: 3px solid #b94fff; }
.stat-card.stat-cyan { border-top: 3px solid #00d4ff; }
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
.icon-cyan { background: rgba(0,212,255,0.12); color: #00d4ff; }

.filter-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; padding: 12px 16px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); }
.search-box { display: flex; align-items: center; gap: 8px; flex: 1; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0 12px; height: 36px; }
.search-icon { width: 16px; height: 16px; color: var(--text-tertiary); flex-shrink: 0; }
.search-input { flex: 1; background: none; border: none; outline: none; color: var(--text-primary); font-size: 13px; }
.search-input::placeholder { color: var(--text-disabled); }
.search-clear { background: none; border: none; cursor: pointer; padding: 4px; display: flex; }
.clear-icon { width: 14px; height: 14px; color: var(--text-tertiary); }

.card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0; overflow: hidden; }

.cell-id { font-family: var(--font-mono); font-size: 13px; color: var(--neon-blue); }
.cell-muted { color: var(--text-tertiary); }

.badge { display: inline-flex; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
.badge-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.badge-red { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.badge-blue { background: rgba(0,212,255,0.12); color: #00d4ff; }
.badge-amber { background: rgba(255,171,64,0.12); color: #ffab40; }
.badge-teal { background: rgba(0,229,176,0.12); color: #00e5b0; }
.badge-cyan { background: rgba(0,212,255,0.12); color: #00d4ff; }
.badge-gray { background: rgba(128,128,128,0.12); color: #888; }
.badge-purple { background: rgba(185,79,255,0.12); color: #b94fff; }
.badge-urgent { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.badge-high { background: rgba(255,171,64,0.15); color: #ffab40; }
.badge-medium { background: rgba(0,212,255,0.15); color: #00d4ff; }
.badge-low { background: rgba(128,128,128,0.12); color: #888; }

.form-row { display: flex; gap: 16px; }
.form-row .flex-1 { flex: 1; }

@media (max-width: 1400px) { .stats-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 1024px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .stats-grid { grid-template-columns: 1fr; } .filter-bar { flex-wrap: wrap; } }

.ai-card { margin-bottom: 10px; background: var(--bg-card); border: 1px solid rgba(0,212,255,0.3); border-radius: var(--radius-md); padding: 20px; background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.02)); }
.ai-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.ai-card-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.ai-card-actions { display: flex; align-items: center; gap: 12px; }
.ai-cache-time { font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.ai-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: #00d4ff; box-shadow: 0 0 8px #00d4ff; animation: ai-pulse 2s ease-in-out infinite; }
@keyframes ai-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.ai-order-visual { display: flex; flex-direction: column; gap: 14px; }
.order-summary-bar { display: flex; align-items: center; gap: 16px; padding: 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.order-score-ring { position: relative; width: 56px; height: 56px; flex-shrink: 0; }
.score-svg { width: 56px; height: 56px; }
.score-num { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 17px; font-weight: 700; font-family: var(--font-display); }
.order-summary-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

.order-section { display: flex; flex-direction: column; gap: 6px; }
.order-section-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.section-icon { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.sla-icon { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.dispatch-icon { background: rgba(0,212,255,0.15); color: #00d4ff; }
.route-icon { background: rgba(0,255,136,0.15); color: #00ff88; }
.tip-icon { background: rgba(185,79,255,0.15); color: #b94fff; }

.order-card { padding: 10px 14px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); transition: all 0.2s ease; }
.order-card:hover { border-color: var(--border-hover); }
.order-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.order-tag { font-size: 12px; font-weight: 600; color: var(--text-primary); font-family: var(--font-mono); }
.vehicle-assign-tag { font-size: 11px; font-weight: 500; padding: 1px 8px; border-radius: 4px; background: rgba(0,212,255,0.12); color: #00d4ff; }
.sla-card { border-left: 3px solid #ff3b5c; }
.dispatch-card-item { border-left: 3px solid #00d4ff; }
.route-card-item { border-left: 3px solid #00ff88; }
.order-card-issue { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; line-height: 1.5; }
.order-card-suggestion { font-size: 12px; color: var(--text-tertiary); line-height: 1.5; }
.order-card-suggestion::before { content: '💡 '; }
.route-label { font-size: 12px; font-weight: 500; color: var(--text-primary); }
.saving-tag { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 4px; background: rgba(0,255,136,0.12); color: #00ff88; }

.eff-tip { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.tip-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(185,79,255,0.12); color: #b94fff; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.tip-text { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }

.od-dispatch-section { margin-top: 16px; }
.od-dispatch-options { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.od-vehicle-option { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 8px; cursor: pointer; transition: all 0.2s; }
.od-vehicle-option:hover { border-color: var(--border-hover); }
.od-vehicle-option.selected { border-color: #00d4ff; background: rgba(0,212,255,0.06); }
.od-vehicle-info { display: flex; align-items: center; gap: 16px; }
.od-vehicle-name { font-weight: 600; color: var(--text-primary); }
.od-vehicle-battery { font-size: 13px; color: #00ff88; }
.od-vehicle-distance { font-size: 13px; color: var(--text-tertiary); }
.od-vehicle-score { font-size: 13px; font-weight: 600; color: #00d4ff; }

.ai-loading-wrap { display: flex; align-items: center; justify-content: center; padding: 24px; }
.ai-loading-text { color: var(--text-tertiary); font-size: 13px; }
.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: 8px; border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }

/* ====== 订单详情弹窗样式 ====== */
.order-detail-dialog { display: flex; flex-direction: column; gap: 16px; }
.od-status-bar { display: flex; align-items: center; justify-content: center; gap: 0; padding: 20px 16px; background: var(--bg-raised); border-radius: 8px; border: 1px solid var(--border); }
.od-step { display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: 0.4; transition: opacity 0.3s; }
.od-step.active { opacity: 1; }
.od-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--bg-card); border: 2px solid var(--border); transition: all 0.3s; }
.od-step.active .od-dot { background: #00d4ff; border-color: #00d4ff; box-shadow: 0 0 8px rgba(0,212,255,0.4); }
.od-step span { font-size: 12px; color: var(--text-secondary); white-space: nowrap; }
.od-step.active span { color: var(--text-primary); font-weight: 600; }
.od-line { width: 50px; height: 2px; background: var(--border); margin: 0 4px; margin-bottom: 18px; transition: background 0.3s; }
.od-line.active { background: #00d4ff; }
.od-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.od-card { background: var(--bg-raised); border: 1px solid var(--border); border-radius: 8px; padding: 16px; }
.od-card-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; }
.od-info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.od-info-item { display: flex; flex-direction: column; gap: 4px; }
.od-info-label { font-size: 11px; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.5px; }
.od-info-item span:not(.od-info-label) { font-size: 13px; color: var(--text-primary); }
@media (max-width: 1024px) { .od-grid { grid-template-columns: 1fr; } }
</style>
