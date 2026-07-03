<template>
  <div class="modal-overlay" :class="{ show: visible }" @click.self="$emit('close')">
    <div class="modal-sheet">
      <div class="modal-handle"></div>
      <div class="modal-title">{{ title }}</div>
      <div v-html="sanitizeHtml(content)"></div>
    </div>
  </div>
</template>

<script setup>
import { sanitizeHtml } from '../utils/sanitize.js'

defineProps({
  visible: Boolean,
  title: String,
  content: String
})
defineEmits(['close'])
</script>
