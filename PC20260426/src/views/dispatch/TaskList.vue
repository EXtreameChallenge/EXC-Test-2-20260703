<template>
  <div class="tasks-page">
    <PageHeader :title="t('nav.dispatch')" :subtitle="t('nav.dispatch')">
      <template #actions>
        <el-dropdown trigger="click" @command="handleCreateCommand">
          <button class="btn btn-primary"><Plus class="btn-icon" />新建任务 <ArrowDown class="btn-icon" /></button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="blank">{{ t('task.add') }}</el-dropdown-item>
              <el-dropdown-item command="template">从模板新建</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </template>
    </PageHeader>

    <!-- 统计卡片 -->
    <div class="stats-grid anim-stagger-child">
      <div class="stat-card stat-blue">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('dash.totalVehicles') }}</div><div class="stat-value">{{ stats.total }}</div></div><div class="stat-icon-wrapper icon-blue"><List class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('status.executing') }}</div><div class="stat-value">{{ stats.running }}</div></div><div class="stat-icon-wrapper icon-green"><VideoPlay class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('status.pending') }}</div><div class="stat-value">{{ stats.pending }}</div></div><div class="stat-icon-wrapper icon-orange"><Clock class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('status.completed') }}</div><div class="stat-value">{{ stats.completed }}</div></div><div class="stat-icon-wrapper icon-purple"><CircleCheck class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-red">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('status.cancelled') }}</div><div class="stat-value">{{ stats.cancelled }}</div></div><div class="stat-icon-wrapper icon-red"><CloseBold class="stat-icon-svg" /></div></div>
      </div>
      <div class="stat-card stat-cyan">
        <div class="stat-content"><div class="stat-info"><div class="stat-label">{{ t('analytics.completedOrders') }}</div><div class="stat-value">{{ stats.completionRate }}%</div></div><div class="stat-icon-wrapper icon-cyan"><TrendCharts class="stat-icon-svg" /></div></div>
      </div>
    </div>

    <!-- AI 智能调度建议 -->
    <div class="card ai-card anim-slide-up">
      <div class="ai-card-header">
        <div class="ai-card-title">
          <span class="ai-pulse-dot"></span>
          <span>QingClaw AI 智能调度建议</span>
        </div>
        <div class="ai-card-actions">
          <span v-if="aiDispatchTimestamp" class="ai-cache-time">上次更新：{{ aiDispatchTimestamp }}</span>
          <el-button text size="small" @click="refreshAIDispatch" :loading="aiDispatchLoading">
            {{ aiDispatchLoading ? 'AI 生成中...' : (aiDispatchResult ? '刷新AI建议' : '获取AI建议') }}
          </el-button>
        </div>
      </div>
      <!-- 真实AI生成的结果 - 图形化展示 -->
      <div v-if="aiDispatchResult && aiDispatchSource === 'ai'" class="ai-dispatch-visual">
        <div v-if="aiDispatchParsed.assignments && aiDispatchParsed.assignments.length" class="dispatch-assignments">
          <div class="dispatch-summary-bar">
            <span class="summary-icon">🎯</span>
            <span class="summary-text">{{ formatDispatchSummary(aiDispatchParsed) }}</span>
          </div>
          <div v-for="(a, i) in aiDispatchParsed.assignments" :key="i" class="dispatch-card">
            <div class="dispatch-card-header">
              <span class="vehicle-tag">{{ a.vehicleName }}</span>
              <span class="dispatch-arrow">→</span>
              <span class="task-tag">{{ a.taskName }}</span>
            </div>
            <div class="dispatch-reason">{{ a.reason }}</div>
          </div>
        </div>
        <div v-if="aiDispatchParsed.unassigned && aiDispatchParsed.unassigned.length" class="dispatch-warnings">
          <div class="warning-header">⚠️ 未分配任务</div>
          <div v-for="(u, i) in aiDispatchParsed.unassigned" :key="i" class="warning-item">
            <span>{{ u.taskId }}</span> - <span>{{ u.reason }}</span>
          </div>
        </div>
      </div>
      <!-- 加载中 -->
      <div v-else-if="aiDispatchLoading" class="ai-suggestions">
        <div class="ai-loading">正在生成AI调度建议...</div>
      </div>
      <!-- 无缓存，提示用户点击刷新 -->
      <div v-else class="ai-empty-hint">
        <span>💡</span>
        <span>点击右侧「获取AI建议」按钮，让 AI 为您生成最优调度方案</span>
      </div>
    </div>

    <!-- 批量操作栏 -->
    <div v-if="selectedRows.length > 0" class="batch-bar">
      <span class="batch-count">已选择 <strong>{{ selectedRows.length }}</strong> 条任务</span>
      <button class="btn btn-sm btn-secondary" @click="batchStart"><VideoPlay class="btn-icon" />批量执行</button>
      <button class="btn btn-sm btn-secondary" @click="batchCancel"><CloseBold class="btn-icon" />批量取消</button>
      <button class="btn btn-sm btn-danger" @click="batchDelete"><Delete class="btn-icon" />{{ t('common.delete') }}</button>
      <button class="btn btn-sm btn-ghost" @click="clearSelection">取消选择</button>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar anim-slide-up">
      <div class="search-box"><Search class="search-icon" /><input v-model="searchQuery" type="text" placeholder="搜索任务编号/名称..." class="search-input" /><button v-if="searchQuery" class="search-clear" @click="searchQuery = ''"><Close class="clear-icon" /></button></div>
      <el-select v-model="filterStatus" style="width: 120px"><el-option label="全部状态" value="all" /><el-option :label="t('status.executing')" value="running" /><el-option label="待执行" value="pending" /><el-option :label="t('status.confirmed')" value="confirmed" /><el-option :label="t('status.completed')" value="completed" /><el-option :label="t('status.cancelled')" value="cancelled" /></el-select>
      <el-select v-model="filterPriority" style="width: 120px"><el-option label="全部优先级" value="all" /><el-option label="紧急" value="urgent" /><el-option :label="t('task.high')" value="high" /><el-option :label="t('task.medium')" value="medium" /><el-option :label="t('task.low')" value="low" /></el-select>
      <button class="btn btn-secondary" @click="handleReset">{{ t('common.reset') }}</button>
    </div>

    <!-- 任务表格 -->
    <div class="card">
      <el-table v-if="filteredTasks.length > 0" ref="tableRef" :data="filteredTasks" stripe style="width: 100%"
        :header-cell-style="{ background: 'var(--bg-raised)', color: 'var(--text-secondary)' }"
        @selection-change="handleSelectionChange" row-key="id">
        <el-table-column type="selection" width="45" />
        <el-table-column prop="id" label="编号" width="90">
          <template #default="{ row }"><span class="td-id">{{ row.id }}</span></template>
        </el-table-column>
        <el-table-column prop="name" label="任务名称" min-width="150">
          <template #default="{ row }"><span class="td-name">{{ row.name }}</span></template>
        </el-table-column>
        <el-table-column prop="priority" :label="t('task.priority')" width="100" sortable :sort-method="(a: any, b: any) => priorityOrder(a.priority) - priorityOrder(b.priority)">
          <template #default="{ row }"><span class="badge" :class="priorityBadgeClass(row.priority)">{{ priorityText(row.priority) }}</span></template>
        </el-table-column>
        <el-table-column prop="status" :label="t('task.status')" width="110">
          <template #default="{ row }"><span class="badge status-badge" :class="statusBadgeClass(row.status)"><span class="status-dot"></span>{{ statusText(row.status) }}</span></template>
        </el-table-column>
        <el-table-column prop="vehicle" label="执行车辆" width="110">
          <template #default="{ row }"><span class="td-secondary">{{ row.vehicle }}</span></template>
        </el-table-column>
        <el-table-column prop="startTime" label="开始时间" width="150" sortable>
          <template #default="{ row }"><span class="td-time">{{ row.startTime }}</span></template>
        </el-table-column>
        <el-table-column prop="progress" label="进度" width="150">
          <template #default="{ row }"><div class="progress-bar"><div class="progress-fill" :style="{ width: row.progress + '%' }"></div><span class="progress-text">{{ row.progress }}%</span></div></template>
        </el-table-column>
        <el-table-column :label="t('common.action')" width="150" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <button class="action-btn view" @click="viewTask(row)" title="查看"><View class="action-icon" /></button>
              <button class="action-btn edit" @click="openEditDialog(row)" title="编辑"><Edit class="action-icon" /></button>
              <button v-if="row.status === 'pending'" class="action-btn run" @click="runTask(row)" title="执行"><VideoPlay class="action-icon" /></button>
              <button v-if="row.status === 'running'" class="action-btn cancel" @click="cancelTask(row)" title="取消"><CloseBold class="action-icon" /></button>
              <button class="action-btn delete" @click="deleteTask(row)" title="删除"><Delete class="action-icon" /></button>
            </div>
          </template>
        </el-table-column>
        <el-table-column type="expand" width="1">
          <template #default="{ row }">
            <div class="expand-content">
              <span v-if="row.description" class="expand-desc">{{ row.description }}</span>
              <span v-else class="expand-empty">暂无描述</span>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <div class="empty-icon"><List :size="48" /></div>
        <h3 class="empty-title">暂无任务数据</h3>
        <p class="empty-desc">创建您的第一个调度任务，开始管理无人车队</p>
        <button class="btn btn-primary empty-action" @click="openCreateDialog"><Plus class="btn-icon" />{{ t('task.add') }}</button>
      </div>
    </div>

    <!-- 任务统计 -->
    <div class="section-title">任务统计</div>
    <div class="stats-row">
      <div class="stats-panel glass-card">
        <h3 class="panel-title">状态分布</h3>
        <div class="distribution-list">
          <div class="dist-item" v-for="item in statusDistribution" :key="item.label">
            <div class="dist-info">
              <span class="badge status-badge" :class="item.badgeClass"><span class="status-dot"></span>{{ item.label }}</span>
              <span class="dist-count">{{ item.count }}</span>
            </div>
            <div class="dist-bar"><div class="dist-fill" :style="{ width: item.percent + '%', background: item.color }"></div></div>
            <span class="dist-percent">{{ item.percent }}%</span>
          </div>
        </div>
      </div>
      <div class="stats-panel glass-card">
        <h3 class="panel-title">优先级分布</h3>
        <div class="distribution-list">
          <div class="dist-item" v-for="item in priorityDistribution" :key="item.label">
            <div class="dist-info">
              <span class="badge" :class="item.badgeClass">{{ item.label }}</span>
              <span class="dist-count">{{ item.count }}</span>
            </div>
            <div class="dist-bar"><div class="dist-fill" :style="{ width: item.percent + '%', background: item.color }"></div></div>
            <span class="dist-percent">{{ item.percent }}%</span>
          </div>
        </div>
      </div>
    </div>
    <div class="stats-row">
      <div class="stats-panel glass-card">
        <h3 class="panel-title">今日概况</h3>
        <div class="today-grid">
          <div class="today-item"><span class="today-label">今日创建</span><span class="today-value">{{ todayStats.created }}</span></div>
          <div class="today-item"><span class="today-label">今日完成</span><span class="today-value" style="color: var(--status-green)">{{ todayStats.completed }}</span></div>
          <div class="today-item"><span class="today-label">今日取消</span><span class="today-value" style="color: var(--status-red)">{{ todayStats.cancelled }}</span></div>
          <div class="today-item"><span class="today-label">平均耗时</span><span class="today-value" style="color: var(--neon-blue)">{{ todayStats.avgTime }}</span></div>
        </div>
      </div>
      <div class="stats-panel glass-card">
        <h3 class="panel-title">最近完成</h3>
        <div v-if="recentCompleted.length > 0" class="recent-list">
          <div class="recent-item" v-for="t in recentCompleted" :key="t.id">
            <div class="recent-info">
              <span class="recent-name">{{ t.name }}</span>
              <span class="recent-time">{{ t.completedTime || t.startTime }}</span>
            </div>
            <span class="badge" :class="priorityBadgeClass(t.priority)">{{ priorityText(t.priority) }}</span>
          </div>
        </div>
        <div v-else class="empty-mini">暂无已完成任务</div>
      </div>
    </div>

    <!-- 任务模板 -->
    <div class="section-title">任务模板</div>
    <div class="template-grid">
      <div class="template-card glass-card" v-for="tpl in templates" :key="tpl.id">
        <div class="tpl-header">
          <span class="tpl-name">{{ tpl.name }}</span>
          <span class="badge" :class="priorityBadgeClass(tpl.priority)">{{ priorityText(tpl.priority) }}</span>
        </div>
        <div class="tpl-fields">
          <div class="tpl-field"><span class="tpl-label">货物类型</span><span class="tpl-value">{{ tpl.cargoType }}</span></div>
          <div class="tpl-field"><span class="tpl-label">目的地</span><span class="tpl-value">{{ tpl.destination }}</span></div>
          <div v-if="tpl.description" class="tpl-field"><span class="tpl-label">描述</span><span class="tpl-value">{{ tpl.description }}</span></div>
        </div>
        <div class="tpl-actions">
          <button class="btn btn-sm btn-primary" @click="useTemplate(tpl)">使用模板</button>
          <button class="btn btn-sm btn-danger" @click="deleteTemplate(tpl)">{{ t('common.delete') }}</button>
        </div>
      </div>
    </div>

    <!-- 创建任务对话框 -->
    <el-dialog v-model="showCreate" title="新建调度任务" width="500px" :close-on-click-modal="false">
      <el-form :model="createForm" label-position="top">
        <el-form-item label="任务名称"><el-input v-model="createForm.name" placeholder="请输入任务名称" /></el-form-item>
        <el-form-item label="目的地">
          <AddressPicker
            v-model="createForm.locationId"
            :types="['delivery', 'charging', 'depot', 'landmark']"
            placeholder="选择目的地"
            @location-change="onTaskLocationChange"
          />
        </el-form-item>
        <el-form-item label="路线规划（选填）">
          <RouteMapPicker
            @update:originLat="createForm.originLat = $event"
            @update:originLng="createForm.originLng = $event"
            @update:destLat="createForm.destLat = $event"
            @update:destLng="createForm.destLng = $event"
          />
        </el-form-item>
        <el-form-item label="货物类型">
          <el-select v-model="createForm.cargoType" placeholder="请选择货物类型" style="width:100%">
            <el-option label="快递包裹" value="快递包裹" /><el-option label="餐饮外卖" value="餐饮外卖" /><el-option label="生活用品" value="生活用品" /><el-option label="医疗用品" value="医疗用品" /><el-option label="工业零件" value="工业零件" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('task.priority')">
          <el-select v-model="createForm.priority" style="width:100%">
            <el-option label="紧急" value="urgent" /><el-option :label="t('task.high')" value="high" /><el-option :label="t('task.medium')" value="medium" /><el-option :label="t('task.low')" value="low" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行时间"><el-date-picker v-model="createForm.executeTime" type="datetime" placeholder="选择执行时间" style="width:100%" /></el-form-item>
        <el-form-item label="分配车辆">
          <el-select v-model="createForm.vehicleId" placeholder="请选择车辆" style="width:100%" clearable>
            <el-option v-for="v in availableVehicles" :key="v.id" :label="`${v.name} (${v.id})`" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="任务描述"><el-input v-model="createForm.description" type="textarea" :rows="3" placeholder="请输入任务描述（选填）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">创建任务</el-button>
      </template>
    </el-dialog>

    <!-- 任务详情对话框 -->
    <el-dialog v-model="showDetail" title="任务详情" width="560px">
      <div v-if="detailTask" class="detail-content">
        <div class="detail-header">
          <span class="detail-name">{{ detailTask.name }}</span>
          <span class="badge" :class="priorityBadgeClass(detailTask.priority)">{{ priorityText(detailTask.priority) }}</span>
          <span class="badge status-badge" :class="statusBadgeClass(detailTask.status)"><span class="status-dot"></span>{{ statusText(detailTask.status) }}</span>
        </div>
        <div class="detail-id">{{ detailTask.id }}</div>
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-label">目的地</span><span class="detail-value">{{ detailTask.destination || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">货物类型</span><span class="detail-value">{{ detailTask.cargoType || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">执行车辆</span><span class="detail-value">{{ detailTask.vehicle || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">执行时间</span><span class="detail-value">{{ detailTask.startTime || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">创建时间</span><span class="detail-value">{{ detailTask.createdAt || '-' }}</span></div>
          <div v-if="detailTask.completedTime" class="detail-item"><span class="detail-label">完成时间</span><span class="detail-value">{{ detailTask.completedTime }}</span></div>
        </div>
        <div v-if="detailTask.description" class="detail-desc">
          <span class="detail-label">任务描述</span>
          <p class="detail-desc-text">{{ detailTask.description }}</p>
        </div>
        <div class="detail-progress">
          <span class="detail-label">进度</span>
          <div class="progress-bar"><div class="progress-fill" :style="{ width: detailTask.progress + '%' }"></div><span class="progress-text">{{ detailTask.progress }}%</span></div>
        </div>
        <div class="detail-log">
          <span class="detail-label">执行日志</span>
          <div class="log-timeline">
            <div class="log-entry" v-for="(log, idx) in taskLogs" :key="idx">
              <span class="log-time">{{ log.time }}</span>
              <span class="log-dot" :class="log.type"></span>
              <span class="log-msg">{{ log.message }}</span>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="saveAsTemplate(detailTask)">保存为模板</el-button>
        <el-button @click="showDetail = false">关闭</el-button>
        <el-button type="primary" @click="openEditDialog(detailTask)">{{ t('common.edit') }}</el-button>
        <el-button v-if="detailTask?.status === 'pending'" type="success" @click="runTask(detailTask); showDetail = false">开始执行</el-button>
        <el-button v-if="detailTask?.status === 'running'" type="warning" @click="cancelTask(detailTask); showDetail = false">取消任务</el-button>
      </template>
    </el-dialog>

    <!-- 编辑任务对话框 -->
    <el-dialog v-model="showEdit" title="编辑任务" width="500px" :close-on-click-modal="false">
      <el-form :model="editForm" label-position="top">
        <el-form-item label="任务名称"><el-input v-model="editForm.name" placeholder="请输入任务名称" /></el-form-item>
        <el-form-item label="目的地">
          <AddressPicker
            v-model="editForm.locationId"
            :types="['delivery', 'charging', 'depot', 'landmark']"
            placeholder="选择目的地"
            @location-change="(loc) => { editForm.destination = loc.name }"
          />
        </el-form-item>
        <el-form-item label="货物类型">
          <el-select v-model="editForm.cargoType" placeholder="请选择货物类型" style="width:100%">
            <el-option label="快递包裹" value="快递包裹" /><el-option label="餐饮外卖" value="餐饮外卖" /><el-option label="生活用品" value="生活用品" /><el-option label="医疗用品" value="医疗用品" /><el-option label="工业零件" value="工业零件" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('task.priority')">
          <el-select v-model="editForm.priority" style="width:100%">
            <el-option label="紧急" value="urgent" /><el-option :label="t('task.high')" value="high" /><el-option :label="t('task.medium')" value="medium" /><el-option :label="t('task.low')" value="low" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行时间"><el-date-picker v-model="editForm.executeTime" type="datetime" placeholder="选择执行时间" style="width:100%" /></el-form-item>
        <el-form-item label="分配车辆">
          <el-select v-model="editForm.vehicleId" placeholder="请选择车辆" style="width:100%" clearable>
            <el-option v-for="v in availableVehicles" :key="v.id" :label="`${v.name} (${v.id})`" :value="v.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="任务描述"><el-input v-model="editForm.description" type="textarea" :rows="3" placeholder="请输入任务描述（选填）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEdit = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" :loading="submitting" @click="handleEdit">保存修改</el-button>
      </template>
    </el-dialog>

    <!-- 模板选择对话框 -->
    <el-dialog v-model="showTemplatePicker" title="从模板新建" width="480px">
      <div class="picker-list">
        <div class="picker-item" v-for="tpl in templates" :key="tpl.id" @click="pickTemplate(tpl)">
          <div class="picker-info">
            <span class="picker-name">{{ tpl.name }}</span>
            <span class="picker-desc">{{ tpl.cargoType }} | {{ tpl.destination }} | {{ priorityText(tpl.priority) }}</span>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { Plus, Search, Close, View, VideoPlay, CloseBold, Delete, List, Clock, CircleCheck, Edit, ArrowDown, TrendCharts } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTaskStore } from '../../stores/task'
import { useVehicleStore } from '../../stores/vehicle'
import { generateDispatchPlan } from '../../api/glm'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import PageHeader from '../../components/layout/PageHeader.vue'
import RouteMapPicker from '../../components/fleet/RouteMapPicker.vue'
import AddressPicker from '../../components/common/AddressPicker.vue'
import { LOCATIONS } from '../../data/locations'
import { useAIResult } from '../../composables/useAIResult'
import { t, locale } from '../../i18n'

const vehicleStore = useVehicleStore()
const taskStore = useTaskStore()
const aiResult = useAIResult('dispatch')
const searchQuery = ref('')
const filterStatus = ref('all')
const filterPriority = ref('all')
const showCreate = ref(false)
const showDetail = ref(false)
const showEdit = ref(false)
const showTemplatePicker = ref(false)
const submitting = ref(false)
const detailTask = ref<any>(null)
const tableRef = ref<any>(null)
const selectedRows = ref<any[]>([])

const aiDispatchLoading = ref(false)
const aiDispatchResult = ref(aiResult.getCachedResult() || '')
const aiDispatchSource = ref<'demo' | 'ai'>(aiResult.hasCachedResult() ? 'ai' : 'demo')
const aiDispatchTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))
const aiDispatchParsed = ref<any>({})

// 初始化时解析缓存的调度结果
if (aiDispatchResult.value && aiDispatchSource.value === 'ai') {
  try {
    const parsed = JSON.parse(aiDispatchResult.value)
    aiDispatchParsed.value = parsed
  } catch {}
}

function formatCacheTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

function formatDispatchSummary(parsed: any) {
  const s = parsed.summary
  if (typeof s === 'string' && s.trim()) return s
  if (s && typeof s === 'object') {
    const t = s.totalTasks ?? s.total ?? '?'
    const a = s.assignedTasks ?? s.assigned ?? '?'
    const u = s.unassignedTasks ?? s.unassigned ?? '?'
    return `共 ${t} 个任务，已分配 ${a} 个，未分配 ${u} 个`
  }
  return `建议分配 ${parsed.assignments?.length || 0} 个任务`
}

function renderMD(text: string) {
  return DOMPurify.sanitize(marked.parse(text) as string)
}

async function refreshAIDispatch() {
  aiDispatchLoading.value = true
  try {
    console.log('[TaskList] 开始调用AI调度建议')
    const result = await generateDispatchPlan(taskStore.taskList, vehicleStore.vehicleList)
    console.log('[TaskList] AI调度建议返回:', result)
    if (result) {
      aiDispatchParsed.value = result
      aiDispatchResult.value = result.summary || JSON.stringify(result)
      aiDispatchSource.value = 'ai'
      aiResult.setCachedResult(JSON.stringify(result))
      aiDispatchTimestamp.value = formatCacheTime(Date.now())
      ElMessage.success('AI调度建议已生成')
    } else {
      ElMessage.info('当前没有待分配任务或可用车辆')
    }
  } catch (e: any) {
    console.error('[TaskList] AI 调度建议失败:', e)
    ElMessage.error('AI 调度建议获取失败: ' + (e.message || '请检查 GLM API 连接'))
  } finally {
    aiDispatchLoading.value = false
  }
}

const createForm = reactive({ name: '', destination: '', locationId: '', cargoType: '', executeTime: '', vehicleId: '', priority: 'medium', description: '', originLat: null as number | null, originLng: null as number | null, destLat: null as number | null, destLng: null as number | null })

function onTaskLocationChange(loc: any) {
  createForm.destination = loc.name
  createForm.destLat = loc.lat
  createForm.destLng = loc.lng
}
const editForm = reactive({ name: '', destination: '', locationId: '', cargoType: '', priority: 'medium' as string, executeTime: '', vehicleId: '', description: '' })
const availableVehicles = computed(() => vehicleStore.vehicleList.filter(v => v.status === 'standby'))

const taskStatusMap: Record<string, string> = { pending: 'pending', confirmed: 'confirmed', executing: 'running', completed: 'completed', cancelled: 'cancelled' }

const tasks = computed(() => taskStore.taskList.map(t => ({
  ...t,
  status: taskStatusMap[t.status] || t.status,
  vehicle: t.vehicleName || t.vehicleId || '-',
  startTime: t.executeTime || t.createdAt,
  progress: t.progress ?? (t.status === 'completed' ? 100 : t.status === 'executing' ? 50 : t.status === 'confirmed' ? 10 : 0),
  priority: t.priority || 'medium'
})))

const stats = computed(() => {
  const total = tasks.value.length
  const running = tasks.value.filter(t => t.status === 'running').length
  const pending = tasks.value.filter(t => t.status === 'pending' || t.status === 'confirmed').length
  const completed = tasks.value.filter(t => t.status === 'completed').length
  const cancelled = tasks.value.filter(t => t.status === 'cancelled').length
  const effective = total - cancelled
  const completionRate = effective > 0 ? Math.round(completed / effective * 100) : 0
  return { total, running, pending, completed, cancelled, completionRate }
})

const filteredTasks = computed(() => {
  let r = tasks.value
  if (searchQuery.value) { const q = searchQuery.value.toLowerCase(); r = r.filter(t => t.id.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)) }
  if (filterStatus.value !== 'all') r = r.filter(t => t.status === filterStatus.value)
  if (filterPriority.value !== 'all') r = r.filter(t => t.priority === filterPriority.value)
  return r
})

