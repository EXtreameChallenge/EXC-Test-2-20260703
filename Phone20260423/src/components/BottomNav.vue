<template>
  <div class="nav-island" :class="{ expanded: store.curTab === 'chat' }">
    <div class="island-glass">
      <div class="island-chat">
        <div class="chips-scroll" ref="chipsScrollRef">
          <div v-for="chip in sceneChips" :key="chip.text" class="chip scene-chip" style="background:rgba(74,158,255,0.1);color:var(--blue);border-color:rgba(74,158,255,0.2)" @click="$emit('chip-send', chip.cmd)">{{ chip.text }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.fleetStatusCmd'))">{{ t('chip.fleetStatus') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.lowBatteryCmd'))">{{ t('chip.lowBattery') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.faultCmd'))">{{ t('chip.fault') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.dispatchCmd'))">{{ t('chip.dispatch') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.tomorrowCmd'))">{{ t('chip.tomorrow') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.opsDataCmd'))">{{ t('chip.opsData') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.doorCmd'))">{{ t('chip.door') }}</div>
          <div class="chip" @click="$emit('chip-send', t('chip.moreCmd'))">{{ t('chip.more') }}</div>
        </div>
        <div class="input-row">
          <textarea class="input-field" :class="{ recording: isRecording }" ref="chatInputRef" rows="1" :placeholder="isRecording ? t('input.recording') : t('input.placeholder')" :value="inputText" @input="$emit('update:inputText', $event.target.value); autoResize()" @keydown.enter.exact.prevent="$emit('send')"></textarea>
          <button class="voice-btn" :class="{ recording: isRecording }" @click="$emit('voice-toggle')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
          </button>
          <button class="send-btn" @click="$emit('send')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22,2 15,22 11,13 2,9 22,2"></polygon></svg>
          </button>
        </div>
      </div>
      <div class="island-divider" v-show="store.curTab === 'chat'"></div>
      <div class="nav-pill" role="tablist">
        <button class="nav-btn" :class="{ active: store.curTab === 'chat' }" role="tab" :aria-selected="store.curTab === 'chat'" :aria-current="store.curTab === 'chat' ? 'page' : undefined" @click="$emit('tab-change', 'chat')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>{{ t('nav.chat') }}</button>
        <button class="nav-btn" :class="{ active: store.curTab === 'fleet' }" role="tab" :aria-selected="store.curTab === 'fleet'" :aria-current="store.curTab === 'fleet' ? 'page' : undefined" @click="$emit('tab-change', 'fleet')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>{{ t('nav.fleet') }}</button>
        <button class="nav-btn" :class="{ active: store.curTab === 'profile' }" role="tab" :aria-selected="store.curTab === 'profile'" :aria-current="store.curTab === 'profile' ? 'page' : undefined" @click="$emit('tab-change', 'profile')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>{{ t('nav.profile') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { store, getSceneRecommendations } from '../store/index.js'
import { t, locale } from '../i18n/index.js'

const props = defineProps({
  inputText: String,
  isRecording: Boolean
})

defineEmits(['tab-change', 'send', 'voice-toggle', 'chip-send', 'update:inputText'])

const sceneChips = ref([])
const chipsScrollRef = ref(null)
const chatInputRef = ref(null)
let sceneTimer = null

function getCurrentScene() {
  const h = new Date().getHours()
  return h < 11 ? 'morning' : h < 14 ? 'noon' : h < 17 ? 'afternoon' : 'evening'
}

function renderSceneRecommendations() {
  sceneChips.value = getSceneRecommendations()[getCurrentScene()] || []
}

function autoResize() {
  if (chatInputRef.value) {
    chatInputRef.value.style.height = 'auto'
    chatInputRef.value.style.height = Math.min(chatInputRef.value.scrollHeight, 80) + 'px'
  }
}

watch(() => props.inputText, () => {
  nextTick(autoResize)
})

watch(locale, () => {
  renderSceneRecommendations()
})

onMounted(() => {
  renderSceneRecommendations()
  sceneTimer = setInterval(renderSceneRecommendations, 3600000)
})

onUnmounted(() => {
  if (sceneTimer) clearInterval(sceneTimer)
})

defineExpose({ chatInputRef, autoResize })
</script>
