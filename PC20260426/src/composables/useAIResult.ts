/**
 * AI 结果缓存 composable
 * 1. 跨会话持久化：结果存 localStorage，关闭浏览器再打开仍保留上次AI分析
 * 2. 首次进入页面时直接展示上次缓存的AI结果，无需等待
 * 3. 点击"刷新"按钮时才重新调用AI生成新结果
 */
import { ref, type Ref } from 'vue'

const CACHE_PREFIX = 'qingclaw_ai_cache_'

export function useAIResult(key: string) {
  function getCachedResult(): string | null {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key)
      if (!raw) return null
      const { result } = JSON.parse(raw)
      return result || null
    } catch {
      return null
    }
  }

  function getCachedTimestamp(): number | null {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key)
      if (!raw) return null
      const { time } = JSON.parse(raw)
      return time || null
    } catch {
      return null
    }
  }

  function setCachedResult(result: string) {
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({
        result,
        time: Date.now()
      }))
    } catch {}
  }

  function hasCachedResult(): boolean {
    return getCachedResult() !== null
  }

  function clearCache() {
    try {
      localStorage.removeItem(CACHE_PREFIX + key)
    } catch {}
  }

  return {
    getCachedResult,
    getCachedTimestamp,
    setCachedResult,
    hasCachedResult,
    clearCache
  }
}
