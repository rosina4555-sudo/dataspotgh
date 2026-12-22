<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import {
  formatDateTime,
  networkName,
  orderStatusInfo,
  transactionStatusInfo,
} from '@/lib/account'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const overview = ref(null)

const firstName = computed(() => {
  const name = String(overview.value?.user?.name ?? '').trim()
  return name ? name.split(/\s+/)[0] : 'there'
})

async function load() {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    overview.value = await api.accountOverview(session.token)
  } catch (err) {
    if (err.status === 401) {
      clearSession()
      await router.replace('/login')
      return
    }
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div v-if="loading" class="animate-pulse space-y-6" role="status" aria-label="Loading account overview">
      <div class="h-32 rounded-2xl border border-ink-700 bg-ink-900/60"></div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="n in 4" :key="n" class="h-28 rounded-2xl border border-ink-700 bg-ink-900/60"></div>
      </div>
      <div class="h-56 rounded-2xl border border-ink-700 bg-ink-900/60"></div>
      <span class="sr-only">Loading account overview…</span>
    </div>

    <div v-else-if="error" class="rounded-2xl border border-ink-700 bg-ink-900/60 p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ error }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
        @click="load"
      >
        Try again
      </button>
    </div>

    <div v-else-if="overview" class="space-y-6">
      <section class="rounded-2xl border border-ink-700 bg-linear-to-br from-ink-900 to-ink-850 p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p class="text-sm text-mist-400">Welcome back</p>
            <h2 class="mt-1 font-display text-2xl font-bold text-mist-50">{{ firstName }}</h2>
            <p class="mt-1 text-sm text-mist-300">Top up your wallet or send a bundle to any number.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <RouterLink
              :to="{ name: 'dashboard-buy' }"
              class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            >
              Buy data
            </RouterLink>
            <RouterLink
              :to="{ name: 'dashboard-wallet' }"
              class="rounded-xl border border-ink-600 px-4 py-2.5 text-sm font-semibold text-mist-100 transition-colors duration-150 hover:bg-ink-800"
            >
              Top up wallet
            </RouterLink>
          </div>
        </div>
      </section>

      <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Account stats">
        <RouterLink
          :to="{ name: 'dashboard-wallet' }"
          class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5 transition-colors duration-150 hover:border-sun-400/60"
        >
          <p class="text-xs font-semibold tracking-wider text-mist-400 uppercase">Wallet balance</p>
          <p class="num mt-2 font-display text-2xl font-bold text-mist-50">
            {{ formatCedis(overview.wallet.balance_pesewas / 100) }}
          </p>
          <p class="mt-1 text-xs text-mist-400">Tap to top up</p>
        </RouterLink>
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold tracking-wider text-mist-400 uppercase">Orders</p>
          <p class="num mt-2 font-display text-2xl font-bold text-mist-50">{{ overview.stats.orders_total }}</p>
          <p class="mt-1 text-xs text-mist-400">
            {{ overview.stats.pending_orders }} awaiting payment · {{ overview.stats.failed_orders }} failed
          </p>
        </div>
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold tracking-wider text-mist-400 uppercase">In progress</p>
          <p class="num mt-2 font-display text-2xl font-bold text-sun-300">{{ overview.stats.processing_orders }}</p>
          <p class="mt-1 text-xs text-mist-400">Being delivered</p>
        </div>
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold tracking-wider text-mist-400 uppercase">Delivered</p>
          <p class="num mt-2 font-display text-2xl font-bold text-mint-400">{{ overview.stats.delivered_orders }}</p>
          <p class="mt-1 text-xs text-mist-400">
            Total spent: {{ formatCedis(overview.stats.total_spent_pesewas / 100) }}
          </p>
        </div>
      </section>

      <section class="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-display text-lg font-bold text-mist-50">Recent orders</h2>
            <RouterLink
              :to="{ name: 'dashboard-orders' }"
              class="text-sm font-semibold text-sun-400 hover:text-sun-300"
            >
              View all
            </RouterLink>
          </div>

          <div v-if="overview.recent_orders.length === 0" class="mt-5 rounded-xl border border-ink-700 bg-ink-950/40 px-4 py-6 text-center">
            <p class="text-sm text-mist-300">You have not bought a bundle yet.</p>
            <RouterLink
              :to="{ name: 'dashboard-buy' }"
              class="mt-3 inline-flex rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
            >
              Buy your first bundle
            </RouterLink>
          </div>

          <ul v-else class="mt-4 divide-y divide-ink-700/70">
            <li v-for="order in overview.recent_orders" :key="order.ref" class="flex flex-wrap items-center justify-between gap-3 py-3">
              <div class="min-w-0">
                <p class="text-sm font-semibold text-mist-50">
                  {{ networkName(order.network) }} {{ order.bundleSize }}
                </p>
                <p class="mt-0.5 text-xs text-mist-400">
                  <span class="num">{{ order.ref }}</span> · {{ order.phone }} · {{ formatDateTime(order.createdAt) }}
                </p>
              </div>
              <div class="flex items-center gap-3">
                <span class="num text-sm font-semibold text-mist-100">{{ formatCedis(order.amount) }}</span>
                <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="orderStatusInfo(order.status).pillClass">
                  {{ orderStatusInfo(order.status).label }}
                </span>
              </div>
            </li>
          </ul>
        </div>

        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-display text-lg font-bold text-mist-50">Recent activity</h2>
            <RouterLink
              :to="{ name: 'dashboard-transactions' }"
              class="text-sm font-semibold text-sun-400 hover:text-sun-300"
            >
              View all
            </RouterLink>
          </div>

          <p v-if="overview.recent_transactions.length === 0" class="mt-5 text-sm text-mist-400">
            No wallet or payment activity yet.
          </p>

          <ul v-else class="mt-4 divide-y divide-ink-700/70">
            <li v-for="tx in overview.recent_transactions" :key="tx.id" class="flex items-center justify-between gap-3 py-3">
              <div class="min-w-0">
                <p class="truncate text-sm font-medium text-mist-100">{{ tx.title }}</p>
                <p class="mt-0.5 truncate text-xs text-mist-400">
                  {{ tx.description }} · {{ formatDateTime(tx.created_at) }}
                </p>
              </div>
              <div class="text-right">
                <p
                  class="num text-sm font-semibold"
                  :class="tx.direction === 'credit' ? 'text-mint-400' : 'text-mist-100'"
                >
                  {{ tx.direction === 'credit' ? '+' : '-' }}{{ formatCedis(tx.amount) }}
                </p>
                <p class="mt-0.5 text-xs text-mist-400">{{ transactionStatusInfo(tx.status).label }}</p>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