const statusDistribution = computed(() => {
  const total = tasks.value.length || 1
  const items = [
    { label: '执行中', count: stats.value.running, color: 'var(--status-green)', badgeClass: 'badge-green' },
    { label: '待执行', count: stats.value.pending, color: 'var(--status-orange)', badgeClass: 'badge-yellow' },
    { label: '已完成', count: stats.value.completed, color: 'var(--neon-blue)', badgeClass: 'badge-blue' },
    { label: '已取消', count: stats.value.cancelled, color: 'var(--text-disabled)', badgeClass: 'badge-default' },
  ]
  return items.map(i => ({ ...i, percent: Math.round(i.count / total * 100) }))
})

const priorityDistribution = computed(() => {
  const total = tasks.value.length || 1
  const items = [
    { label: '紧急', count: tasks.value.filter(t => t.priority === 'urgent').length, color: 'var(--status-red)', badgeClass: 'badge-red' },
    { label: '高', count: tasks.value.filter(t => t.priority === 'high').length, color: 'var(--status-orange)', badgeClass: 'badge-yellow' },
    { label: '中', count: tasks.value.filter(t => t.priority === 'medium').length, color: 'var(--neon-blue)', badgeClass: 'badge-blue' },
    { label: '低', count: tasks.value.filter(t => t.priority === 'low').length, color: 'var(--text-disabled)', badgeClass: 'badge-default' },
  ]
  return items.map(i => ({ ...i, percent: Math.round(i.count / total * 100) }))
})

