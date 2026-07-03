<template>
  <div class="config-page">
    <PageHeader :title="t('settings.config')" subtitle="平台参数与运行配置" />

    <div class="config-grid">
      <!-- 系统状态 -->
      <div class="config-card status-card">
        <div class="config-card-header">
          <el-icon :size="18"><Monitor /></el-icon>
          <span>系统状态</span>
          <el-button text size="small" @click="checkSystemStatus" :loading="statusLoading" style="margin-left: auto;">{{ t('common.refresh') }}</el-button>
        </div>
        <div class="status-grid">
          <div class="status-item">
            <span class="status-dot" :class="systemStatus.backend ? 'dot-green' : 'dot-red'"></span>
            <span class="status-label">后端 API</span>
            <span class="status-value">{{ systemStatus.backend ? '正常' : '不可达' }}</span>
          </div>
          <div class="status-item">
            <span class="status-dot" :class="systemStatus.glm ? 'dot-green' : systemStatus.glm === false ? 'dot-red' : 'dot-gray'"></span>
            <span class="status-label">GLM AI</span>
            <span class="status-value">{{ systemStatus.glm ? '已连接' : systemStatus.glm === false ? '不可达' : '检测中' }}</span>
          </div>
          <div class="status-item">
            <span class="status-dot" :class="systemStatus.websocket ? 'dot-green' : 'dot-red'"></span>
            <span class="status-label">WebSocket</span>
            <span class="status-value">{{ systemStatus.websocket ? '已连接' : '未连接' }}</span>
          </div>
          <div class="status-item">
            <span class="status-dot dot-green"></span>
            <span class="status-label">前端版本</span>
            <span class="status-value">v2.0.0</span>
          </div>
          <div class="status-item">
            <span class="status-dot dot-green"></span>
            <span class="status-label">服务器时间</span>
            <span class="status-value">{{ currentTime }}</span>
          </div>
          <div class="status-item">
            <span class="status-dot" :class="systemStatus.backend ? 'dot-green' : 'dot-red'"></span>
            <span class="status-label">API 端点</span>
            <span class="status-value">/api/v1</span>
          </div>
        </div>
      </div>

      <!-- 基础配置 -->
      <div class="config-card">
        <div class="config-card-header">
          <el-icon :size="18"><Setting /></el-icon>
          <span>基础配置</span>
        </div>
        <div class="config-form">
          <div class="form-item">
            <label>公司名称</label>
            <el-input v-model="config.companyName" placeholder="请输入公司名称" />
          </div>
          <div class="form-item">
            <label>运营时段</label>
            <div class="time-range">
              <el-time-picker v-model="config.operationStart" format="HH:mm" placeholder="开始时间" style="width: 120px" />
              <span class="time-sep">至</span>
              <el-time-picker v-model="config.operationEnd" format="HH:mm" placeholder="结束时间" style="width: 120px" />
            </div>
          </div>
          <div class="form-item">
            <label>最大配送半径 (km)</label>
            <el-input-number v-model="config.maxDeliveryRadius" :min="1" :max="50" style="width: 100%" />
          </div>
          <div class="form-item">
            <label>低电量阈值 (%)</label>
            <el-input-number v-model="config.lowBatteryThreshold" :min="5" :max="30" style="width: 100%" />
          </div>
          <div class="form-item">
            <label>故障恢复检测</label>
            <el-switch v-model="config.faultRecoveryCheck" />
          </div>
        </div>
      </div>

      <!-- AI 配置 -->
      <div class="config-card ai-config">
        <div class="config-card-header">
          <el-icon :size="18"><ChatDotRound /></el-icon>
          <span>AI 配置</span>
          <span class="ai-badge">QingClaw AI</span>
        </div>
        <div class="config-form">
          <div class="form-item">
            <label>AI 模型</label>
            <el-select v-model="config.aiModel" style="width: 100%">
              <el-option label="GLM-4-Flash" value="glm-4-flash" />
              <el-option label="GLM-4" value="glm-4" />
            </el-select>
          </div>
          <div class="form-item">
            <label>API 超时 (秒)</label>
            <el-input-number v-model="config.aiTimeout" :min="5" :max="60" style="width: 100%" />
          </div>
          <div class="form-item">
            <label>每日摘要</label>
            <el-switch v-model="config.dailySummaryEnabled" />
          </div>
          <div class="form-item">
            <label>自动告警分析</label>
            <el-switch v-model="config.autoAlertAnalysis" />
          </div>
          <div class="form-item">
            <label>调度建议</label>
            <el-switch v-model="config.dispatchSuggestionEnabled" />
          </div>
        </div>
      </div>

      <!-- 通知配置 -->
      <div class="config-card">
        <div class="config-card-header">
          <el-icon :size="18"><Bell /></el-icon>
          <span>通知配置</span>
        </div>
        <div class="config-form">
          <div class="form-item">
            <label>告警推送</label>
            <el-switch v-model="config.alertPush" />
          </div>
          <div class="form-item">
            <label>邮件通知</label>
            <el-switch v-model="config.emailNotify" />
          </div>
          <div class="form-item">
            <label>短信通知</label>
            <el-switch v-model="config.smsNotify" />
          </div>
          <div class="form-item">
            <label>Webhook URL</label>
            <el-input v-model="config.webhookUrl" placeholder="https://..." />
          </div>
        </div>
      </div>

      <!-- 安全配置 -->
      <div class="config-card">
        <div class="config-card-header">
          <el-icon :size="18"><Lock /></el-icon>
          <span>安全配置</span>
        </div>
        <div class="config-form">
          <div class="form-item">
            <label>密码有效期 (天)</label>
            <el-input-number v-model="config.passwordExpiryDays" :min="30" :max="365" style="width: 100%" />
          </div>
          <div class="form-item">
            <label>登录失败锁定 (次)</label>
            <el-input-number v-model="config.loginLockAttempts" :min="3" :max="10" style="width: 100%" />
          </div>
          <div class="form-item">
            <label>会话超时 (分钟)</label>
            <el-input-number v-model="config.sessionTimeout" :min="5" :max="120" style="width: 100%" />
          </div>
          <div class="form-item">
            <label>API 限流 (次/分)</label>
            <el-input-number v-model="config.apiRateLimit" :min="10" :max="1000" style="width: 100%" />
          </div>
        </div>
      </div>
    </div>

    <div class="config-actions">
      <el-button type="primary" @click="saveConfig" :loading="saving">
        <el-icon><Check /></el-icon> 保存配置
      </el-button>
      <el-button @click="resetConfig">{{ t('common.reset') }}</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Setting, ChatDotRound, Bell, Lock, Check, Monitor } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import PageHeader from '../../components/layout/PageHeader.vue'
