<template>
  <div class="empty-state">
    <div class="empty-illustration">
      <slot name="icon">
        <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
          <circle cx="60" cy="60" r="40" stroke="var(--border)" stroke-width="1"/>
          <circle cx="60" cy="60" r="30" stroke="var(--border)" stroke-width="1" opacity="0.6"/>
          <circle cx="60" cy="60" r="20" stroke="var(--border)" stroke-width="1" opacity="0.3"/>
          <circle cx="60" cy="60" r="2" fill="var(--text-tertiary)"/>
        </svg>
      </slot>
    </div>
    <h3 class="empty-title">{{ title }}</h3>
    <p class="empty-description">{{ description }}</p>
    <div class="empty-actions">
      <slot name="action">
        <el-button type="primary" @click="$emit('action')">
          {{ actionText }}
        </el-button>
      </slot>
    </div>
  </div>
</template>

<script setup>
import { t } from '../../i18n'

defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '当前没有可显示的数据' },
  actionText: { type: String, default: '创建新数据' }
})

defineEmits(['action'])
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px var(--sp-6);
  text-align: center;
  min-height: 400px;
}

.empty-illustration {
  margin-bottom: var(--sp-6);
  opacity: 0.6;
}

.empty-title {
  font-size: var(--text-2xl);
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--sp-2);
  line-height: var(--leading-tight);
}

.empty-description {
  font-size: var(--text-base);
  color: var(--text-tertiary);
  margin: 0 0 var(--sp-6);
  max-width: 400px;
  line-height: var(--leading-normal);
}

.empty-actions {
  display: flex;
  gap: var(--sp-3);
}
</style>
