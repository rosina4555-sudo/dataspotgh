<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '@/lib/api'

defineProps({
  embedded: { type: Boolean, default: false },
})

const REFRESH_MS = 60000

const TONE_LABELS = {
  info: 'Notice',
  success: 'Good news',
  warning: 'Heads up',
  promo: 'Offer',
}

const notifications = ref([])
const dismissed = ref(new Set())
let refreshTimer = null

const visible = computed(() =>
  notifications.value.filter((item) => !dismissed.value.has(item.id)),
)

function toneLabel(tone) {
  return TONE_LABELS[tone] ?? TONE_LABELS.info
}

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
        <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 9v6h3l5 4V5L7 9H4z" />
          <path d="M16 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a8 8 0 0 1 0 12" />
        </svg>
      </span>

      <div class="notice-body">
        <div class="notice-head">
          <span class="notice-kicker">
            <span class="notice-kicker-dot" aria-hidden="true"></span>
            {{ toneLabel(item.tone) }}
          </span>
          <h2 v-if="item.title" class="notice-title">{{ item.title }}</h2>
        </div>
        <p class="notice-message">{{ item.message }}</p>
      </div>

      <button
        type="button"
        class="notice-close"
        aria-label="Hide notification"
        @click="dismiss(item.id)"
      >
        <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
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
  margin: 1.25rem auto 0;
  padding: 0 1.25rem;
}

.notice-stack {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.notice-wrap .notice + .notice {
  margin-top: 0.75rem;
}

@media (min-width: 640px) {
  .notice-wrap {
    padding: 0 2rem;
  }
}

.notice {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 1rem;
  border-radius: 1.25rem;
  border: 1px solid var(--notice-border);
  background: var(--notice-bg);
  padding: 1.05rem 1.15rem;
  box-shadow: 0 20px 42px var(--notice-shadow), inset 0 1px 0 rgb(255 255 255 / 0.16);
  animation: notice-pop 0.38s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.notice::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(260px 150px at 88% 0%, rgb(255 255 255 / 0.2), transparent 70%);
  pointer-events: none;
}

.notice::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 55%;
  height: 3px;
  background: linear-gradient(90deg, transparent, var(--notice-accent), transparent);
  animation: notice-sheen 3.8s ease-in-out infinite;
  pointer-events: none;
}

