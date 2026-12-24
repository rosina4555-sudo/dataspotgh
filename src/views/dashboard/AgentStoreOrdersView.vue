<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import PaginationControls from '@/components/PaginationControls.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { formatDateTime, networkName, orderDisplayInfo } from '@/lib/account'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const orders = ref([])
const pagination = ref(null)
const page = ref(1)

const FULFILMENT_LABELS = {
  idle: 'Pending',
  pending: 'Queued',
  submitting: 'Submitting',
  submitted: 'Sent to provider',
  delivered: 'Delivered',
  failed: 'Failed',
  not_applicable: 'Not applicable',
}

function statusLabel(order) {
  if (order.status === 'delivered' || order.fulfilment_status === 'delivered') return 'Delivered'
  if (order.status === 'failed' || order.fulfilment_status === 'failed') {
    return orderDisplayInfo({
      status: 'failed',
      failureStage: order.failure_stage,
      fulfilmentStatus: order.fulfilment_status,
    }).label
  }
  return FULFILMENT_LABELS[order.fulfilment_status] ?? order.status
}

async function load(pageNumber = page.value) {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await api.agentStoreOrders(session.token, pageNumber, 10)
    orders.value = result.orders ?? []
    pagination.value = result.pagination ?? null
    page.value = result.pagination?.page ?? pageNumber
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

onMounted(() => load(1))
</script>

<template>
  <div class="space-y-5">
    <div class="dash-card p-5">
      <h2 class="font-display text-lg font-bold text-white">Orders from your store</h2>
      <p class="mt-1 text-sm text-mist-400">
        These are only orders placed on your own storefront. Profit shown is your price minus the agent base price.
      </p>
    </div>

    <div v-if="loading" class="animate-pulse space-y-3" role="status" aria-label="Loading store orders">
      <div v-for="n in 4" :key="n" class="h-20 rounded-3xl bg-dash-900"></div>
      <span class="sr-only">Loading store orders…</span>
    </div>

    <div v-else-if="error" class="dash-card p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ error }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
        @click="load(page)"
      >
        Try again
      </button>
    </div>

    <div v-else-if="orders.length === 0" class="dash-card p-8 text-center">
      <p class="text-sm text-mist-300">No orders on your store yet.</p>
      <p class="mt-1 text-xs text-mist-500">Share your store link so customers can buy from you.</p>
      <RouterLink
        :to="{ name: 'dashboard-agent-store' }"
        class="mt-4 inline-flex rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300"
      >
        Go to my store
      </RouterLink>
    </div>

    <template v-else>
      <div class="dash-card overflow-x-auto">
        <table class="w-full min-w-[880px] text-left text-sm">
          <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
            <tr>
              <th class="px-4 py-3 font-semibold">Order</th>
              <th class="px-4 py-3 font-semibold">Customer</th>
              <th class="px-4 py-3 font-semibold">Bundle</th>
              <th class="px-4 py-3 font-semibold">Amount</th>
              <th class="px-4 py-3 font-semibold">Your profit</th>
              <th class="px-4 py-3 font-semibold">Status</th>
              <th class="px-4 py-3 font-semibold">Date</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-dash-700/50">
            <tr v-for="order in orders" :key="order.ref" class="transition-colors hover:bg-dash-850/40">
              <td class="px-4 py-3">
                <p class="num font-semibold text-sun-400">{{ order.ref }}</p>
              </td>
              <td class="px-4 py-3">
                <p class="font-semibold text-white">{{ order.customer_name }}</p>
                <p class="num text-xs text-mist-400">{{ order.phone }}</p>
              </td>
              <td class="px-4 py-3 text-mist-200">
                {{ networkName(order.network) }} {{ order.bundle_size }}
                <p class="text-xs text-mist-400">{{ order.validity || '—' }}</p>
              </td>
              <td class="num px-4 py-3 font-semibold text-white">{{ formatCedis(order.amount) }}</td>
              <td class="num px-4 py-3 font-semibold text-mint-400">
                {{ order.agent_profit !== null ? formatCedis(order.agent_profit) : '—' }}
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="order.status === 'failed' || order.fulfilment_status === 'failed' ? orderDisplayInfo({ status: 'failed', failureStage: order.failure_stage, fulfilmentStatus: order.fulfilment_status }).pillClass : orderDisplayInfo(order.status).pillClass"
                >
                  {{ statusLabel(order) }}
                </span>
                <p v-if="order.failure_reason" class="mt-1 max-w-[220px] text-xs text-red-300">{{ order.failure_reason }}</p>
                <p v-if="order.customer_refund_state === 'refunded'" class="mt-1 text-xs text-mist-400">Refunded</p>
              </td>
              <td class="px-4 py-3 text-xs text-mist-400">{{ formatDateTime(order.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-xs text-mist-400">
          Showing {{ orders.length }} of {{ pagination ? pagination.total : orders.length }} store orders
        </p>
      </div>
      <PaginationControls v-if="pagination" :meta="pagination" @change="load" />
    </template>
  </div>
</template>