const todayStats = computed(() => {
  const today = new Date().toISOString().slice(0, 10)
  const created = tasks.value.filter(t => t.createdAt?.startsWith(today)).length
  const completed = tasks.value.filter(t => t.status === 'completed' && (t.completedTime?.startsWith(today) || t.startTime?.startsWith(today))).length
  const cancelled = tasks.value.filter(t => t.status === 'cancelled').length
  return { created, completed, cancelled, avgTime: '28分钟' }
})

const recentCompleted = computed(() => tasks.value.filter(t => t.status === 'completed').slice(0, 5))

const taskLogs = computed(() => {
  if (!detailTask.value) return []
  const task = detailTask.value
  const logs = [{ time: task.createdAt || '-', message: `任务创建: ${task.name}`, type: 'info' }]
  if (task.vehicle && task.vehicle !== '-') logs.push({ time: task.startTime || '-', message: `分配车辆: ${task.vehicle}`, type: 'info' })
  if (task.status === 'running' || task.status === 'completed') logs.push({ time: task.startTime || '-', message: '任务开始执行', type: 'success' })
  if (task.status === 'completed') logs.push({ time: task.completedTime || task.startTime || '-', message: '任务执行完成', type: 'success' })
  if (task.status === 'cancelled') logs.push({ time: task.startTime || '-', message: '任务已取消', type: 'warning' })
  return logs
})