.notice--info {
  --notice-accent: #7fd0ff;
  --notice-border: rgb(125 208 255 / 0.48);
  --notice-bg:
    radial-gradient(480px 190px at 0% 0%, rgb(56 189 248 / 0.4), transparent 65%),
    linear-gradient(120deg, #0a2c55 0%, #0e4f8a 48%, #0a3a70 100%);
  --notice-icon-bg: linear-gradient(145deg, #38bdf8, #1d6fd8);
  --notice-icon-color: #ffffff;
  --notice-icon-shadow: rgb(56 189 248 / 0.5);
  --notice-shadow: rgb(4 43 86 / 0.4);
  --notice-pill-bg: rgb(255 255 255 / 0.15);
  --notice-pill-text: #e6f5ff;
}

.notice--success {
  --notice-accent: #6df0b4;
  --notice-border: rgb(109 240 180 / 0.48);
  --notice-bg:
    radial-gradient(480px 190px at 0% 0%, rgb(52 211 153 / 0.38), transparent 65%),
    linear-gradient(120deg, #053b2d 0%, #0b6b4f 48%, #0b4d3d 100%);
  --notice-icon-bg: linear-gradient(145deg, #34d399, #0f8f62);
  --notice-icon-color: #ffffff;
  --notice-icon-shadow: rgb(52 211 153 / 0.5);
  --notice-shadow: rgb(2 59 45 / 0.4);
  --notice-pill-bg: rgb(255 255 255 / 0.15);
  --notice-pill-text: #e3fff2;
}

.notice--warning {
  --notice-accent: #ffd65c;
  --notice-border: rgb(255 214 92 / 0.5);
  --notice-bg:
    radial-gradient(480px 190px at 0% 0%, rgb(251 146 60 / 0.42), transparent 65%),
    linear-gradient(120deg, #4a2506 0%, #8a4b0c 48%, #6d3608 100%);
  --notice-icon-bg: linear-gradient(145deg, #ffd12e, #f08a00);
  --notice-icon-color: #2b1502;
  --notice-icon-shadow: rgb(255 209 46 / 0.45);
  --notice-shadow: rgb(69 35 3 / 0.4);
  --notice-pill-bg: rgb(255 255 255 / 0.16);
  --notice-pill-text: #fff3d1;
}

.notice--promo {
  --notice-accent: #ffc44d;
  --notice-border: rgb(255 196 77 / 0.5);
  --notice-bg:
    radial-gradient(480px 190px at 0% 0%, rgb(192 132 252 / 0.42), transparent 65%),
    linear-gradient(120deg, #3b1769 0%, #7c2d6c 45%, #a34a12 100%);
  --notice-icon-bg: linear-gradient(145deg, #ffd12e, #ff7a1a);
  --notice-icon-color: #2b1502;
  --notice-icon-shadow: rgb(255 196 77 / 0.45);
  --notice-shadow: rgb(59 23 105 / 0.42);
  --notice-pill-bg: rgb(255 255 255 / 0.16);
  --notice-pill-text: #fff3d1;
}

.notice-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.85rem;
  height: 2.85rem;
  border-radius: 1rem;
  background: var(--notice-icon-bg);
  color: var(--notice-icon-color);
  box-shadow: 0 10px 22px var(--notice-icon-shadow);
  animation: notice-bob 3.6s ease-in-out infinite;
}

.notice-body {
  min-width: 0;
  flex: 1;
}

.notice-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.65rem;
}

.notice-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 999px;
  background: var(--notice-pill-bg);
  color: var(--notice-pill-text);
  padding: 0.22rem 0.6rem;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  backdrop-filter: blur(4px);
}

.notice-kicker-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background: var(--notice-accent);
  box-shadow: 0 0 0 4px rgb(255 255 255 / 0.12);
  animation: notice-pulse 1.7s ease-in-out infinite;
}

.notice-title {
  color: #ffffff;
  font-family: 'Space Grotesk', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.notice-message {
  margin-top: 0.35rem;
  color: #f0f6ff;
  font-size: 0.925rem;
  line-height: 1.55;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.notice-close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.8rem;
  background: var(--notice-pill-bg);
  color: var(--notice-pill-text);
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.notice-close:hover {
  background: rgb(255 255 255 / 0.28);
  transform: scale(1.04);
}

.notice-close:active {
  transform: scale(0.96);
}

@media (max-width: 639px) {
  .notice {
    align-items: flex-start;
    gap: 0.75rem;
    border-radius: 1.1rem;
    padding: 0.9rem;
  }

  .notice-icon {
    width: 2.4rem;
    height: 2.4rem;
    border-radius: 0.85rem;
  }

  .notice-title {
    font-size: 0.98rem;
  }

  .notice-message {
    font-size: 0.875rem;
  }

  .notice-close {
    width: 2rem;
    height: 2rem;
  }
}

/* Light theme: softer gradients and dark text for strong contrast. */
.theme-light .notice--info {
  --notice-border: #7dd3fc;
  --notice-bg: linear-gradient(120deg, #e0f2fe 0%, #dbeafe 55%, #e0f7ff 100%);
  --notice-shadow: rgb(14 116 144 / 0.16);
  --notice-pill-bg: rgb(14 116 144 / 0.1);
  --notice-pill-text: #0c4a6e;
}

.theme-light .notice--success {
  --notice-border: #6ee7b7;
  --notice-bg: linear-gradient(120deg, #dcfce7 0%, #d1fae5 55%, #e7fdf5 100%);
  --notice-shadow: rgb(5 122 85 / 0.14);
  --notice-pill-bg: rgb(5 122 85 / 0.1);
  --notice-pill-text: #065f46;
}

.theme-light .notice--warning {
  --notice-border: #fcd34d;
  --notice-bg: linear-gradient(120deg, #fef3c7 0%, #ffedd5 55%, #fff7e0 100%);
  --notice-shadow: rgb(180 83 9 / 0.14);
  --notice-pill-bg: rgb(180 83 9 / 0.1);
  --notice-pill-text: #7c2d12;
}

.theme-light .notice--promo {
  --notice-border: #f0abfc;
  --notice-bg: linear-gradient(120deg, #f3e8ff 0%, #fce7f3 50%, #ffedd5 100%);
  --notice-shadow: rgb(126 34 206 / 0.14);
  --notice-pill-bg: rgb(126 34 206 / 0.1);
  --notice-pill-text: #581c87;
}

.theme-light .notice::before {
  background: radial-gradient(260px 150px at 88% 0%, rgb(255 255 255 / 0.7), transparent 70%);
}

.theme-light .notice-title {
  color: #0f172a;
}

.theme-light .notice-message {
  color: #26364f;
}

.theme-light .notice-close {
  color: #1e293b;
}

.theme-light .notice-close:hover {
  background: rgb(15 23 42 / 0.1);
}

@keyframes notice-pop {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes notice-sheen {
  0% {
    transform: translateX(-120%);
  }
  60%,
  100% {
    transform: translateX(240%);
  }
}

@keyframes notice-bob {
  0%,
  100% {
    transform: translateY(0) rotate(-2deg);
  }
  50% {
    transform: translateY(-3px) rotate(2deg);
  }
}

@keyframes notice-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.55;
    transform: scale(0.8);
  }
}

@media (prefers-reduced-motion: reduce) {
  .notice,
  .notice::after,
  .notice-icon,
  .notice-kicker-dot {
    animation: none;
  }
}
</style>
