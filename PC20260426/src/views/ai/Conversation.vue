<template>
  <div class="ai-page">
    <!-- 左栏：历史记录 -->
    <aside class="panel-history">
      <div class="panel-header">
        <span class="panel-title">历史对话</span>
        <button class="btn-icon-sm" @click="startNewChat" title="新建对话">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>
      <div class="history-list">
        <div v-for="item in history" :key="item.id"
          class="history-item" :class="{ active: currentConversationId === item.id }"
          @click="loadConversation(item)">
          <svg class="history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <div class="history-text">
            <span class="history-title">{{ item.title }}</span>
            <span class="history-time">{{ item.time }}</span>
          </div>
          <button class="history-delete" @click.stop="deleteHistory(item.id)" title="删除">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/></svg>
          </button>
        </div>
        <div v-if="history.length === 0" class="history-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span>暂无对话记录</span>
        </div>
      </div>
    </aside>

    <!-- 中栏：对话区 -->
    <main class="panel-chat">
      <div class="chat-messages" ref="messagesRef">
        <!-- 欢迎屏幕：自我介绍 -->
        <div v-if="messages.length === 0" class="welcome-screen anim-fade-in">
          <div class="welcome-avatar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/>
              <path d="M9 21v1a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1"/>
            </svg>
          </div>
          <h2>你好，我是 QingClaw AI 助手</h2>
          <div class="intro-card">
            <p>我是基于 <strong>GLM-4-Flash</strong> 大模型打造的智能助手，专为无人车队管理平台设计。我的能力包括：</p>
            <div class="intro-grid">
              <div class="intro-item">
                <div class="intro-item-icon icon-blue">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                </div>
                <div><strong>实时数据分析</strong><br><span>查看车队状态、电量、里程等运营指标</span></div>
              </div>
              <div class="intro-item">
                <div class="intro-item-icon icon-red">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </div>
                <div><strong>告警诊断</strong><br><span>快速定位故障原因并给出处理建议</span></div>
              </div>
              <div class="intro-item">
                <div class="intro-item-icon icon-green">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                </div>
                <div><strong>调度优化</strong><br><span>智能规划配送路线，提升运输效率</span></div>
              </div>
              <div class="intro-item">
                <div class="intro-item-icon icon-purple">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
                </div>
                <div><strong>工单与运维</strong><br><span>协助创建、跟进和总结运维工单</span></div>
              </div>
            </div>
          </div>
          <p class="welcome-hint">你可以直接提问，或从右侧选择一个快捷提示开始</p>
        </div>

        <!-- 消息列表 -->
        <div v-for="(msg, idx) in messages" :key="idx" class="message" :class="msg.role"
          :style="{ animationDelay: `${Math.min(idx * 50, 300)}ms` }">
          <div class="msg-avatar">
            <svg v-if="msg.role === 'assistant'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <div class="msg-content">
            <div class="msg-bubble">
              <div v-if="msg.role === 'assistant'" class="msg-markdown" v-html="msg.rendered || renderMarkdown(msg.text || msg.content)"></div>
              <div v-else class="msg-text">{{ msg.text || msg.content }}</div>
              <span v-if="msg.streaming" class="typing-cursor"></span>
            </div>
            <div class="msg-actions" v-if="msg.role === 'assistant' && !msg.streaming">
              <button class="msg-action-btn" @click="toggleSpeak(msg.text || msg.content, idx)" :title="speakingMsgIdx === idx ? '停止播报' : '语音播报'" :class="{ active: speakingMsgIdx === idx }">
                <svg v-if="speakingMsgIdx === idx" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              </button>
              <button class="msg-action-btn" @click="copyMessage(msg.text || msg.content)" title="复制">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </button>
              <button class="msg-action-btn" @click="regenerateMessage(idx)" title="重新生成">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
              </button>
            </div>
            <!-- AI 操作卡片 -->
            <div v-if="msg.role === 'assistant' && !msg.streaming && msg.actions && msg.actions.length > 0" class="action-cards">
              <div v-for="(action, ai) in msg.actions" :key="ai" class="action-card">
                <div class="action-card-header">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="action-icon"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/></svg>
                  <span class="action-label">{{ action.confirmText || action.action }}</span>
                </div>
                <div class="action-card-actions">
                  <button class="action-btn action-btn-confirm" @click="handleAction(action)" :disabled="actionExecuting">
                    {{ actionExecuting ? '执行中...' : '确认执行' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 加载指示器 -->
        <div v-if="isLoading && !streamingMessage" class="message assistant">
          <div class="msg-avatar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/>
            </svg>
          </div>
          <div class="msg-bubble loading-bubble">
            <div class="loading-dots"><span></span><span></span><span></span></div>
          </div>
        </div>
      </div>

      <!-- 输入区 -->
      <div class="chat-input-area">
        <div class="input-wrapper">
          <textarea ref="inputRef" v-model="inputText" class="chat-textarea"
            placeholder="输入消息... (Shift+Enter 换行)" rows="1"
            @keydown.enter.exact.prevent="handleSend" @input="autoResize"></textarea>
          <div class="input-actions">
            <button class="btn-send" @click="handleSend" :disabled="!inputText.trim() || isLoading">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </main>

    <!-- 右栏：快捷提示词 -->
    <aside class="panel-prompts">
      <div class="panel-header">
        <span class="panel-title">快捷提示</span>
      </div>
      <div class="prompts-body">
        <div v-for="cat in promptCategories" :key="cat.name" class="prompt-category">
          <div class="cat-label">
            <span class="cat-dot" :style="{ background: cat.color }"></span>
            {{ cat.name }}
          </div>
          <div class="prompt-list">
            <button v-for="(p, i) in cat.items" :key="i" class="prompt-chip"
              @click="usePrompt(p)" :title="p">
              <span class="prompt-chip-icon" :style="{ color: cat.color }">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              </span>
              {{ p }}
            </button>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAIChat } from '../../composables/useAIChat'
import { useTTS } from '../../composables/useTTS'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { t, locale } from '../../i18n'

const aiChat = useAIChat()

const { messages, history, isLoading, streamingMessage, currentConversationId, actionExecuting,
  sendMessage, loadConversation, startNewChat, deleteConversation, executeAction, cancelStreaming } = aiChat

const { isSpeaking, speakingMsgIdx, speak, stopSpeaking } = useTTS()

function toggleSpeak(text, idx) {
  speak(text, idx)
}

const messagesRef = ref(null)
const inputRef = ref(null)
const inputText = ref('')

function isLightTheme() {
  return document.documentElement.classList.contains('orbit-theme-light')
}

function catColor(dark, light) {
  return isLightTheme() ? light : dark
}

// ── 预设提示词（按分类）──
const promptCategories = computed(() => [
  {
    name: '车队总览',
    color: catColor('#00d4ff', '#2563eb'),
    items: [
      '当前有多少辆车在线？各状态分布如何？',
      '今天一共完成了多少配送任务？',
      '车队整体电量剩余情况怎么样？',
      '最近一次车辆状态更新是什么时候？',
      '哪辆车的里程最高？运行了多久？',
    ],
  },
  {
    name: '告警与故障',
    color: catColor('#ff3b5c', '#dc2626'),
    items: [
      '有哪些未处理的严重告警？',
      '最近发生了什么故障？原因是什么？',
      '帮我分析一下当前的告警趋势',
      '如何快速处理电池低于20%的告警？',
      '哪个区域的故障率最高？',
    ],
  },
  {
    name: '调度优化',
    color: catColor('#00ff88', '#16a34a'),
    items: [
      '帮我优化今天的配送路线',
      '哪条配送路线效率最低？建议改进',
      '现在有空闲车辆可以接新任务吗？',
      '分析一下各区域的配送密度',
      '今天哪些时段订单最多？如何调度？',
    ],
  },
  {
    name: '工单运维',
    color: catColor('#b94fff', '#7c3aed'),
    items: [
      '当前有哪些未完成的工单？',
      '帮我生成一份今日工单汇总报告',
      '哪些工单优先级最高？需要紧急处理',
      '本周工单完成率是多少？',
      '分析工单处理的平均时长',
    ],
  },
  {
    name: '数据报告',
    color: catColor('#ff9500', '#d97706'),
    items: [
      '帮我生成一份本周运营周报',
      '对比一下本周和上周的配送数据',
      '分析各区域的能耗分布情况',
      '本周的配送效率相比上周提升了多少？',
      '生成一份月度车队运营分析报告',
    ],
  },
])

function renderMarkdown(text) {
  if (!text) return ''
  const rawHtml = marked.parse(text, { breaks: true, gfm: true })
  return DOMPurify.sanitize(rawHtml)
}

function autoResize() {
  const el = inputRef.value
  if (el) {
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }
}

function usePrompt(text) {
  inputText.value = text
  autoResize()
  nextTick(() => inputRef.value?.focus())
}

async function handleSend() {
  const text = inputText.value.trim()
  if (!text || isLoading.value) return
  inputText.value = ''
  if (inputRef.value) inputRef.value.style.height = 'auto'
  await sendMessage(text)
  scrollToBottom()
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesRef.value) messagesRef.value.scrollTop = messagesRef.value.scrollHeight
  })
}

