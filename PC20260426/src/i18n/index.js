import { ref } from 'vue'
import { messages } from './messages.js'

const locale = ref(localStorage.getItem('pc-locale') || 'zh')

export function t(key, params = {}) {
  const dict = messages[locale.value] || messages.zh
  let text = dict[key] || messages.zh[key] || key
  for (const [k, v] of Object.entries(params)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v)
  }
  return text
}

export function toggleLocale() {
  locale.value = locale.value === 'zh' ? 'en' : 'zh'
  localStorage.setItem('pc-locale', locale.value)
}

export { locale }
