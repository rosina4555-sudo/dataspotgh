import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)

app.mount('#app')

const boot = document.getElementById('boot')
if (boot) {
  // Keep the loading screen on screen for a moment so it does not just flash.
  const minShowMs = 1400
  const waitMs = Math.max(0, minShowMs - performance.now())
  window.setTimeout(() => {
    boot.classList.add('boot-done')
    window.setTimeout(() => boot.remove(), 450)
  }, waitMs)
}