async function copyMessage(content) {
  try {
    await navigator.clipboard.writeText(content)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = content
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}

function regenerateMessage(idx) {
  let userMsg = null
  for (let i = idx - 1; i >= 0; i--) {
    if (messages.value[i].role === 'user') { userMsg = messages.value[i].text || messages.value[i].content; break }
  }
  if (userMsg) { messages.value.splice(idx, 1); sendMessage(userMsg) }
}

function deleteHistory(id) {
  deleteConversation(id)
  ElMessage.success('对话已删除')
}

async function handleAction(action) {
  const result = await executeAction(action)
  ElMessage[result.success ? 'success' : 'error'](result.message)
  messages.value.push({
    role: 'assistant',
    text: result.success
      ? `✅ 操作执行成功：${action.confirmText || action.action}`
      : `❌ 操作执行失败：${result.message}`,
    rendered: '',
    actions: [],
    time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
  })
  nextTick(() => scrollToBottom())
}

onMounted(() => {
  // Restore last conversation
  if (history.value.length > 0 && !currentConversationId.value) {
    loadConversation(history.value[0])
  }
  inputRef.value?.focus()
})

onUnmounted(() => {
  stopSpeaking()
})

// Scroll to bottom when messages change
watch(() => messages.value.length, () => scrollToBottom())
</script>

<style scoped>
/* ═══ 三列布局 ═══ */
.ai-page {
  display: grid;
  grid-template-columns: 220px 1fr 280px;
  gap: 0;
  height: calc(100vh - var(--header-height) - 48px);
  overflow: hidden;
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

/* ─── 左栏：历史记录 ─── */
.panel-history {
  background: var(--bg-card);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ─── 中栏：对话 ─── */
.panel-chat {
  display: flex;
  flex-direction: column;
  background: var(--bg-card);
  min-width: 0;
  overflow: hidden;
}

/* ─── 右栏：快捷提示 ─── */
.panel-prompts {
  background: var(--bg-card);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ─── 公共面板头 ─── */
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.panel-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.btn-icon-sm {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px dashed var(--border);
  background: transparent;
  color: var(--text-tertiary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}

.btn-icon-sm:hover {
  background: var(--accent-muted);
  border-color: var(--accent);
  color: var(--accent);
}

.btn-icon-sm svg { width: 14px; height: 14px; }

/* ═══ 历史记录 ═══ */
.history-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
  margin-bottom: 1px;
}

.history-item:hover { background: var(--bg-raised); }

.history-item.active {
  background: var(--accent-muted);
}

.history-icon {
  width: 16px;
  height: 16px;
  color: var(--text-tertiary);
  flex-shrink: 0;
}

.history-item.active .history-icon { color: var(--accent); }

.history-delete {
  width: 22px; height: 22px; border-radius: 4px; border: none;
  background: transparent; color: var(--text-tertiary);
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  opacity: 0; transition: all 0.15s; flex-shrink: 0;
}
.history-item:hover .history-delete { opacity: 1; }
.history-delete:hover { background: rgba(255, 59, 92, 0.12); color: var(--status-red); }
.history-delete svg { width: 12px; height: 12px; }

.history-text { flex: 1; min-width: 0; }

.history-title {
  display: block;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-time {
  display: block;
  font-size: 10px;
  color: var(--text-tertiary);
  margin-top: 1px;
}

.history-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--text-tertiary);
  font-size: 12px;
  padding: 32px 12px;
}

.history-empty svg { width: 24px; height: 24px; opacity: 0.4; }

/* ═══ 对话区 ═══ */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ─── 欢迎屏幕 ─── */
.welcome-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: 24px 20px;
}

.welcome-avatar {
  width: 56px;
  height: 56px;
  background: var(--accent-muted);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.welcome-avatar svg { width: 28px; height: 28px; color: var(--accent); }

.welcome-screen h2 {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.intro-card {
  background: var(--bg-raised);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 20px;
  max-width: 560px;
  width: 100%;
  margin-bottom: 16px;
}

.intro-card > p {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 14px;
}

.intro-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.intro-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.intro-item-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(0, 212, 255, 0.15);
  color: #00d4ff;
}

.intro-item-icon.icon-blue { background: rgba(0, 212, 255, 0.15); color: #00d4ff; }
.intro-item-icon.icon-red { background: rgba(255, 59, 92, 0.15); color: #ff3b5c; }
.intro-item-icon.icon-green { background: rgba(0, 255, 136, 0.15); color: #00ff88; }
.intro-item-icon.icon-purple { background: rgba(185, 79, 255, 0.15); color: #b94fff; }

.intro-item-icon svg { width: 16px; height: 16px; }

.intro-item strong {
  font-size: 12px;
  color: var(--text-primary);
}

.intro-item span {
  font-size: 11px;
  color: var(--text-tertiary);
  line-height: 1.4;
}

.welcome-hint {
  font-size: 12px;
  color: var(--text-tertiary);
}

/* ─── 消息气泡 ─── */
.message {
  display: flex;
  gap: 10px;
  max-width: 85%;
  animation: msgIn 0.3s var(--ease-spring) both;
}

@keyframes msgIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.message.user { align-self: flex-end; flex-direction: row-reverse; }

.msg-avatar {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.message.assistant .msg-avatar { background: var(--accent-muted); color: var(--accent); }
.message.user .msg-avatar { background: rgba(185,79,255,0.12); color: var(--neon-purple); }
.msg-avatar svg { width: 16px; height: 16px; }

.msg-content { display: flex; flex-direction: column; gap: 4px; min-width: 0; }

.msg-bubble {
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.65;
}

.message.assistant .msg-bubble { background: var(--bg-raised); border: 1px solid var(--border); color: var(--text-primary); }
.message.user .msg-bubble { background: var(--accent); color: white; }
html:not(.orbit-theme-light) .message.user .msg-bubble { background: var(--neon-blue); }

.msg-markdown :deep(h1), .msg-markdown :deep(h2), .msg-markdown :deep(h3) { margin: 6px 0 3px; font-weight: 600; }
.msg-markdown :deep(h1) { font-size: 16px; }
.msg-markdown :deep(h2) { font-size: 14px; }
.msg-markdown :deep(h3) { font-size: 13px; }
.msg-markdown :deep(strong) { font-weight: 600; }
.msg-markdown :deep(ul) { padding-left: 18px; margin: 3px 0; }
.msg-markdown :deep(li) { margin: 1px 0; }
.msg-markdown :deep(code) { background: var(--bg-base); border-radius: 3px; padding: 1px 5px; font-family: var(--font-mono); font-size: 12px; }
.msg-markdown :deep(pre) { background: var(--bg-base); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; margin: 6px 0; overflow-x: auto; font-size: 12px; }
.msg-markdown :deep(pre code) { background: none; padding: 0; }

.msg-text { white-space: pre-wrap; word-break: break-word; }

.typing-cursor {
  display: inline-block;
  width: 2px;
  height: 14px;
  background: var(--accent);
  margin-left: 2px;
  vertical-align: middle;
  animation: cursorBlink 0.8s infinite;
}

@keyframes cursorBlink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.msg-actions { display: flex; gap: 4px; opacity: 0; transition: opacity 0.2s; }
.message:hover .msg-actions { opacity: 1; }

.msg-action-btn {
  width: 24px; height: 24px; border-radius: 5px; border: none;
  background: var(--bg-raised); color: var(--text-tertiary);
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: all 0.15s;
}
.msg-action-btn:hover { background: var(--bg-overlay); color: var(--text-primary); }
.msg-action-btn.active { background: rgba(0,212,255,0.12); color: var(--accent); }
.msg-action-btn svg { width: 12px; height: 12px; }

.action-cards { margin-top: var(--sp-2); display: flex; flex-direction: column; gap: var(--sp-2); }
.action-card { background: rgba(185, 79, 255, 0.05); border: 1px solid rgba(185, 79, 255, 0.2); border-radius: var(--radius-md); padding: var(--sp-3); animation: anim-slide-up var(--duration-normal) var(--ease-out); }
.action-card-header { display: flex; align-items: center; gap: var(--sp-2); margin-bottom: var(--sp-2); }
.action-icon { width: 18px; height: 18px; color: var(--neon-purple); flex-shrink: 0; }
.action-label { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.action-card-actions { display: flex; gap: var(--sp-2); }
.action-btn { padding: 6px 16px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 500; cursor: pointer; transition: all var(--duration-normal) var(--ease-out); border: none; }
.action-btn-confirm { background: var(--neon-purple); color: white; }
.action-btn-confirm:hover { background: rgba(185, 79, 255, 0.8); }
.action-btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }
.action-btn-cancel { background: var(--bg-raised); color: var(--text-tertiary); border: 1px solid var(--border); }
.action-btn-cancel:hover { background: var(--bg-overlay); color: var(--text-primary); }

.loading-bubble { padding: 14px 18px; }
.loading-dots { display: flex; gap: 5px; }
.loading-dots span { width: 7px; height: 7px; border-radius: 50%; background: var(--text-tertiary); animation: dotPulse 1.4s ease-in-out infinite; }
.loading-dots span:nth-child(2) { animation-delay: 0.2s; }
.loading-dots span:nth-child(3) { animation-delay: 0.4s; }

@keyframes dotPulse {
  0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1); }
}

/* ═══ 输入区 ═══ */
.chat-input-area {
  padding: 12px 16px;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

/* ─── 输入区 ─── */
.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  background: var(--bg-raised);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 8px 10px;
  transition: border-color 0.2s;
}

.input-wrapper:focus-within { border-color: var(--border-accent); }

.chat-textarea {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--text-primary);
  font-size: 13px;
  font-family: inherit;
  resize: none;
  line-height: 1.5;
  max-height: 120px;
  min-height: 22px;
}

.chat-textarea::placeholder { color: var(--text-tertiary); }

.input-actions { display: flex; gap: 4px; flex-shrink: 0; }

.btn-send {
  width: 30px; height: 30px; border-radius: 7px; border: none;
  background: var(--accent); color: white;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: all 0.2s;
}
.btn-send:hover:not(:disabled) { transform: scale(1.05); box-shadow: 0 3px 10px rgba(0,212,255,0.3); }
.btn-send:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-send svg { width: 14px; height: 14px; }

/* ═══ 快捷提示面板 ═══ */
.prompts-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 10px;
}

.prompt-category { margin-bottom: 12px; }

.cat-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
  padding: 0 4px;
}

.cat-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.prompt-list { display: flex; flex-direction: column; gap: 3px; }

.prompt-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s;
  line-height: 1.4;
}

.prompt-chip:hover {
  background: var(--bg-raised);
  border-color: var(--border);
  color: var(--text-primary);
}

.prompt-chip-icon { flex-shrink: 0; display: flex; align-items: center; }

/* ─── 响应式 ─── */
@media (max-width: 1200px) {
  .ai-page { grid-template-columns: 180px 1fr 240px; }
}

@media (max-width: 900px) {
  .ai-page { grid-template-columns: 1fr; }
  .panel-history, .panel-prompts { display: none; }
}
</style>
