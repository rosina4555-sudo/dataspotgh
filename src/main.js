import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)

app.mount('#app')

const boot = document.getElementById('boot')
if (boot) {
  window.requestAnimationFrame(() => {
    boot.classList.add('boot-done')
    window.setTimeout(() => boot.remove(), 450)
  })
}
