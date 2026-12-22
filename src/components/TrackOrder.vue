<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { formatCedis } from '@/lib/format'
import {
  ORDER_STATUS,
  findOrder,
  formatDate,
  formatPhone,
  getOrders,
  normalizeRef,
} from '@/lib/orders'
import { ui } from '@/lib/ui'

const query = ref('')
const searched = ref(false)
const result = ref(null)
const recentOrders = ref([])

const status = computed(() =>
  result.value ? (ORDER_STATUS[result.value.status] ?? ORDER_STATUS.placed) : null,
)

const steps = computed(() => {
  if (!result.value) return []
  const delivered = result.value.status === 'delivered'
  return [
    { title: 'Order placed', detail: formatDate(result.value.placedAt), state: 'done' },
    {
      title: 'Payment confirmed',
      detail: delivered ? 'Mobile Money approved' : 'Waiting for Mobile Money approval',
      state: delivered ? 'done' : 'current',
    },
    {
      title: 'Data delivered',
      detail: `On its way to ${formatPhone(result.value.phone)}`,
      state: delivered ? 'done' : 'upcoming',
    },
  ]
})

function refreshRecent() {
  recentOrders.value = getOrders().slice(0, 4)
}

function runSearch() {
  const refCode = normalizeRef(query.value)
  query.value = refCode
  result.value = findOrder(refCode)
  searched.value = true
  refreshRecent()
}

function pickOrder(order) {
  query.value = order.ref
  runSearch()
}

watch(
  () => ui.trackRef,
  (value) => {
    if (!value) return
    query.value = value
    runSearch()
    ui.trackRef = ''
  },
  { immediate: true },
)

onMounted(refreshRecent)
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
    <div>
      <h2 class="font-display text-3xl font-bold tracking-tight text-mist-50 sm:text-4xl">
        Track your data
      </h2>
      <p class="mt-2 max-w-md text-mist-300">
        Enter the reference from your order to see where it is.
      </p>

      <form class="mt-6 flex flex-col gap-3 sm:flex-row" novalidate @submit.prevent="runSearch">
        <label for="track-ref" class="sr-only">Order reference</label>
        <input
          id="track-ref"
          v-model="query"
          type="text"
          name="reference"
          placeholder="DS-XXXXXX"
          autocomplete="off"
          spellcheck="false"
          class="field num sm:flex-1"
        />
        <button
          type="submit"
          class="rounded-xl bg-sun-400 px-6 py-3.5 text-base font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500"
        >
          Track
        </button>
      </form>

      <div v-if="recentOrders.length" class="mt-5">
        <p class="text-sm text-mist-400">Orders on this device</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            v-for="order in recentOrders"
            :key="order.ref"
            type="button"
            class="num rounded-lg border border-ink-600 bg-ink-900 px-3 py-1.5 text-sm font-medium text-mist-200 transition-colors duration-150 hover:border-sun-400 hover:text-sun-300"
            @click="pickOrder(order)"
          >
            {{ order.ref }}
          </button>
        </div>
      </div>
    </div>

    <div aria-live="polite">
      <div v-if="result" class="rounded-2xl border border-ink-700 bg-ink-850 p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-sm text-mist-400">Order reference</p>
            <p class="num font-display text-xl font-bold text-mist-50">{{ result.ref }}</p>
          </div>
          <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="status.pillClass">
            {{ status.label }}
          </span>
        </div>

        <div class="mt-5 grid grid-cols-2 gap-4 border-y border-ink-700 py-4 text-sm">
          <div>
            <p class="text-mist-400">Bundle</p>
            <p class="mt-1 font-medium text-mist-100">
              {{ result.networkName }} {{ result.bundleSize }}
            </p>
          </div>
          <div>
            <p class="text-mist-400">Amount</p>
            <p class="num mt-1 font-medium text-sun-400">{{ formatCedis(result.amount) }}</p>
          </div>
          <div>
            <p class="text-mist-400">Phone</p>
            <p class="num mt-1 font-medium text-mist-100">{{ formatPhone(result.phone) }}</p>
          </div>
          <div>
            <p class="text-mist-400">Placed</p>
            <p class="mt-1 font-medium text-mist-100">{{ formatDate(result.placedAt) }}</p>
          </div>
        </div>

        <ol class="mt-5 space-y-4">
          <li v-for="(step, index) in steps" :key="step.title" class="flex gap-3">
            <span
              class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold"
              :class="
                step.state === 'upcoming'
                  ? 'border border-ink-600 text-mist-500'
                  : 'bg-sun-400 text-ink-950'
              "
            >
              <svg
                v-if="step.state === 'done'"
                viewBox="0 0 24 24"
                class="size-3.5"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              <template v-else>{{ index + 1 }}</template>
            </span>
            <div>
              <p
                class="text-sm font-semibold"
                :class="step.state === 'upcoming' ? 'text-mist-500' : 'text-mist-100'"
              >
                {{ step.title }}
              </p>
              <p class="mt-0.5 text-sm text-mist-400">{{ step.detail }}</p>
            </div>
          </li>
        </ol>
      </div>

      <div v-else-if="searched" class="rounded-2xl border border-ink-700 bg-ink-850 p-6">
        <p class="font-display text-lg font-bold text-mist-100">No order found</p>
        <p class="mt-1.5 text-sm text-mist-400">
          Check the reference and try again. References look like DS-4K7M2P.
        </p>
      </div>

      <div v-else class="rounded-2xl border border-dashed border-ink-700 bg-ink-900/50 p-6">
        <p class="text-sm leading-relaxed text-mist-400">
          No reference yet? Buy a bundle above, then come back with the reference from your order.
        </p>
      </div>
    </div>
  </div>
</template>
