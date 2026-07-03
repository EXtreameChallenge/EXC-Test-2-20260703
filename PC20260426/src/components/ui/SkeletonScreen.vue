<template>
  <div class="skeleton-screen">
    <slot>
      <div class="skeleton-header">
        <div class="skeleton-title shimmer"></div>
        <div class="skeleton-subtitle shimmer delay-1"></div>
      </div>
      <div class="skeleton-content">
        <div v-for="i in rows" :key="i" class="skeleton-row">
          <div class="skeleton-avatar shimmer" :style="{ animationDelay: `${i * 0.1}s` }"></div>
          <div class="skeleton-line-container">
            <div class="skeleton-line shimmer" :style="{ animationDelay: `${(i + 1) * 0.1}s`, width: `${60 + Math.random() * 40}%` }"></div>
            <div class="skeleton-line shimmer short" :style="{ animationDelay: `${(i + 2) * 0.1}s` }"></div>
          </div>
        </div>
      </div>
    </slot>
  </div>
</template>

<script setup>
defineProps({
  rows: { type: Number, default: 5 }
})
</script>

<style scoped>
.skeleton-screen {
  padding: var(--sp-6);
}

.skeleton-header {
  margin-bottom: var(--sp-6);
}

.skeleton-title {
  height: 24px;
  width: 60%;
  border-radius: var(--radius-sm);
  margin-bottom: var(--sp-2);
}

.skeleton-subtitle {
  height: 16px;
  width: 40%;
  border-radius: var(--radius-sm);
}

.skeleton-row {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  margin-bottom: var(--sp-5);
}

.skeleton-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
}

.skeleton-line-container {
  flex: 1;
}

.skeleton-line {
  height: 12px;
  border-radius: 3px;
  margin-bottom: var(--sp-2);
}

.skeleton-line.short {
  width: 60%;
}

.shimmer {
  background: linear-gradient(90deg, var(--bg-raised) 0%, var(--bg-card) 50%, var(--bg-raised) 100%);
  background-size: 200% 100%;
  animation: shimmer 2s infinite;
}

.shimmer.delay-1 {
  animation-delay: 0.2s;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
</style>
