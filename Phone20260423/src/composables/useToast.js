import { ref } from 'vue'

const toastVisible = ref(false)
const toastTitle = ref('')
const toastDetail = ref('')
let toastTimer = null

export function useToast() {
  function showToast(title, text) {
    toastTitle.value = title
    toastDetail.value = text
    toastVisible.value = true
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toastVisible.value = false }, 2500)
  }

  function cleanup() {
    if (toastTimer) clearTimeout(toastTimer)
  }

  return { toastVisible, toastTitle, toastDetail, showToast, cleanup }
}
