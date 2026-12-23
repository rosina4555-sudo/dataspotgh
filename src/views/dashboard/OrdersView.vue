<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import PaginationControls from '@/components/PaginationControls.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { formatPhone } from '@/lib/orders'
import {
  ORDER_FILTERS,
  formatDateTime,
  networkName,
  orderStatusInfo,
} from '@/lib/account'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const activeFilter = ref('all')
const page = ref(1)
const pagination = ref(null)
const orders = ref([])
const counts = ref({})
let requestId = 0

const totalCount = computed(() =>
  Object.values(counts.value).reduce((sum, value) => sum + Number(value || 0), 0),
)

function countFor(id) {
  return id === 'all' ? totalCount.value : Number(counts.value[id] ?? 0)
}

function paymentLabel(method) {
  return method === 'wallet' ? 'Wallet' : 'Mobile Money'
}

async function load(status = activeFilter.value, pageNumber = page.value) {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  const current = ++requestId
  loading.value = true
  error.value = ''
  try {
    const result = await api.accountOrders(session.token, status, pageNumber)
    if (current !== requestId) return
    orders.value = result.orders ?? []
    counts.value = result.counts ?? {}
    pagination.value = result.pagination ?? null
    page.value = result.pagination?.page ?? pageNumber
  } catch (err) {
    if (current !== requestId) return
    if (err.status === 401) {
      clearSession()
      await router.replace('/login')
      return
    }
    error.value = err.message
  } finally {
    if (current === requestId) loading.value = false
  }
}

function goPage(nextPage) {
  load(activeFilter.value, nextPage)
}

watch(activeFilter, (status) => {
  page.value = 1
  load(status, 1)
})

onMounted(() => load('all', 1))
</script>

<template>
  <div class="space-y-5">
    <div class="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter orders by status">
      <button
        v-for="filter in ORDER_FILTERS"
        :key="filter.id"
        type="button"
        class="inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors duration-150"
        :class="activeFilter === filter.id ? 'bg-sun-400 text-ink-950' : 'border border-ink-700 bg-ink-900/60 text-mist-300 hover:bg-ink-800 hover:text-mist-50'"
        :aria-pressed="activeFilter === filter.id"
        @click="activeFilter = filter.id"
      >
        {{ filter.label }}
        <span
          class="rounded-full px-1.5 py-0.5 text-xs"
          :class="activeFilter === filter.id ? 'bg-ink-950/15' : 'bg-ink-800 text-mist-400'"
        >
          {{ countFor(filter.id) }}
        </span>
      </button>
    </div>

    <div v-if="loading" class="animate-pulse space-y-3" role="status" aria-label="Loading orders">
      <div v-for="n in 4" :key="n" class="h-20 rounded-2xl bg-ink-800"></div>
      <span class="sr-only">Loading orders…</span>
    </div>

    <div v-else-if="error" class="rounded-2xl border border-ink-700 bg-ink-900/60 p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ error }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
        @click="load(activeFilter)"
      >
        Try again
      </button>
    </div>

    <div v-else-if="orders.length === 0" class="rounded-2xl border border-ink-700 bg-ink-900/60 p-8 text-center">
      <p class="text-sm text-mist-300">
        {{ activeFilter === 'all' ? 'You have no orders yet.' : `No ${activeFilter} orders.` }}
      </p>
      <RouterLink
        :to="{ name: 'dashboard-buy' }"
        class="mt-4 inline-flex rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300"
      >
        Buy data
      </RouterLink>
    </div>

    <ul v-else class="space-y-3">
      <li
        v-for="order in orders"
        :key="order.ref"
        class="rounded-2xl border border-ink-700 bg-ink-900/60 p-4 sm:p-5"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="font-display text-lg font-bold text-mist-50">
                {{ networkName(order.network) }} {{ order.bundleSize }}
              </p>
              <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="orderStatusInfo(order.status).pillClass">
                {{ orderStatusInfo(order.status).label }}
              </span>
            </div>
            <p class="num mt-1 text-sm font-semibold text-sun-400">{{ order.ref }}</p>
          </div>
          <p class="num font-display text-lg font-bold text-mist-50">{{ formatCedis(order.amount) }}</p>
        </div>

        <dl class="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs text-mist-500 uppercase">Recipient</dt>
            <dd class="num mt-0.5 text-mist-200">{{ formatPhone(order.phone) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Payment</dt>
            <dd class="mt-0.5 text-mist-200">{{ paymentLabel(order.paymentMethod) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Placed</dt>
            <dd class="mt-0.5 text-mist-200">{{ formatDateTime(order.createdAt) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Validity</dt>
            <dd class="mt-0.5 text-mist-200">{{ order.validity || '—' }}</dd>
          </div>
        </dl>

        <p v-if="order.refundState === 'refunded'" class="mt-3 text-xs text-mint-400">
          Refunded to your wallet.
        </p>
        <p v-else-if="order.refundState === 'pending'" class="mt-3 text-xs text-sun-300">
          Refund is being processed.
        </p>
        <p v-else-if="order.refundState === 'manual'" class="mt-3 text-xs text-red-300">
          Refund needs manual review. Please contact support with your order reference.
        </p>
      </li>
    </ul>

    <PaginationControls v-if="!loading && pagination" :meta="pagination" @change="goPage" />
  </div>
</template>
