<template>
  <div class="order-detail-page" v-if="order">
    <PageHeader :title="order.orderNo" subtitle="订单详情">
      <template #actions>
        <el-button @click="router.back()">返回列表</el-button>
      </template>
    </PageHeader>

    <!-- 订单状态条 -->
    <div class="status-bar card">
      <div class="status-step" :class="{ active: isStepActive('pending') }">
        <div class="step-dot"></div>
        <span>待调度</span>
      </div>
      <div class="status-line" :class="{ active: isStepActive('dispatched') }"></div>
      <div class="status-step" :class="{ active: isStepActive('dispatched') }">
        <div class="step-dot"></div>
        <span>已调度</span>
      </div>
      <div class="status-line" :class="{ active: isStepActive('delivering') }"></div>
      <div class="status-step" :class="{ active: isStepActive('delivering') }">
        <div class="step-dot"></div>
        <span>配送中</span>
      </div>
      <div class="status-line" :class="{ active: isStepActive('signed') }"></div>
      <div class="status-step" :class="{ active: isStepActive('signed') }">
        <div class="step-dot"></div>
        <span>已签收</span>
      </div>
    </div>

    <div class="detail-grid">
      <!-- 基本信息 -->
      <div class="card detail-card">
        <div class="card-title">基本信息</div>
        <div class="info-grid">
          <div class="info-item"><span class="info-label">订单状态</span><span class="badge" :class="'badge-' + getStatusClass(order.status)">{{ statusLabel(order.status) }}</span></div>
          <div class="info-item"><span class="info-label">优先级</span><span class="badge" :class="'badge-' + order.priority">{{ priorityLabel(order.priority) }}</span></div>
          <div class="info-item"><span class="info-label">客户名称</span><span>{{ order.customerName }}</span></div>
          <div class="info-item"><span class="info-label">客户电话</span><span>{{ order.customerPhone }}</span></div>
          <div class="info-item"><span class="info-label">创建时间</span><span>{{ order.createdAt }}</span></div>
          <div class="info-item"><span class="info-label">更新时间</span><span>{{ order.updatedAt }}</span></div>
        </div>
      </div>

      <!-- 收件信息 -->
      <div class="card detail-card">
        <div class="card-title">收件信息</div>
        <div class="info-grid">
          <div class="info-item"><span class="info-label">收件人</span><span>{{ order.recipientName }}</span></div>
          <div class="info-item"><span class="info-label">收件电话</span><span>{{ order.recipientPhone }}</span></div>
          <div class="info-item full-width"><span class="info-label">收件地址</span><span>{{ order.recipientAddress }}</span></div>
        </div>
      </div>

      <!-- 货物信息 -->
      <div class="card detail-card">
        <div class="card-title">货物信息</div>
        <div class="info-grid">
          <div class="info-item"><span class="info-label">货物类型</span><span>{{ order.cargoType }}</span></div>
          <div class="info-item"><span class="info-label">重量</span><span>{{ order.cargoWeight }} kg</span></div>
          <div class="info-item"><span class="info-label">特殊要求</span><span>{{ order.specialRequirement || '无' }}</span></div>
        </div>
      </div>

      <!-- 配送信息 -->
      <div class="card detail-card">
        <div class="card-title">配送信息</div>
        <div class="info-grid">
          <div class="info-item"><span class="info-label">承诺送达</span><span>{{ order.estimatedDelivery }}</span></div>
          <div class="info-item"><span class="info-label">实际送达</span><span>{{ order.actualDelivery || '-' }}</span></div>
          <div class="info-item"><span class="info-label">分配车辆</span><span>{{ order.assignedVehicleName || '-' }}</span></div>
          <div class="info-item"><span class="info-label">SLA 状态</span>
            <span v-if="order.slaMet === true" class="badge badge-green">达标</span>
            <span v-else-if="order.slaMet === false" class="badge badge-red">超时</span>
            <span v-else>-</span>
          </div>
          <div class="info-item"><span class="info-label">配送成本</span><span>{{ order.cost ? '¥' + order.cost : '-' }}</span></div>
          <div class="info-item full-width" v-if="order.deliveryNote"><span class="info-label">配送备注</span><span>{{ order.deliveryNote }}</span></div>
        </div>
      </div>
    </div>

    <!-- 操作区 -->
    <div class="card action-card" v-if="canAct">
      <div class="card-title">操作</div>

      <!-- 调度操作 -->
      <div v-if="order.status === 'pending'" class="action-section">
        <div class="action-label">选择车辆进行调度</div>
        <div class="dispatch-options">
          <div v-for="v in recommendVehicles" :key="v.id" class="vehicle-option" :class="{ selected: selectedVehicle === v.id }" @click="selectedVehicle = v.id">
            <div class="vehicle-info">
              <span class="vehicle-name">{{ v.name }}</span>
              <span class="vehicle-battery">电量 {{ v.battery }}%</span>
              <span class="vehicle-distance">{{ v.distance }}</span>
            </div>
            <div class="vehicle-score">评分 {{ v.score }}</div>
          </div>
        </div>
        <el-button type="primary" :disabled="!selectedVehicle" @click="handleDispatch">确认调度</el-button>
      </div>

      <!-- 签收操作 -->
      <div v-if="order.status === 'delivering' || order.status === 'delivered'" class="action-section">
        <div class="action-label">签收确认</div>
        <el-form label-width="80px">
          <el-form-item label="签收方式">
            <el-radio-group v-model="signForm.method">
              <el-radio value="photo">拍照签收</el-radio>
              <el-radio value="otp">OTP 验证</el-radio>
              <el-radio value="signature">电子签名</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="signForm.note" type="textarea" :rows="2" placeholder="可选备注" />
          </el-form-item>
        </el-form>
        <div class="action-buttons">
          <el-button type="success" @click="handleSign">确认签收</el-button>
          <el-button type="danger" @click="showReturnDialog = true">异常退回</el-button>
        </div>
      </div>
    </div>

    <!-- 退回弹窗 -->
    <el-dialog v-model="showReturnDialog" title="异常退回" width="400px">
      <el-form label-width="80px">
        <el-form-item label="退回原因">
          <el-input v-model="returnReason" type="textarea" :rows="3" placeholder="请填写退回原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showReturnDialog = false">{{ t('common.cancel') }}</el-button>
        <el-button type="danger" @click="handleReturn">确认退回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useOrderStore } from '../../stores/order'
