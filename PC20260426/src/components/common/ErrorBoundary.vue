<template>
  <div v-if="error" class="error-boundary">
    <el-alert title="组件加载错误" :description="error.message" type="error" show-icon />
    <el-button type="primary" @click="reset">重试</el-button>
  </div>
  <slot v-else />
</template>

<script setup>
import { ref, onErrorCaptured } from 'vue'
import { t, locale } from '../../i18n'

const error = ref(null)
onErrorCaptured((err) => {
  error.value = err
  return false
})
function reset() { error.value = null }
</script>