const templates = reactive([
  { id: 'TPL001', name: '快递配送模板', cargoType: '快递包裹', destination: '香江路商圈', priority: 'medium', description: '标准快递配送任务' },
  { id: 'TPL002', name: '医疗紧急配送', cargoType: '医疗用品', destination: '西海岸新区人民医院', priority: 'urgent', description: '紧急医疗物资配送' },
  { id: 'TPL003', name: '餐饮外卖配送', cargoType: '餐饮外卖', destination: '万达广场', priority: 'high', description: '餐饮外卖定时配送' },
])

function priorityText(p: string) { return { urgent: '紧急', high: '高', medium: '中', low: '低' }[p] || p }
function priorityBadgeClass(p: string) { return { urgent: 'badge-red', high: 'badge-yellow', medium: 'badge-blue', low: 'badge-default' }[p] || 'badge-default' }
function priorityOrder(p: string) { return { urgent: 0, high: 1, medium: 2, low: 3 }[p] ?? 4 }
function statusText(s: string) { return { running: '执行中', pending: '待执行', confirmed: '已确认', completed: '已完成', cancelled: '已取消' }[s] || s }
function statusBadgeClass(s: string) { return { running: 'badge-green', pending: 'badge-yellow', confirmed: 'badge-blue', completed: 'badge-blue', cancelled: 'badge-default' }[s] || 'badge-default' }
function handleReset() { searchQuery.value = ''; filterStatus.value = 'all'; filterPriority.value = 'all' }
function handleSelectionChange(rows: any[]) { selectedRows.value = rows }
function clearSelection() { tableRef.value?.clearSelection(); selectedRows.value = [] }

