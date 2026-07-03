<template>
  <el-dialog v-model="visible" :title="t('export.title')" width="520px" :close-on-click-modal="false" @close="$emit('update:modelValue', false)">
    <div class="export-form">
      <div class="form-row">
        <label class="form-label">{{ t('export.reportType') }}</label>
        <el-radio-group v-model="form.reportType">
          <el-radio value="日报">{{ t('export.daily') }}</el-radio>
          <el-radio value="周报">{{ t('export.weekly') }}</el-radio>
          <el-radio value="月报">{{ t('export.monthly') }}</el-radio>
        </el-radio-group>
      </div>

      <div class="form-row">
        <label class="form-label">{{ t('export.format') }}</label>
        <el-radio-group v-model="form.format">
          <el-radio value="pdf">
            <el-icon class="mr-1"><Document /></el-icon>{{ t('export.pdf') }}
          </el-radio>
          <el-radio value="docx">
            <el-icon class="mr-1"><Document /></el-icon>{{ t('export.word') }}
          </el-radio>
        </el-radio-group>
      </div>

      <div class="form-row">
        <label class="form-label">{{ t('export.sections') }}</label>
        <div class="section-checkboxes">
          <el-checkbox v-model="form.sections" value="summary">运营概览</el-checkbox>
          <el-checkbox v-model="form.sections" value="vehicles">车队状态</el-checkbox>
          <el-checkbox v-model="form.sections" value="tasks">任务调度</el-checkbox>
          <el-checkbox v-model="form.sections" value="alerts">告警记录</el-checkbox>
          <el-checkbox v-model="form.sections" value="workOrders">工单管理</el-checkbox>
          <el-checkbox v-model="form.sections" value="trends">趋势数据</el-checkbox>
          <el-checkbox v-model="form.sections" value="users">用户概览</el-checkbox>
        </div>
        <div class="section-toggle">
          <el-link type="primary" :underline="false" @click="toggleAll">{{ t('export.selectAll') }}</el-link>
        </div>
      </div>

      <div class="form-row">
        <el-checkbox v-model="form.includeCover">包含封面页</el-checkbox>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="$emit('update:modelValue', false)">{{ t('export.cancel') }}</el-button>
        <el-button @click="handlePreview" :loading="loading">
          <el-icon class="mr-1"><View /></el-icon>{{ t('export.preview') }}
        </el-button>
        <el-button type="primary" @click="handleExport" :loading="loading">
          <el-icon class="mr-1"><Download /></el-icon>{{ t('export.confirm') }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Document, View, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { collectReportData } from '../../utils/report/reportDataCollector'
import { openReportPreview } from '../../utils/report/htmlExporter'
import { exportToDOCX } from '../../utils/report/docxExporter'
import { t } from '../../i18n'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [val: boolean] }>()

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const loading = ref(false)
const allSections = ['summary', 'vehicles', 'tasks', 'alerts', 'workOrders', 'trends', 'users']

const form = ref({
  reportType: '日报',
  format: 'pdf',
  sections: [...allSections],
  includeCover: true,
})

function toggleAll() {
  form.value.sections = form.value.sections.length === allSections.length ? [] : [...allSections]
}

function handlePreview() {
  const data = collectReportData(form.value.reportType)
  openReportPreview(data, {
    includeCover: form.value.includeCover,
    sections: form.value.sections,
  })
}

async function handleExport() {
  loading.value = true
  try {
    const data = collectReportData(form.value.reportType)
    if (form.value.format === 'pdf') {
      openReportPreview(data, {
        includeCover: form.value.includeCover,
        sections: form.value.sections,
      })
      ElMessage.success(t('export.success'))
    } else {
      await exportToDOCX(data, {
        sections: form.value.sections,
      })
      ElMessage.success(t('export.success'))
    }
    emit('update:modelValue', false)
  } catch (e) {
    ElMessage.error(t('export.error'))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.export-form { display: flex; flex-direction: column; gap: 16px; }
.form-row { display: flex; flex-direction: column; gap: 8px; }
.form-label { font-size: var(--text-sm); font-weight: 600; color: var(--text-primary); }
.section-checkboxes { display: flex; flex-wrap: wrap; gap: 4px 16px; }
.section-toggle { margin-top: 2px; }
.dialog-footer { display: flex; justify-content: flex-end; gap: 8px; }
</style>
