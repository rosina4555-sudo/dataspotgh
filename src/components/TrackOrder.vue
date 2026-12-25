<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { networks } from '@/data/bundles'
import { formatCedis } from '@/lib/format'
import { orderDisplayInfo } from '@/lib/account'
import {
  formatDate,
  formatPhone,
  isValidPhone,
  normalizePhone,
  normalizeRef,
  statusInfo,
  trackOrder,
} from '@/lib/orders'
import { ui } from '@/lib/ui'
import { theme } from '@/lib/theme'

const mode = ref('phone')
const query = ref('')
const searched = ref(false)
const result = ref(null)
const orders = ref([])
const loading = ref(false)
const errorMessage = ref('')
const inputEl = ref(null)
const closeEl = ref(null)

const status = computed(() =>
  result.value ? orderDisplayInfo(result.value) : statusInfo('pending'),
)

const steps = computed(() => {
  if (!result.value) return []
  const order = result.value
  const paid =
    Boolean(order.paidAt) ||
    ['paid', 'processing', 'delivered'].includes(order.status) ||
    order.failureStage === 'fulfilment'
  const delivered = order.status === 'delivered'
  const failed = ['failed', 'cancelled'].includes(order.status)
  const paymentFailed = failed && !paid
  const deliveryFailed = order.status === 'failed' && paid
  const isAfa = order.service === 'afa' || order.network === 'afa'
  const approvedDetail = order.paymentMethod === 'wallet' ? 'Wallet payment approved' : 'Mobile Money approved'
  const list = [
    { title: 'Order placed', detail: formatDate(order.createdAt), state: 'done' },
    {
      title: 'Payment confirmed',
      detail: paid
        ? approvedDetail
        : paymentFailed
          ? 'Payment did not go through'
          : 'Waiting for Mobile Money approval',
      state: paid ? 'done' : paymentFailed ? 'failed' : 'current',
    },
  ]

  if (deliveryFailed) {
    list.push({
      title: isAfa ? 'AFA registration failed' : 'Delivery failed',
      detail:
        order.failureReason ||
        (isAfa
          ? 'The AFA registration could not be completed.'
          : 'The data bundle could not be delivered.'),
      state: 'failed',
    })
    if (order.refundState === 'refunded') {
      list.push({
        title: 'Refunded',
        detail:
          order.paymentMethod === 'wallet'
            ? 'Refunded to your wallet.'
            : 'Refunded to your Mobile Money number.',
        state: 'done',
      })
    } else if (order.refundState === 'pending') {
      list.push({
        title: 'Refund',
        detail: 'Your refund is being processed. You will get your money back.',
        state: 'current',
      })
    } else if (order.refundState === 'manual') {
      list.push({
        title: 'Refund',
        detail: 'Refund needs review. Contact support with your order reference.',
        state: 'current',
      })
    }
  } else if (order.status === 'cancelled') {
    list.push({
      title: 'Order cancelled',
      detail: 'This order was cancelled.',
      state: 'failed',
    })
  } else {
    list.push({
      title: isAfa ? 'AFA registration' : 'Data delivered',
      detail: delivered
        ? isAfa
          ? 'Your AFA registration is complete.'
          : `Delivered to ${formatPhone(order.phone)}`
        : isAfa
          ? 'Your registration is being processed.'
          : `On its way to ${formatPhone(order.phone)}`,
      state: delivered ? 'done' : 'upcoming',
    })
  }

  return list
})

const placeholder = computed(() =>
  mode.value === 'phone'
    ? 'Enter phone number (e.g., 0241234567)'
    : 'Enter reference (e.g., DS-4K7M2P)',
)

function networkName(id) {
  return networks.find((network) => network.id === id)?.name ?? id
}

function reset() {
  query.value = ''
  result.value = null
  orders.value = []
  searched.value = false
  errorMessage.value = ''
  loading.value = false
}

function openOrder(order) {
  result.value = order
  searched.value = true
  nextTick(() => closeEl.value?.focus())
}

function backToList() {
  result.value = null
  searched.value = true
  nextTick(() => inputEl.value?.focus())
}

function setMode(next) {
  if (mode.value === next) return
  mode.value = next
  reset()
  nextTick(() => inputEl.value?.focus())
}

function close() {
  ui.trackOpen = false
}

