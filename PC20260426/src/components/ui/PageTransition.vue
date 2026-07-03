<template>
  <Transition
    name="page"
    mode="out-in"
    @before-enter="onBeforeEnter"
    @after-enter="onAfterEnter"
  >
    <slot></slot>
  </Transition>
</template>

<script setup>
function onBeforeEnter(el) {el.style.willChange = 'opacity, transform'}
function onAfterEnter(el) {el.style.willChange = 'auto'}
</script>

<style>
.page-enter-active,.page-leave-active {
  transition: opacity 0.3s ease, transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
.page-enter-from,.page-leave-to {
  opacity: 0;
  transform: scale(0.98);
  filter: blur(4px);
}
.page-enter-to,.page-leave-from {
  opacity: 1;
  transform: scale(1);
  filter: blur(0);
}
</style>
