<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '@/lib/api'
import { networks } from '@/data/bundles'

const REFRESH_MS = 120000

const delivery = ref(null)
const deliveryLoading = ref(true)
const deliveryError = ref(false)
let refreshTimer = null

const recentDeliveries = computed(() => delivery.value?.recent ?? [])
const averageMinutes = computed(() => delivery.value?.summary?.averageMinutes ?? null)

async function loadDelivery() {
  try {
    const data = await api.deliveryStats()
    delivery.value = data
    deliveryError.value = false
  } catch {
    if (!delivery.value) deliveryError.value = true
  } finally {
    deliveryLoading.value = false
  }
}

function networkName(id) {
  return networks.find((network) => network.id === id)?.name ?? String(id ?? '').toUpperCase()
}

function networkDotClass(id) {
  if (id === 'mtn') return 'bg-sun-400'
  if (id === 'airtel') return 'bg-net-airtel'
  if (id === 'telecel') return 'bg-net-telecel'
  if (id === 'mashup') return 'bg-net-mashup'
  return 'bg-mist-400'
}

function clockOf(iso) {
  if (!iso) return '--:--'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '--:--'
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function minutesLabel(minutes) {
  const value = Math.max(0, Number(minutes) || 0)
  return value < 1 ? 'under 1 min' : `${value} min`
}

const headline = computed(() => {
  if (averageMinutes.value === null) {
    return 'Delivery times update here as orders complete.'
  }
  if (averageMinutes.value <= 15) {
    return `Deliveries are fast right now — average ${minutesLabel(averageMinutes.value)}.`
  }
  return `Average delivery time right now is ${minutesLabel(averageMinutes.value)}.`
})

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
  <div class="rounded-2xl border border-ink-700 bg-ink-900/50 px-4 py-4 sm:px-6 sm:py-5">
    <p class="flex items-center justify-center gap-2 text-[11px] font-semibold tracking-widest text-mist-400 uppercase">
      <span class="live-dot size-2 rounded-full bg-mint-400" aria-hidden="true"></span>
      Live deliveries
    </p>

    <p
      class="mt-2 flex items-center justify-center gap-2 text-center font-display text-sm leading-snug font-bold text-mint-400 sm:text-base"
    >
      <svg
        viewBox="0 0 24 24"
        class="size-4 shrink-0 text-sun-400"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
      </svg>
      {{ headline }}
    </p>

    <div
      v-if="recentDeliveries.length > 0"
      class="mt-3 divide-y divide-ink-700 overflow-hidden rounded-xl border border-ink-700 bg-ink-850/60"
      aria-live="polite"
    >
      <div
        v-for="item in recentDeliveries"
        :key="item.deliveredAt + item.network"
        class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-3 py-2 text-center text-xs sm:text-sm"
      >
        <span
          class="size-2 shrink-0 rounded-full"
          :class="networkDotClass(item.network)"
          aria-hidden="true"
        ></span>
        <p class="num min-w-0">
          <span class="font-semibold text-mist-100">
            {{ networkName(item.network) }}<template v-if="item.bundleSize"> · {{ item.bundleSize }}</template>
          </span>
          <span class="text-mist-400">
            · placed {{ clockOf(item.placedAt) }} → delivered {{ clockOf(item.deliveredAt) }}
          </span>
        </p>
        <span
          class="num shrink-0 rounded-md bg-mint-400/15 px-2 py-0.5 text-xs font-semibold text-mint-400 ring-1 ring-mint-400/30"
        >
          {{ minutesLabel(item.minutes) }}
        </span>
      </div>
    </div>

    <div
      v-else-if="deliveryLoading"
      class="mt-3 rounded-xl border border-ink-700 bg-ink-850/60 px-3.5 py-3 text-center text-sm text-mist-400"
    >
      Loading the latest deliveries…
    </div>

    <div
      v-else-if="deliveryError"
      class="mt-3 rounded-xl border border-ink-700 bg-ink-850/60 px-3.5 py-3 text-center text-sm text-mist-400"
    >
      Delivery updates are not available right now. Please check again soon.
    </div>

    <div
      v-else
      class="mt-3 rounded-xl border border-ink-700 bg-ink-850/60 px-3.5 py-3 text-center text-sm text-mist-400"
    >
      No deliveries yet. The latest completed orders will show here.
    </div>
  </div>
</template>
