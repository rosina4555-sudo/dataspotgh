import { ref } from 'vue'

const STORAGE_KEY = 'dataspot-theme'

function readTheme() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage errors.
  }
  return 'dark'
}

export const theme = ref(readTheme())

function applyTheme() {
  document.body?.classList.toggle('theme-light', theme.value === 'light')
  document.documentElement.dataset.theme = theme.value
}

export function setTheme(value) {
  theme.value = value === 'light' ? 'light' : 'dark'
  try {
    window.localStorage.setItem(STORAGE_KEY, theme.value)
  } catch {
    // Ignore storage errors.
  }
  applyTheme()
}

export function toggleTheme() {
  setTheme(theme.value === 'light' ? 'dark' : 'light')
}

applyTheme()