async function runSearch() {
  if (loading.value) return
  errorMessage.value = ''
  let params
  if (mode.value === 'phone') {
    query.value = normalizePhone(query.value)
    if (!isValidPhone(query.value)) {
      result.value = null
      orders.value = []
      searched.value = true
      errorMessage.value = 'Enter a valid 10-digit number, for example 024 000 0000.'
      return
    }
    params = { phone: query.value }
  } else {
    query.value = normalizeRef(query.value)
    if (!query.value) {
      result.value = null
      orders.value = []
      searched.value = true
      errorMessage.value = 'Enter your order reference.'
      return
    }
    params = { ref: query.value }
  }

  loading.value = true
  searched.value = false
  result.value = null
  orders.value = []
  try {
    const data = await trackOrder(params)
    const list = Array.isArray(data.orders) ? data.orders : data.order ? [data.order] : []
    orders.value = list
    result.value = list.length === 1 ? list[0] : null
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
    searched.value = true
  }
}

function trackAnother() {
  reset()
  nextTick(() => inputEl.value?.focus())
}

function onKeydown(event) {
  if (event.key === 'Escape' && ui.trackOpen) close()
}

watch(
  () => ui.trackRef,
  (value) => {
    if (!value) return
    mode.value = 'reference'
    searched.value = false
    result.value = null
    orders.value = []
    errorMessage.value = ''
    query.value = normalizeRef(value)
    runSearch()
    ui.trackRef = ''
  },
  { immediate: true },
)

