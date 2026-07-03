<template>
  <div class="page" :class="{ active: store.curTab === 'chat', 'chat-active': store.curTab === 'chat' }" :ref="el => { if (el) $emit('page-ref', el) }">
    <div class="chat-list" @click="$emit('chat-click', $event)">
      <div v-for="(msg, idx) in messages" :key="idx" class="msg" :class="msg.from">
        <div class="msg-ava" :class="msg.from === 'ai' ? 'ai' : 'u'">{{ msg.from === 'ai' ? '莫' : '我' }}</div>
        <div class="msg-body">
          <div class="msg-bbl" v-html="sanitizeHtml(msg.html)"></div>
          <div class="msg-time" :style="msg.from === 'user' ? 'text-align:right' : ''">{{ msg.time }}</div>
        </div>
      </div>
      <div v-if="isTyping" class="msg ai">
        <div class="msg-ava ai">莫</div>
        <div class="typing"><div class="t-dot"></div><div class="t-dot"></div><div class="t-dot"></div></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { store } from '../store/index.js'
import { sanitizeHtml } from '../utils/sanitize.js'

defineProps({
  messages: { type: Array, default: () => [] },
  isTyping: Boolean
})
defineEmits(['chat-click', 'page-ref'])
</script>
