<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '@/lib/api'

defineProps({
  embedded: { type: Boolean, default: false },
})

const REFRESH_MS = 60000

const notifications = ref([])
const dismissed = ref(new Set())
let refreshTimer = null

const visible = computed(() =>
  notifications.value.filter((item) => !dismissed.value.has(item.id)),
)

async function loadNotifications() {
  try {
    const data = await api.notifications()
    notifications.value = Array.isArray(data?.notifications) ? data.notifications : []
  } catch {
    // Keep the current banners if the refresh fails.
  }
}

function dismiss(id) {
  const next = new Set(dismissed.value)
  next.add(id)
  dismissed.value = next
}

function handleVisibility() {
  if (document.visibilityState === 'visible') loadNotifications()
}

onMounted(() => {
  loadNotifications()
  refreshTimer = window.setInterval(loadNotifications, REFRESH_MS)
  document.addEventListener('visibilitychange', handleVisibility)
})

onUnmounted(() => {
  if (refreshTimer) window.clearInterval(refreshTimer)
  document.removeEventListener('visibilitychange', handleVisibility)
})
</script>

<template>
  <div v-if="visible.length" :class="embedded ? 'notice-stack' : 'notice-wrap'">
    <div
      v-for="item in visible"
      :key="item.id"
      class="notice"
      :class="`notice--${item.tone}`"
      role="status"
    >
      <span class="notice-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
      </span>

      <div class="notice-body">
        <p v-if="item.title" class="notice-title">{{ item.title }}</p>
        <p class="notice-message">{{ item.message }}</p>
      </div>

      <button
        type="button"
        class="notice-close"
        aria-label="Hide notification"
        @click="dismiss(item.id)"
      >
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.notice-wrap {
  width: 100%;
  max-width: 72rem;
  margin: 1rem auto 0;
  padding: 0 1.25rem;
}

.notice-stack {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-bottom: 1.1rem;
}

.notice-wrap .notice + .notice {
  margin-top: 0.65rem;
}

@media (min-width: 640px) {
  .notice-wrap {
    padding: 0 2rem;
  }
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
  border-radius: 1rem;
  border: 1px solid rgb(255 255 255 / 0.1);
  border-left: 4px solid var(--notice-accent);
  background: linear-gradient(135deg, rgb(24 34 50 / 0.96), rgb(17 32 56 / 0.96));
  padding: 0.85rem 1rem;
  box-shadow: 0 14px 30px rgb(2 6 23 / 0.22);
}

.notice--info {
  --notice-accent: #4da3ff;
  --notice-icon-bg: rgb(77 163 255 / 0.16);
  --notice-icon-color: #9fd0ff;
}

.notice--success {
  --notice-accent: #3ddc97;
  --notice-icon-bg: rgb(61 220 151 / 0.16);
  --notice-icon-color: #8bf0c2;
}

.notice--warning {
  --notice-accent: #ffd12e;
  --notice-icon-bg: rgb(255 209 46 / 0.16);
  --notice-icon-color: #ffe680;
}

.notice--promo {
  --notice-accent: #ff9f43;
  --notice-icon-bg: rgb(255 159 67 / 0.16);
  --notice-icon-color: #ffc38a;
}

.notice-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 0.65rem;
  background: var(--notice-icon-bg);
  color: var(--notice-icon-color);
}

.notice-body {
  min-width: 0;
  flex: 1;
}

.notice-title {
  color: var(--color-mist-50);
  font-family: 'Space Grotesk', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.3;
}

.notice-message {
  color: var(--color-mist-200);
  font-size: 0.875rem;
  line-height: 1.5;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.notice-title + .notice-message {
  margin-top: 0.15rem;
}

.notice-close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.55rem;
  color: var(--color-mist-400);
  transition: background-color 0.15s ease, color 0.15s ease;
}

.notice-close:hover {
  background: rgb(255 255 255 / 0.08);
  color: var(--color-mist-50);
}

.theme-light .notice {
  border-color: #d6dfec;
  border-left-color: var(--notice-accent);
  background: #ffffff;
  box-shadow: 0 10px 24px rgb(15 23 42 / 0.06);
}

.theme-light .notice-title {
  color: #0f172a;
}

.theme-light .notice-message {
  color: #2f3f57;
}

.theme-light .notice-close {
  color: #5d6e8a;
}

.theme-light .notice-close:hover {
  background: #eef2f8;
  color: #0f172a;
}
</style>