function handleCreateCommand(cmd: string) {
  if (cmd === 'blank') openCreateDialog()
  else showTemplatePicker.value = true
}
function openCreateDialog() {
  createForm.name = ''; createForm.destination = ''; createForm.cargoType = ''; createForm.executeTime = ''; createForm.vehicleId = ''; createForm.priority = 'medium'; createForm.description = ''; createForm.originLat = null; createForm.originLng = null; createForm.destLat = null; createForm.destLng = null
  showCreate.value = true
}
async function handleCreate() {
  if (!createForm.name || !createForm.destination) { ElMessage.warning('请填写任务名称和目的地'); return }
  if (submitting.value) return
  submitting.value = true
  try {
    await taskStore.addTask({
      name: createForm.name, status: 'pending', destination: createForm.destination, cargoType: createForm.cargoType,
      vehicleId: createForm.vehicleId || undefined,
      vehicleName: createForm.vehicleId ? availableVehicles.value.find(v => v.id === createForm.vehicleId)?.name : undefined,
      executeTime: createForm.executeTime ? new Date(createForm.executeTime).toLocaleString() : '',
      priority: createForm.priority as any, description: createForm.description,
      originLat: createForm.originLat, originLng: createForm.originLng,
      destLat: createForm.destLat, destLng: createForm.destLng
    })
    showCreate.value = false; ElMessage.success('任务创建成功')
  } catch { ElMessage.error('创建任务失败') } finally { submitting.value = false }
}

