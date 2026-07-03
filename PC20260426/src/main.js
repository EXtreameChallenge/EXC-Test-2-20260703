import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { MotionPlugin } from '@vueuse/motion'
import App from './App.vue'
import router from './router'
import { locale } from './i18n'

// Theme — must run before first paint
import { initTheme } from './composables/useTheme'
initTheme()

// Design System — single source of truth
import './styles/tokens.css'
import './styles/theme.css'
import './styles/element-overrides.css'
import './style.css'

const app = createApp(App)

app.config.errorHandler = (err, instance, info) => {
  console.error('Global error:', err, info)
}

app.use(createPinia())
app.use(ElementPlus)
app.use(MotionPlugin)
app.use(router)
app.mount('#app')