import PageHeader from '../../components/layout/PageHeader.vue'
import { t, locale } from '../../i18n'

const route = useRoute()
const router = useRouter()
const orderStore = useOrderStore()

const order = computed(() => orderStore.getOrderById(route.params.id as string))

const selectedVehicle = ref('')
const showReturnDialog = ref(false)
const returnReason = ref('')
const signForm = ref({ method: 'photo', note: '' })

const recommendVehicles = ref([
  { id: 'V004', name: '无人车-004', battery: 91, distance: '500m', score: 95 },
  { id: 'V007', name: '无人车-007', battery: 85, distance: '800m', score: 88 },
  { id: 'V001', name: '无人车-001', battery: 78, distance: '1.2km', score: 82 }
])

const canAct = computed(() => order.value && (order.value.status === 'pending' || order.value.status === 'delivering' || order.value.status === 'delivered'))

const statusOrder = ['pending', 'dispatched', 'picking', 'loaded', 'delivering', 'delivered', 'signed']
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

function isStepActive(step: string) {
  if (!order.value) return false
  const currentIdx = statusOrder.indexOf(order.value.status)
  const stepIdx = statusOrder.indexOf(step)
  if (order.value.status === 'returned' || order.value.status === 'cancelled') return step === 'pending'
  return stepIdx <= currentIdx
}