function useTemplate(tpl: any) {
  createForm.name = tpl.name; createForm.destination = tpl.destination; createForm.cargoType = tpl.cargoType; createForm.priority = tpl.priority; createForm.description = tpl.description || ''
  createForm.executeTime = ''; createForm.vehicleId = ''
  showCreate.value = true
}
function pickTemplate(tpl: any) { showTemplatePicker.value = false; useTemplate(tpl) }
function deleteTemplate(tpl: any) {
  const idx = templates.findIndex(t => t.id === tpl.id)
  if (idx !== -1) { templates.splice(idx, 1); ElMessage.success('模板已删除') }
}
function saveAsTemplate(task: any) {
  if (!task) return
  templates.push({
    id: `TPL${Date.now()}`, name: `${task.name}模板`, cargoType: task.cargoType, destination: task.destination,
    priority: task.priority, description: task.description || ''
  })
  ElMessage.success('已保存为模板')
}

function viewTask(t: any) { detailTask.value = t; showDetail.value = true }
function openEditDialog(t: any) {
  editForm.name = t.name; editForm.destination = t.destination; editForm.cargoType = t.cargoType; editForm.priority = t.priority || 'medium'
  editForm.executeTime = t.executeTime; editForm.vehicleId = t.vehicleId || ''; editForm.description = t.description || ''
  const matchLoc = LOCATIONS.find(l => l.name === t.destination)
  editForm.locationId = matchLoc?.id || ''
  detailTask.value = t; showEdit.value = true
}
async function handleEdit() {
  if (!editForm.name || !editForm.destination) { ElMessage.warning('请填写任务名称和目的地'); return }
  if (submitting.value) return
  submitting.value = true
  try {
    await taskStore.updateTask(detailTask.value.id, {
      name: editForm.name, destination: editForm.destination, cargoType: editForm.cargoType,
      priority: editForm.priority as any,
      executeTime: editForm.executeTime ? new Date(editForm.executeTime).toLocaleString() : '',
      description: editForm.description
    })
    if (editForm.vehicleId && editForm.vehicleId !== detailTask.value.vehicleId) {
      await taskStore.assignVehicle(detailTask.value.id, editForm.vehicleId)
      const v = availableVehicles.value.find(v => v.id === editForm.vehicleId)
      const task = taskStore.taskList.find(t => t.id === detailTask.value.id)
      if (task && v) task.vehicleName = v.name
    }
    showEdit.value = false; showDetail.value = false; ElMessage.success('任务更新成功')
  } catch { ElMessage.error('更新任务失败') } finally { submitting.value = false }
}

