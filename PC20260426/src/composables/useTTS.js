import { ref } from 'vue'

const isSpeaking = ref(false)
const speakingMsgIdx = ref(-1)
let currentUtterance = null

export function useTTS() {
  // Try to pick a Chinese voice once
  let zhVoice = null
  function pickChineseVoice() {
    const voices = speechSynthesis.getVoices()
    if (!voices.length) return null
    // Prefer zh-CN voices, fall back to any zh voice
    zhVoice = voices.find(v => v.lang === 'zh-CN')
      || voices.find(v => v.lang.startsWith('zh'))
      || voices[0]
    return zhVoice
  }

  // Pre-load voices (some browsers load async)
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.onvoiceschanged = () => pickChineseVoice()
    pickChineseVoice()
  }

  function speak(text, msgIdx) {
    if (typeof speechSynthesis === 'undefined') {
      return
    }
    // If already speaking this message, stop
    if (isSpeaking.value && speakingMsgIdx.value === msgIdx) {
      speechSynthesis.cancel()
      isSpeaking.value = false
      speakingMsgIdx.value = -1
      return
    }
    // Stop any current speech
    speechSynthesis.cancel()

    // Strip markdown syntax for cleaner speech
    const cleanText = text
      .replace(/```[\s\S]*?```/g, '代码块')
      .replace(/`[^`]+`/g, (m) => m.slice(1, -1))
      .replace(/!\[.*?\]\(.*?\)/g, '图片')
      .replace(/\[([^\]]+)\]\(.*?\)/g, '$1')
      .replace(/[#*_~>`\-|]/g, '')
      .replace(/\n+/g, '，')

    const utterance = new SpeechSynthesisUtterance(cleanText)
    const voice = zhVoice || pickChineseVoice()
    if (voice) utterance.voice = voice
    utterance.lang = 'zh-CN'
    utterance.rate = 1.0
    utterance.pitch = 1.0

    utterance.onstart = () => {
      isSpeaking.value = true
      speakingMsgIdx.value = msgIdx
    }
    utterance.onend = () => {
      isSpeaking.value = false
      speakingMsgIdx.value = -1
    }
    utterance.onerror = () => {
      isSpeaking.value = false
      speakingMsgIdx.value = -1
    }

    currentUtterance = utterance
    speechSynthesis.speak(utterance)
  }

  function stopSpeaking() {
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.cancel()
    }
    isSpeaking.value = false
    speakingMsgIdx.value = -1
  }

  return { isSpeaking, speakingMsgIdx, speak, stopSpeaking }
}