async function handleDispatch() {
  if (!order.value || !selectedVehicle.value) return
  await orderStore.dispatchOrderAction(order.value.id, selectedVehicle.value)
  selectedVehicle.value = ''
}

async function handleSign() {
  if (!order.value) return
  await orderStore.signOrderAction(order.value.id, signForm.value.method, signForm.value.note)
}

async function handleReturn() {
  if (!order.value) return
  await orderStore.returnOrderAction(order.value.id, returnReason.value)
  showReturnDialog.value = false
  returnReason.value = ''
}

onMounted(() => {
  if (!order.value) orderStore.fetchOrders()
})
</script>

<style scoped>
.order-detail-page { padding: 0 0 40px; animation: anim-fade-in 0.4s var(--ease-out); }

.card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 20px; margin-bottom: 10px; }
.card-title { font-size: 15px; font-weight: 600; color: var(--text-primary); margin-bottom: 16px; }

.status-bar { display: flex; align-items: center; justify-content: center; gap: 0; padding: 24px 20px; }
.status-step { display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: 0.4; transition: opacity 0.3s; }
.status-step.active { opacity: 1; }
.step-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--bg-raised); border: 2px solid var(--border); transition: all 0.3s; }
.status-step.active .step-dot { background: #00d4ff; border-color: #00d4ff; box-shadow: 0 0 8px rgba(0,212,255,0.4); }
.status-step span { font-size: 12px; color: var(--text-secondary); white-space: nowrap; }
.status-step.active span { color: var(--text-primary); font-weight: 600; }
.status-line { width: 60px; height: 2px; background: var(--border); margin: 0 4px; margin-bottom: 18px; transition: background 0.3s; }
.status-line.active { background: #00d4ff; }

.detail-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.detail-card { min-height: 0; }
.info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.info-item { display: flex; flex-direction: column; gap: 4px; }
.info-item.full-width { grid-column: 1 / -1; }
.info-label { font-size: 12px; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.5px; }
.info-item span:not(.info-label) { font-size: 14px; color: var(--text-primary); }

.action-card { border-color: rgba(0,212,255,0.3); }
.action-section { margin-top: 8px; }
.action-label { font-size: 13px; color: var(--text-secondary); margin-bottom: 12px; }
.action-buttons { display: flex; gap: 10px; margin-top: 12px; }

.dispatch-options { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.vehicle-option { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 8px; cursor: pointer; transition: all 0.2s; }
.vehicle-option:hover { border-color: var(--border-hover); }
.vehicle-option.selected { border-color: #00d4ff; background: rgba(0,212,255,0.06); }
.vehicle-info { display: flex; align-items: center; gap: 16px; }
.vehicle-name { font-weight: 600; color: var(--text-primary); }
.vehicle-battery { font-size: 13px; color: #00ff88; }
.vehicle-distance { font-size: 13px; color: var(--text-tertiary); }
.vehicle-score { font-size: 13px; font-weight: 600; color: #00d4ff; }

.badge { display: inline-flex; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
.badge-green { background: rgba(0,255,136,0.12); color: #00ff88; }
.badge-red { background: rgba(255,59,92,0.12); color: #ff3b5c; }
.badge-blue { background: rgba(0,212,255,0.12); color: #00d4ff; }
.badge-amber { background: rgba(255,171,64,0.12); color: #ffab40; }
.badge-teal { background: rgba(0,229,176,0.12); color: #00e5b0; }
.badge-cyan { background: rgba(0,212,255,0.12); color: #00d4ff; }
.badge-gray { background: rgba(128,128,128,0.12); color: #888; }
.badge-urgent { background: rgba(255,59,92,0.15); color: #ff3b5c; }
.badge-high { background: rgba(255,171,64,0.15); color: #ffab40; }
.badge-medium { background: rgba(0,212,255,0.15); color: #00d4ff; }
.badge-low { background: rgba(128,128,128,0.12); color: #888; }

@media (max-width: 1024px) { .detail-grid { grid-template-columns: 1fr; } }
</style>
