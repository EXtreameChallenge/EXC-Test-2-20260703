<template>
  <div v-if="error" class="error-boundary">
    <div class="error-boundary__alert" role="alert">
      <span class="error-boundary__icon">!</span>
      <div class="error-boundary__content">
        <strong class="error-boundary__title">组件加载错误</strong>
        <p class="error-boundary__desc">{{ error.message }}</p>
      </div>
    </div>
    <button class="error-boundary__btn" @click="reset">重试</button>
  </div>
  <slot v-else />
</template>

<script setup>
import { ref, onErrorCaptured } from 'vue'
const error = ref(null)
onErrorCaptured((err) => {
  error.value = err
  return false
})
function reset() { error.value = null }
</script>

<style scoped>
.error-boundary {
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.error-boundary__alert {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 12px 16px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.error-boundary__icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ef4444;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.error-boundary__title {
  display: block;
  font-size: 14px;
  color: #ef4444;
  margin-bottom: 4px;
}

.error-boundary__desc {
  margin: 0;
  font-size: 13px;
  color: #9ca3af;
  word-break: break-all;
}

.error-boundary__btn {
  padding: 8px 20px;
  border-radius: 8px;
  border: none;
  background: #3b82f6;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.error-boundary__btn:hover {
  background: #2563eb;
}
</style>
