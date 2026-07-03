import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

interface ShortcutHandler {
  key: string
  ctrl?: boolean
  meta?: boolean
  shift?: boolean
  action: () => void
  description: string
}

export function useKeyboardShortcuts(options?: {
  commandPaletteRef?: { value: { toggle: () => void } | null }
  searchInputRef?: { value: HTMLInputElement | null }
}) {
  const router = useRouter()

  const menuRoutes = [
    '/admin/dashboard',
    '/admin/fleet/vehicles',
    '/admin/fleet/map',
    '/admin/scene/list',
    '/admin/dispatch/tasks',
    '/admin/analytics/overview',
    '/admin/ai/conversation',
    '/admin/faults/alerts',
    '/admin/faults/orders',
  ]

  const shortcuts: ShortcutHandler[] = [
    {
      key: 'k',
      ctrl: true,
      action: () => options?.commandPaletteRef?.value?.toggle(),
      description: '打开命令面板',
    },
    {
      key: 'k',
      meta: true,
      action: () => options?.commandPaletteRef?.value?.toggle(),
      description: '打开命令面板',
    },
    ...Array.from({ length: 9 }, (_, i) => ({
      key: String(i + 1),
      ctrl: true,
      action: () => router.push(menuRoutes[i]),
      description: `切换到菜单 ${i + 1}`,
    })),
    {
      key: '/',
      action: () => {
        const input = options?.searchInputRef?.value
        if (input) {
          input.focus()
        } else {
          options?.commandPaletteRef?.value?.toggle()
        }
      },
      description: '聚焦搜索',
    },
    {
      key: 'Escape',
      action: () => options?.commandPaletteRef?.value?.toggle?.(),
      description: '关闭面板',
    },
    {
      key: 'r',
      ctrl: true,
      action: () => window.location.reload(),
      description: '刷新页面',
    },
    {
      key: 'n',
      ctrl: true,
      action: () => router.push('/admin/dispatch/tasks'),
      description: '新建任务',
    },
  ]

  function isInputFocused(): boolean {
    const el = document.activeElement
    if (!el) return false
    const tag = el.tagName.toLowerCase()
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable
  }

  function handleKeydown(e: KeyboardEvent) {
    // Skip shortcuts when typing in input fields (except Escape and Cmd+K)
    if (isInputFocused() && e.key !== 'Escape' && !(e.metaKey || e.ctrlKey)) {
      return
    }

    for (const shortcut of shortcuts) {
      const keyMatch = e.key === shortcut.key || e.key.toLowerCase() === shortcut.key.toLowerCase()
      const ctrlMatch = shortcut.ctrl ? (e.ctrlKey || e.metaKey) : !(e.ctrlKey || e.metaKey)
      const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey

      if (keyMatch && ctrlMatch && shiftMatch) {
        e.preventDefault()
        shortcut.action()
        return
      }
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
  })

  return { shortcuts }
}