watch(
  () => ui.trackOpen,
  (isOpen) => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    if (!isOpen) {
      reset()
      return
    }
    nextTick(() => {
      if (result.value) closeEl.value?.focus()
      else inputEl.value?.focus()
    })
  },
)

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="ui.trackOpen"
      class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink-950/80 p-4 backdrop-blur-sm"
      :class="{ 'theme-light': theme === 'light' }"
      @click.self="close"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="track-title"
        class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-ink-700 bg-ink-900 shadow-2xl"
      >
        <div class="flex items-center gap-3 border-b border-ink-700 px-5 py-4 sm:px-6">
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-sun-400/15 text-sun-400">
            <svg
              viewBox="0 0 24 24"
              class="size-5"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </span>
          <h2 id="track-title" class="flex-1 font-display text-lg font-bold text-mist-50">
            Track Your Order
          </h2>
          <button
            ref="closeEl"
            type="button"
            class="grid size-9 place-items-center rounded-lg bg-ink-850 text-mist-300 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
            aria-label="Close"
            @click="close"
          >
            <svg
              viewBox="0 0 24 24"
              class="size-5"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div class="px-5 py-5 sm:px-6 sm:py-6">
          <template v-if="result">
            <div aria-live="polite">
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
                    {{ networkName(result.network) }} {{ result.bundleSize }}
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
                  <p class="mt-1 font-medium text-mist-100">{{ formatDate(result.createdAt) }}</p>
                </div>
              </div>

              <ol class="mt-5 space-y-4">
                <li v-for="(step, index) in steps" :key="step.title" class="flex gap-3">
                  <span
                    class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold"
                    :class="
                      step.state === 'upcoming'
                        ? 'border border-ink-600 text-mist-500'
                        : step.state === 'failed'
                          ? 'bg-red-400/20 text-red-300 ring-1 ring-red-400/50'
                          : step.state === 'current'
                            ? 'bg-sun-400/20 text-sun-300 ring-1 ring-sun-400/50'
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
                    <svg
                      v-else-if="step.state === 'failed'"
                      viewBox="0 0 24 24"
                      class="size-3.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M7 7l10 10M17 7L7 17" />
                    </svg>
                    <template v-else>{{ index + 1 }}</template>
                  </span>
                  <div>
                    <p
                      class="text-sm font-semibold"
                      :class="
                        step.state === 'upcoming'
                          ? 'text-mist-500'
                          : step.state === 'failed'
                            ? 'text-red-200'
                            : 'text-mist-100'
                      "
                    >
                      {{ step.title }}
                    </p>
                    <p
                      class="mt-0.5 text-sm"
                      :class="step.state === 'failed' ? 'text-red-300' : 'text-mist-400'"
                    >
                      {{ step.detail }}
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <div class="mt-6 space-y-2.5">
              <button
                v-if="orders.length > 1"
                type="button"
                class="flex w-full items-center justify-center gap-2 rounded-xl border border-ink-600 px-5 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
                @click="backToList"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="size-4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M19 12H5" />
                  <path d="M11 18l-6-6 6-6" />
                </svg>
                Back to orders
              </button>
              <button
                type="button"
                class="w-full rounded-xl border border-ink-600 px-5 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
                @click="trackAnother"
              >
                Track another order
              </button>
            </div>
          </template>

          <template v-else-if="orders.length > 0">
            <div aria-live="polite">
              <p class="text-sm text-mist-400">Found {{ orders.length }} orders for</p>
              <p class="num font-display text-xl font-bold text-mist-50">{{ formatPhone(query) }}</p>
              <p class="mt-1 text-xs text-mist-400">Tap an order to see its details and timeline.</p>
            </div>

            <ul class="mt-4 space-y-2.5">
              <li v-for="order in orders" :key="order.ref">
                <button
                  type="button"
                  class="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-850 px-3.5 py-3 text-left transition-colors duration-150 hover:border-sun-400/60 hover:bg-ink-800"
                  @click="openOrder(order)"
                >
                  <span class="min-w-0">
                    <span class="num block text-sm font-bold text-sun-400">{{ order.ref }}</span>
                    <span class="mt-0.5 block text-sm text-mist-200">
                      {{ networkName(order.network) }} {{ order.bundleSize }} · {{ formatCedis(order.amount) }}
                    </span>
                    <span class="mt-0.5 block text-xs text-mist-400">{{ formatDate(order.createdAt) }}</span>
                  </span>
                  <span
                    class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
                    :class="orderDisplayInfo(order).pillClass"
                  >
                    {{ orderDisplayInfo(order).label }}
                  </span>
                </button>
              </li>
            </ul>

            <button
              type="button"
              class="mt-5 w-full rounded-xl border border-ink-600 px-5 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
              @click="trackAnother"
            >
              Track another order
            </button>
          </template>

          <template v-else>
            <div class="flex rounded-xl border border-ink-700 bg-ink-950/60 p-1" role="tablist">
              <button
                type="button"
                role="tab"
                :aria-selected="mode === 'phone'"
                class="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors duration-150"
                :class="
                  mode === 'phone'
                    ? 'bg-ink-700 text-sun-300'
                    : 'text-mist-400 hover:text-mist-100'
                "
                @click="setMode('phone')"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="size-4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path
                    d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"
                  />
                </svg>
                Phone Number
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="mode === 'reference'"
                class="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors duration-150"
                :class="
                  mode === 'reference'
                    ? 'bg-ink-700 text-sun-300'
                    : 'text-mist-400 hover:text-mist-100'
                "
                @click="setMode('reference')"
              >
                <span class="font-display text-base font-bold" aria-hidden="true">#</span>
                Reference
              </button>
            </div>

            <form class="mt-4" novalidate @submit.prevent="runSearch">
              <label for="track-query" class="sr-only">
                {{ mode === 'phone' ? 'Phone number' : 'Order reference' }}
              </label>
              <div class="relative">
                <span
                  class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-mist-400"
                  aria-hidden="true"
                >
                  <svg
                    v-if="mode === 'phone'"
                    viewBox="0 0 24 24"
                    class="size-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path
                      d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"
                    />
                  </svg>
                  <span v-else class="font-display text-base font-bold">#</span>
                </span>
                <input
                  id="track-query"
                  ref="inputEl"
                  v-model="query"
                  :type="mode === 'phone' ? 'tel' : 'text'"
                  :inputmode="mode === 'phone' ? 'tel' : 'text'"
                  name="query"
                  :placeholder="placeholder"
                  autocomplete="off"
                  spellcheck="false"
                  class="field num bg-ink-850 pl-11"
                  @input="searched = false; errorMessage = ''"
                />
              </div>

              <button
                type="submit"
                class="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sun-400 px-5 py-3.5 text-base font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500 disabled:opacity-60"
                :disabled="loading"
              >
                <svg
                  v-if="loading"
                  class="size-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 3a9 9 0 1 0 9 9" />
                </svg>
                <svg
                  v-else
                  viewBox="0 0 24 24"
                  class="size-4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                {{ loading ? 'Checking…' : 'Track Order' }}
              </button>
            </form>

            <div v-if="searched && errorMessage" class="mt-4 rounded-xl border border-ink-700 bg-ink-850 px-4 py-3" aria-live="polite">
              <p class="text-sm font-semibold text-mist-100">No order found</p>
              <p class="mt-1 text-sm leading-relaxed text-mist-400">{{ errorMessage }}</p>
            </div>

            <p
              v-else-if="!loading"
              class="mt-4 rounded-xl border border-ink-700 bg-ink-850 px-4 py-3 text-sm leading-relaxed text-mist-400"
            >
              Enter your phone number or order reference to check your order status.
            </p>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>
