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

export function setTheme(value) {
  theme.value = value === 'light' ? 'light' : 'dark'
  try {
    window.localStorage.setItem(STORAGE_KEY, theme.value)
  } catch {
    // Ignore storage errors.
  }
}

export function toggleTheme() {
  setTheme(theme.value === 'light' ? 'dark' : 'light')
}
