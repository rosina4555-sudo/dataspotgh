<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '@/lib/api'
import { networks } from '@/data/bundles'

const REFRESH_MS = 120000

const delivery = ref(null)
const deliveryLoading = ref(true)
const deliveryError = ref(false)
const lastChecked = ref(null)
const open = ref(true)
let refreshTimer = null

const latest = computed(() => (delivery.value?.recent ?? [])[0] ?? null)

const timing = computed(() => {
  if (!latest.value) return null
  const minutes = Number(latest.value.minutes ?? 0)
  if (minutes <= 5) {
    return {
      label: 'Very fast delivery',
      short: 'Very fast',
      dot: 'bg-mint-400',
      text: 'text-mint-400',
      edge: 'bg-mint-400',
      pill: 'border-mint-400/40 bg-mint-400/10 text-mint-400',
    }
  }
  if (minutes <= 15) {
    return {
      label: 'Fast delivery',
      short: 'Fast',
      dot: 'bg-sun-400',
      text: 'text-sun-300',
      edge: 'bg-sun-400',
      pill: 'border-sun-400/40 bg-sun-400/10 text-sun-300',
    }
  }
  return {
    label: 'Slow delivery',
    short: 'Slow',
    dot: 'bg-red-400',
    text: 'text-red-300',
    edge: 'bg-red-400',
    pill: 'border-red-400/40 bg-red-400/10 text-red-300',
  }
})

function networkName(id) {
  return networks.find((network) => network.id === id)?.name ?? String(id ?? '').toUpperCase()
}

function networkDotClass(id) {
  if (id === 'mtn') return 'bg-sun-400'
  if (id === 'mtn-express') return 'bg-[#ff7a00]'
  if (id === 'airtel') return 'bg-net-airtel'
  if (id === 'telecel') return 'bg-net-telecel'
  if (id === 'mashup') return 'bg-net-mashup'
  return 'bg-mist-400'
}

function formatDateTime(iso) {
  if (!iso) return '--'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '--'
  const day = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true })
  return `${day}, ${time}`
}

async function loadDelivery() {
  try {
    const data = await api.deliveryStats()
    delivery.value = data
    deliveryError.value = false
    lastChecked.value = new Date().toISOString()
  } catch {
    if (!delivery.value) deliveryError.value = true
  } finally {
    deliveryLoading.value = false
  }
}

function handleVisibility() {
  if (document.visibilityState === 'visible') loadDelivery()
}

onMounted(() => {
  loadDelivery()
  refreshTimer = window.setInterval(loadDelivery, REFRESH_MS)
  document.addEventListener('visibilitychange', handleVisibility)
})

onUnmounted(() => {
  if (refreshTimer) window.clearInterval(refreshTimer)
  document.removeEventListener('visibilitychange', handleVisibility)
})
</script>

<template>
  <div
    class="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-900/50"
    aria-live="polite"
  >
    <span
      class="absolute inset-y-0 left-0 w-1"
      :class="timing ? timing.edge : 'bg-sun-400'"
      aria-hidden="true"
    ></span>

    <div class="flex items-center gap-2.5 py-2 pr-3 pl-4 sm:gap-3 sm:pr-4 sm:pl-5">
      <span
        class="grid size-8 shrink-0 place-items-center rounded-lg bg-sun-400 text-ink-950 sm:size-9"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" class="size-4 sm:size-[18px]" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l2.8 1.8" />
        </svg>
      </span>

      <div class="min-w-0 flex-1">
        <p class="text-[9px] leading-none font-semibold tracking-[0.16em] text-sun-400 uppercase sm:text-[10px]">
          Estimated delivery
        </p>
        <p class="mt-1 flex items-center gap-1.5 truncate font-display text-sm leading-tight font-bold sm:text-base">
          <template v-if="timing">
            <span class="size-1.5 shrink-0 rounded-full" :class="timing.dot" aria-hidden="true"></span>
            <span :class="timing.text">{{ timing.label }}</span>
          </template>
          <span v-else class="text-mist-100">Live delivery status</span>
        </p>
      </div>

      <span
        class="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase sm:px-2.5 sm:text-[10px]"
        :class="timing ? timing.pill : 'border-mint-400/40 bg-mint-400/10 text-mint-400'"
      >
        <span class="live-dot size-1.5 rounded-full bg-current" aria-hidden="true"></span>
        Live
      </span>

      <button
        type="button"
        class="grid size-6 shrink-0 place-items-center rounded-lg text-mist-400 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-100"
        :aria-expanded="open"
        aria-label="Toggle delivery details"
        @click="open = !open"
      >
        <svg
          viewBox="0 0 24 24"
          class="size-3.5 transition-transform duration-200"
          :class="open ? '' : 'rotate-180'"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 15 6-6 6 6" />
        </svg>
      </button>
    </div>

    <div v-if="open" class="border-t border-ink-700/70 px-4 pt-2 pb-2.5 sm:px-5 sm:pb-3">
      <template v-if="latest">
        <p class="text-[11px] leading-snug text-mist-300 sm:text-xs">
          Based on the most recently completed order for
          <span class="font-semibold text-mist-100">{{ networkName(latest.network) }}<template v-if="latest.bundleSize"> · {{ latest.bundleSize }}</template></span>
        </p>

        <div class="mt-2 grid grid-cols-2 gap-2">
          <div class="rounded-lg border border-ink-700 bg-ink-850/70 px-2.5 py-1.5 sm:px-3">
            <p class="flex items-center gap-1.5 text-[8px] font-semibold tracking-[0.14em] text-sun-400 uppercase sm:text-[9px]">
              <span class="size-1.5 shrink-0 rounded-full" :class="networkDotClass(latest.network)" aria-hidden="true"></span>
              Last placed
            </p>
            <p class="num mt-0.5 text-[11px] leading-tight font-semibold text-mist-50 sm:text-sm">
              {{ formatDateTime(latest.placedAt) }}
            </p>
          </div>
          <div class="rounded-lg border border-ink-700 bg-ink-850/70 px-2.5 py-1.5 sm:px-3">
            <p class="flex items-center gap-1.5 text-[8px] font-semibold tracking-[0.14em] text-sun-400 uppercase sm:text-[9px]">
              <span class="size-1.5 shrink-0 rounded-full bg-mint-400" aria-hidden="true"></span>
              Last delivered
            </p>
            <p class="num mt-0.5 text-[11px] leading-tight font-semibold text-mist-50 sm:text-sm">
              {{ formatDateTime(latest.deliveredAt) }}
            </p>
          </div>
        </div>

        <p class="mt-2 text-[10px] leading-snug text-mist-400">
          Updates every 2 min<span v-if="lastChecked"> · Last checked: {{ formatDateTime(lastChecked) }}</span>
        </p>
      </template>

      <p v-else-if="deliveryLoading" class="text-xs text-mist-400">
        Loading the latest deliveries…
      </p>

      <p v-else-if="deliveryError" class="text-xs text-mist-400">
        Delivery updates are not available right now. Please check again soon.
      </p>

      <p v-else class="text-xs text-mist-400">
        No deliveries yet. The latest completed orders will show here.
      </p>
    </div>
  </div>
</template>
