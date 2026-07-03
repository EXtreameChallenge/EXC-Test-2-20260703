<template>
  <div class="toast" :class="{ show: visible }">
    <div class="toast-t">{{ title }}</div>
    <div class="toast-d">{{ detail }}</div>
  </div>
</template>

<script setup>
defineProps({
  visible: Boolean,
  title: String,
  detail: String
})
</script>