async function runTask(t: any) { try { await taskStore.updateTaskStatus(t.id, 'executing'); ElMessage.success('任务已开始执行') } catch { ElMessage.error('执行任务失败') } }
async function cancelTask(t: any) { try { await taskStore.updateTaskStatus(t.id, 'cancelled'); ElMessage.warning('任务已取消') } catch { ElMessage.error('取消任务失败') } }
async function deleteTask(t: any) { try { await ElMessageBox.confirm(`确定删除任务 "${t.name}" 吗？`, '删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }); await taskStore.deleteTask(t.id); ElMessage.success('任务已删除') } catch (e: any) { if (e !== 'cancel' && e?.message !== 'cancel') ElMessage.error('删除失败') } }

async function batchStart() {
  const pending = selectedRows.value.filter(r => r.status === 'pending')
  if (pending.length === 0) { ElMessage.warning('选中的任务中没有待执行的任务'); return }
  for (const t of pending) { try { await taskStore.updateTaskStatus(t.id, 'executing') } catch {} }
  clearSelection(); ElMessage.success(`已批量执行 ${pending.length} 个任务`)
}
async function batchCancel() {
  const running = selectedRows.value.filter(r => r.status === 'running')
  if (running.length === 0) { ElMessage.warning('选中的任务中没有执行中的任务'); return }
  for (const t of running) { try { await taskStore.updateTaskStatus(t.id, 'cancelled') } catch {} }
  clearSelection(); ElMessage.success(`已批量取消 ${running.length} 个任务`)
}
async function batchDelete() {
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${selectedRows.value.length} 个任务吗？`, '批量删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    for (const t of selectedRows.value) { try { await taskStore.deleteTask(t.id) } catch {} }
    clearSelection(); ElMessage.success('批量删除完成')
  } catch {}
}

onMounted(() => { taskStore.fetchTasks() })
</script>

<style scoped>
.tasks-page { padding: 0 0 40px; animation: anim-fade-in var(--duration-slow) var(--ease-out); }

.btn { display: flex; align-items: center; gap: var(--sp-2); padding: 10px var(--sp-4); border-radius: var(--radius-md); font-size: var(--text-base); font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); border: none; }
.btn-primary { background: var(--accent); color: white; box-shadow: 0 4px 16px rgba(0, 212, 255, 0.3); }
.btn-primary:hover { background: var(--accent-hover); box-shadow: 0 6px 20px rgba(0, 212, 255, 0.4); }
.btn-secondary { background: var(--bg-raised); color: var(--text-primary); border: 1px solid var(--border); }
.btn-secondary:hover { background: var(--bg-overlay); border-color: var(--border-hover); }
.btn-danger { background: rgba(255, 59, 92, 0.12); color: var(--status-red); border: 1px solid rgba(255, 59, 92, 0.2); }
.btn-danger:hover { background: rgba(255, 59, 92, 0.2); }
.btn-ghost { background: transparent; color: var(--text-tertiary); border: none; }
.btn-ghost:hover { color: var(--text-primary); }
.btn-sm { padding: 6px var(--sp-3); font-size: var(--text-sm); }
.btn-icon { width: 16px; height: 16px; }

.stats-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: var(--sp-4); margin-bottom: var(--sp-5); }
.stat-card { background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--sp-4); position: relative; overflow: hidden; transition: all var(--duration-normal) var(--ease-out); }
.stat-card:hover { transform: translateY(-2px); border-color: var(--border-hover); }
.stat-blue { border-top: 2px solid var(--neon-blue); box-shadow: 0 -4px 20px rgba(0, 212, 255, 0.08); }
.stat-green { border-top: 2px solid var(--status-green); box-shadow: 0 -4px 20px rgba(0, 255, 136, 0.08); }
.stat-orange { border-top: 2px solid var(--status-orange); box-shadow: 0 -4px 20px rgba(255, 149, 0, 0.08); }
.stat-purple { border-top: 2px solid var(--neon-purple); box-shadow: 0 -4px 20px rgba(185, 79, 255, 0.08); }
.stat-red { border-top: 2px solid var(--status-red); box-shadow: 0 -4px 20px rgba(255, 59, 92, 0.08); }
.stat-cyan { border-top: 2px solid #00e5ff; box-shadow: 0 -4px 20px rgba(0, 229, 255, 0.08); }
.stat-content { display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 1; }
.stat-label { font-size: var(--text-sm); color: var(--text-tertiary); margin-bottom: var(--sp-2); text-transform: uppercase; letter-spacing: 0.5px; }
.stat-value { font-family: var(--font-display); font-size: 24px; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
.stat-icon-wrapper { width: 40px; height: 40px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; }
.stat-icon-svg { width: 20px; height: 20px; }
.icon-blue { background: var(--accent-muted); color: var(--neon-blue); }
.icon-green { background: rgba(0, 255, 136, 0.1); color: var(--status-green); }
.icon-orange { background: rgba(255, 149, 0, 0.1); color: var(--status-orange); }
.icon-purple { background: rgba(185, 79, 255, 0.1); color: var(--neon-purple); }
.icon-red { background: rgba(255, 59, 92, 0.1); color: var(--status-red); }
.icon-cyan { background: rgba(0, 229, 255, 0.1); color: #00e5ff; }

.section-title { font-size: 16px; font-weight: 600; color: var(--text-primary); margin: var(--sp-6) 0 var(--sp-3) 0; }

.batch-bar { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-3) var(--sp-4); margin: var(--sp-4) 0; background: var(--accent-muted); border: 1px solid rgba(0, 212, 255, 0.2); border-radius: var(--radius-md); }
.batch-count { font-size: var(--text-sm); color: var(--text-secondary); margin-right: auto; }
.batch-count strong { color: var(--neon-blue); }

.filter-bar { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-4) 0; }
.search-box { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
.search-icon { position: absolute; left: 14px; color: var(--text-tertiary); width: 16px; height: 16px; z-index: 1; }
.search-input { width: 100%; height: 40px; padding: 0 36px 0 40px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: var(--text-base); outline: none; transition: all var(--duration-normal) var(--ease-out); }
.search-input:focus { border-color: var(--border-accent); background: var(--accent-muted); }
.search-input::placeholder { color: var(--text-disabled); }
.search-clear { position: absolute; right: 10px; background: none; border: none; color: var(--text-tertiary); cursor: pointer; padding: 4px; display: flex; }
.clear-icon { width: 14px; height: 14px; }

.card { background: var(--bg-card); backdrop-filter: blur(var(--blur)) saturate(1.2); -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--sp-5); overflow-x: auto; }

.td-id { font-family: var(--font-mono); font-size: var(--text-sm); color: var(--text-tertiary); }
.td-name { font-weight: 500; }
.td-secondary { color: var(--text-tertiary); }
.td-time { color: var(--text-disabled); font-size: var(--text-sm); font-family: var(--font-mono); }

.badge { display: inline-flex; padding: var(--sp-1) var(--sp-3); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 500; }
.badge-red { background: rgba(255, 59, 92, 0.12); color: var(--status-red); }
.badge-yellow { background: rgba(255, 149, 0, 0.12); color: var(--status-orange); }
.badge-blue { background: var(--accent-muted); color: var(--neon-blue); }
.badge-green { background: rgba(0, 255, 136, 0.12); color: var(--status-green); }
.badge-default { background: var(--bg-raised); color: var(--text-tertiary); }

.status-badge { align-items: center; gap: var(--sp-2); }
.status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
.badge-green .status-dot { background: var(--status-green); box-shadow: 0 0 6px var(--status-green); }
.badge-yellow .status-dot { background: var(--status-orange); }
.badge-blue .status-dot { background: var(--neon-blue); }
.badge-default .status-dot { background: var(--text-disabled); }

.progress-bar { position: relative; width: 100%; height: 20px; background: var(--bg-raised); border-radius: 10px; overflow: hidden; }
.progress-fill { height: 100%; background: var(--accent); border-radius: 10px; transition: width 0.5s var(--ease-out); box-shadow: 0 0 8px rgba(0, 212, 255, 0.4); }
.progress-text { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 11px; font-weight: 600; color: var(--text-primary); z-index: 1; font-family: var(--font-mono); }

.action-btns { display: flex; gap: 4px; }
.action-btn { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: none; background: var(--bg-raised); border-radius: var(--radius-sm); cursor: pointer; transition: all var(--duration-fast) ease; color: var(--text-tertiary); }
.action-icon { width: 16px; height: 16px; }
.action-btn:hover { background: var(--bg-overlay); color: var(--text-primary); }
.action-btn.view:hover { color: var(--neon-blue); box-shadow: 0 0 8px rgba(0, 212, 255, 0.3); }
.action-btn.edit:hover { color: var(--neon-purple); box-shadow: 0 0 8px rgba(185, 79, 255, 0.3); }
.action-btn.run:hover { color: var(--status-green); box-shadow: 0 0 8px rgba(0, 255, 136, 0.3); }
.action-btn.cancel:hover { color: var(--status-orange); box-shadow: 0 0 8px rgba(255, 149, 0, 0.3); }
.action-btn.delete:hover { color: var(--status-red); box-shadow: 0 0 8px rgba(255, 59, 92, 0.3); }

.expand-content { padding: var(--sp-3) var(--sp-4); }
.expand-desc { font-size: 14px; color: var(--text-secondary); line-height: 1.6; }
.expand-empty { font-size: 13px; color: var(--text-disabled); font-style: italic; }

.stats-row { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-5); margin-bottom: var(--sp-4); }
.stats-panel { padding: var(--sp-5); }
.glass-card { background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-lg); }
.panel-title { font-size: 15px; font-weight: 600; color: var(--text-primary); margin: 0 0 var(--sp-4) 0; }
.distribution-list { display: flex; flex-direction: column; gap: var(--sp-3); }
.dist-item { display: flex; align-items: center; gap: var(--sp-3); }
.dist-info { display: flex; align-items: center; gap: var(--sp-2); min-width: 100px; }
.dist-count { font-family: var(--font-mono); font-size: 14px; font-weight: 600; color: var(--text-primary); min-width: 24px; text-align: right; }
.dist-bar { flex: 1; height: 8px; background: var(--bg-overlay); border-radius: 4px; overflow: hidden; }
.dist-fill { height: 100%; border-radius: 4px; transition: width 0.5s var(--ease-out); }
.dist-percent { font-family: var(--font-mono); font-size: 12px; color: var(--text-tertiary); min-width: 36px; text-align: right; }

.today-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); }
.today-item { display: flex; flex-direction: column; gap: 4px; }
.today-label { font-size: 12px; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.5px; }
.today-value { font-family: var(--font-display); font-size: 20px; font-weight: 700; color: var(--text-primary); }

.recent-list { display: flex; flex-direction: column; gap: var(--sp-3); }
.recent-item { display: flex; align-items: center; justify-content: space-between; padding: var(--sp-2) 0; border-bottom: 1px solid var(--bg-overlay); }
.recent-item:last-child { border-bottom: none; }
.recent-info { display: flex; flex-direction: column; gap: 2px; }
.recent-name { font-size: 14px; font-weight: 500; color: var(--text-primary); }
.recent-time { font-size: 12px; color: var(--text-tertiary); font-family: var(--font-mono); }
.empty-mini { text-align: center; padding: var(--sp-6); color: var(--text-tertiary); font-size: 13px; }

.template-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-5); }
.template-card { padding: var(--sp-5); transition: all var(--duration-normal) var(--ease-out); }
.template-card:hover { border-color: var(--border-hover); transform: translateY(-2px); }
.tpl-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--sp-3); }
.tpl-name { font-size: 15px; font-weight: 600; color: var(--text-primary); }
.tpl-fields { display: flex; flex-direction: column; gap: var(--sp-2); margin-bottom: var(--sp-4); }
.tpl-field { display: flex; gap: var(--sp-2); }
.tpl-label { font-size: 12px; color: var(--text-tertiary); min-width: 56px; }
.tpl-value { font-size: 13px; color: var(--text-secondary); }
.tpl-actions { display: flex; gap: var(--sp-2); }

.picker-list { display: flex; flex-direction: column; gap: var(--sp-2); }
.picker-item { display: flex; align-items: center; padding: var(--sp-3) var(--sp-4); border-radius: var(--radius-md); cursor: pointer; transition: all var(--duration-fast) ease; border: 1px solid var(--border); }
.picker-item:hover { background: var(--accent-muted); border-color: var(--border-accent); }
.picker-info { display: flex; flex-direction: column; gap: 2px; }
.picker-name { font-size: 14px; font-weight: 500; color: var(--text-primary); }
.picker-desc { font-size: 12px; color: var(--text-tertiary); }

.detail-content { display: flex; flex-direction: column; gap: 16px; }
.detail-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.detail-name { font-size: 18px; font-weight: 600; color: var(--text-primary); }
.detail-id { font-family: var(--font-mono); font-size: 13px; color: var(--text-tertiary); }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.detail-item { display: flex; flex-direction: column; gap: 4px; }
.detail-label { font-size: 12px; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.5px; }
.detail-value { font-size: 14px; color: var(--text-primary); }
.detail-desc { display: flex; flex-direction: column; gap: 6px; }
.detail-desc-text { font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin: 0; }
.detail-progress { display: flex; flex-direction: column; gap: 8px; }

.detail-log { display: flex; flex-direction: column; gap: 10px; }
.log-timeline { display: flex; flex-direction: column; gap: 8px; padding-left: var(--sp-2); border-left: 2px solid var(--border); }
.log-entry { display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-1) 0; }
.log-time { font-family: var(--font-mono); font-size: 12px; color: var(--text-tertiary); min-width: 120px; }
.log-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.log-dot.info { background: var(--neon-blue); }
.log-dot.success { background: var(--status-green); box-shadow: 0 0 6px var(--status-green); }
.log-dot.warning { background: var(--status-orange); }
.log-msg { font-size: 13px; color: var(--text-secondary); }

.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px var(--sp-10); animation: anim-fade-in var(--duration-slow) var(--ease-out); }
.empty-icon { width: 80px; height: 80px; border-radius: var(--radius-xl); background: var(--accent-muted); color: var(--accent); display: flex; align-items: center; justify-content: center; margin-bottom: var(--sp-6); box-shadow: 0 0 40px rgba(0, 212, 255, 0.1); }
.empty-title { font-size: var(--text-lg); font-weight: 600; color: var(--text-primary); margin: 0 0 var(--sp-2) 0; }
.empty-desc { font-size: var(--text-base); color: var(--text-tertiary); margin: 0 0 var(--sp-6) 0; }
.empty-action { padding: 12px var(--sp-7) !important; }

@media (max-width: 1200px) { .stats-grid { grid-template-columns: repeat(3, 1fr); } .template-grid { grid-template-columns: repeat(2, 1fr); } .stats-row { grid-template-columns: 1fr; } }
@media (max-width: 768px) { .filter-bar { flex-direction: column; } .search-box { width: 100%; } .stats-grid { grid-template-columns: repeat(2, 1fr); } .template-grid { grid-template-columns: 1fr; } }

.ai-card { margin-bottom: var(--sp-5); border-color: rgba(0, 212, 255, 0.3); background: linear-gradient(135deg, rgba(0, 212, 255, 0.04), rgba(185, 79, 255, 0.02)); }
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

.ai-empty-hint { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-raised); border-radius: var(--radius-md); border: 1px dashed var(--border); color: var(--text-tertiary); font-size: 13px; }
.ai-loading { display: flex; align-items: center; justify-content: center; padding: 24px; color: var(--text-tertiary); font-size: 13px; }

.ai-dispatch-result { font-size: 14px; color: var(--text-secondary); line-height: 1.8; }
.ai-dispatch-result :deep(h1), .ai-dispatch-result :deep(h2), .ai-dispatch-result :deep(h3) { color: var(--text-primary); margin: 16px 0 8px; }
.ai-dispatch-result :deep(ul), .ai-dispatch-result :deep(ol) { padding-left: 20px; margin: 8px 0; }
.ai-dispatch-result :deep(li) { margin: 4px 0; }
.ai-dispatch-result :deep(code) { background: var(--bg-raised); padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); font-size: 13px; }
.ai-dispatch-result :deep(strong) { color: var(--neon-blue); }
</style>
