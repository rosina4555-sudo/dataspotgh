import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)

router.isReady().then(() => {
  app.mount('#app')

  const boot = document.getElementById('boot')
  if (boot) {
    // Keep the loading screen on screen for a moment so it does not just flash.
    // Agent storefronts use their own page loader and should leave quickly.
    const minShowMs = window.location.pathname.startsWith('/store/') ? 0 : 1400
    const waitMs = Math.max(0, minShowMs - performance.now())
    window.setTimeout(() => {
      boot.classList.add('boot-done')
      window.setTimeout(() => boot.remove(), 450)
    }, waitMs)
  }
})