import * as api from '../../api/index.js'
import { t, locale } from '../../i18n'

const currentTime = ref('')
const statusLoading = ref(false)
const saving = ref(false)
const systemStatus = ref<{ backend: boolean | null; glm: boolean | null; websocket: boolean | null }>({
  backend: null, glm: null, websocket: null
})

async function checkSystemStatus() {
  statusLoading.value = true
  // 检查后端
  try {
    await api.getHealth()
    systemStatus.value.backend = true
  } catch {
    systemStatus.value.backend = false
  }
  // 检查 GLM API
  try {
    const { chatCompletion } = await import('../../api/glm')
    await chatCompletion('ping', [])
    systemStatus.value.glm = true
  } catch {
    systemStatus.value.glm = false
  }
  // WebSocket 状态
  systemStatus.value.websocket = !!localStorage.getItem('token')
  statusLoading.value = false
}

const defaultConfig = {
  companyName: '青爪科技有限公司',
  operationStart: new Date(2026, 0, 1, 6, 0),
  operationEnd: new Date(2026, 0, 1, 22, 0),
  maxDeliveryRadius: 15,
  lowBatteryThreshold: 15,
  faultRecoveryCheck: true,
  aiModel: 'glm-4-flash',
  aiTimeout: 15,
  dailySummaryEnabled: true,
  autoAlertAnalysis: true,
  dispatchSuggestionEnabled: true,
  alertPush: true,
  emailNotify: true,
  smsNotify: false,
  webhookUrl: '',
  passwordExpiryDays: 90,
  loginLockAttempts: 5,
  sessionTimeout: 30,
  apiRateLimit: 100
}

const config = ref({ ...defaultConfig })

onMounted(async () => {
  try {
    const res = await api.getCompanyInfo()
    const data = res.data?.data || res.data
    if (data && typeof data === 'object') Object.assign(config.value, data)
  } catch {
    const saved = localStorage.getItem('qingclaw_system_config')
    if (saved) {
      try { Object.assign(config.value, JSON.parse(saved)) } catch {}
    }
  }
  checkSystemStatus()
  updateTime()
  const timer = setInterval(updateTime, 1000)
  return () => clearInterval(timer)
})

function updateTime() {
  currentTime.value = new Date().toLocaleString('zh-CN', { hour12: false })
}

async function saveConfig() {
  saving.value = true
  try {
    await api.updateCompanyInfo({
      name: config.value.companyName,
      address: config.value.operationStart ? `${config.value.operationStart}~${config.value.operationEnd}` : '',
      contact: config.value.webhookUrl || '',
      fleetSize: config.value.maxDeliveryRadius || 0
    })
    ElMessage.success('配置已保存到服务器')
  } catch {
    localStorage.setItem('qingclaw_system_config', JSON.stringify(config.value))
    ElMessage.success('配置已保存（本地）')
  } finally {
    saving.value = false
  }
}

function resetConfig() {
  config.value = { ...defaultConfig }
  ElMessage.info('已重置为默认配置')
}
</script>

<style scoped>
.config-page { padding: 0 0 40px; animation: anim-fade-in 0.4s var(--ease-out); }

.config-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 16px; }

.config-card {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md);
  padding: 20px; transition: all 0.3s var(--ease-out);
}
.config-card:hover { border-color: var(--border-hover); }
.config-card.ai-config { border-color: rgba(0,212,255,0.3); background: linear-gradient(135deg, rgba(0,212,255,0.04), rgba(185,79,255,0.02)); }

.config-card-header {
  display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600;
  color: var(--text-primary); margin-bottom: 16px; padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}
.ai-badge {
  margin-left: auto; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;
  background: rgba(0,212,255,0.12); color: #00d4ff;
}

.config-form { display: flex; flex-direction: column; gap: 14px; }
.form-item { display: flex; flex-direction: column; gap: 6px; }
.form-item label { font-size: 13px; color: var(--text-secondary); font-weight: 500; }
.time-range { display: flex; align-items: center; gap: 8px; }
.time-sep { color: var(--text-tertiary); font-size: 13px; }

.config-actions { display: flex; gap: 8px; }

.status-card { border-color: rgba(0,255,136,0.3); }
.status-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.status-item { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: var(--bg-raised); border-radius: 6px; }
.status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.dot-green { background: #00ff88; box-shadow: 0 0 6px rgba(0,255,136,0.4); }
.dot-red { background: #ff3b5c; box-shadow: 0 0 6px rgba(255,59,92,0.4); }
.dot-gray { background: #888; }
.status-label { font-size: 12px; color: var(--text-secondary); }
.status-value { font-size: 12px; color: var(--text-primary); font-weight: 500; margin-left: auto; font-family: var(--font-mono); }

@media (max-width: 1024px) { .config-grid { grid-template-columns: 1fr; } .status-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
