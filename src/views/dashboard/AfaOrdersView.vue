<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import PaginationControls from '@/components/PaginationControls.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { formatDateTime, orderDisplayInfo } from '@/lib/account'
import { formatPhone } from '@/lib/orders'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const orders = ref([])
const pagination = ref(null)
const page = ref(1)

async function load(pageNumber = 1) {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await api.accountAfaOrders(session.token, pageNumber, 10)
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
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-mist-400">Your MTN AFA registrations and their current status.</p>
      <RouterLink
        :to="{ name: 'dashboard-buy', query: { network: 'afa' } }"
        class="rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
      >
        Buy AFA
      </RouterLink>
    </div>

    <div v-if="loading" class="animate-pulse space-y-3" role="status" aria-label="Loading AFA orders">
      <div v-for="n in 3" :key="n" class="h-28 rounded-3xl bg-dash-900"></div>
      <span class="sr-only">Loading AFA orders…</span>
    </div>

    <div v-else-if="error" class="dash-card p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ error }}</p>
      <button type="button" class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300" @click="load(page)">
        Try again
      </button>
    </div>

    <div v-else-if="orders.length === 0" class="dash-card p-8 text-center">
      <p class="text-sm text-mist-300">You have no AFA registrations yet.</p>
    </div>

    <ul v-else class="space-y-3">
      <li v-for="order in orders" :key="order.ref" class="dash-card p-4 sm:p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="font-display text-lg font-bold text-mist-50">MTN AFA Registration</p>
              <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="orderDisplayInfo(order).pillClass">
                {{ orderDisplayInfo(order).label }}
              </span>
            </div>
            <p class="num mt-1 text-sm font-semibold text-sun-400">{{ order.ref }}</p>
          </div>
          <p class="num font-display text-lg font-bold text-mist-50">{{ formatCedis(order.amount) }}</p>
        </div>

        <dl class="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs text-mist-500 uppercase">Full name</dt>
            <dd class="mt-0.5 text-mist-200">{{ order.fullName }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Phone</dt>
            <dd class="num mt-0.5 text-mist-200">{{ formatPhone(order.phoneNumber) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Ghana Card</dt>
            <dd class="num mt-0.5 text-mist-200">{{ order.ghanaCardNumber || '—' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Region</dt>
            <dd class="mt-0.5 text-mist-200">{{ order.region || '—' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Date of birth</dt>
            <dd class="mt-0.5 text-mist-200">{{ order.dateOfBirth || '—' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Location</dt>
            <dd class="mt-0.5 text-mist-200">{{ order.location || '—' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Provider reference</dt>
            <dd class="num mt-0.5 text-mist-200">{{ order.providerReference || '—' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-mist-500 uppercase">Placed</dt>
            <dd class="mt-0.5 text-mist-200">{{ formatDateTime(order.createdAt) }}</dd>
          </div>
        </dl>

        <p v-if="order.status === 'delivered'" class="mt-3 text-xs text-mint-400">
          Your AFA registration is completed.
        </p>
        <p v-else-if="order.status === 'processing'" class="mt-3 text-xs text-sky-300">
          Your registration is being processed. This takes up to 3 working days.
        </p>
        <p v-if="order.status === 'failed'" class="mt-3 text-xs text-red-300">
          {{ order.failureReason || order.providerError || 'The registration could not be completed. Please contact support with your reference.' }}
        </p>
        <p v-if="order.refundState === 'manual'" class="mt-3 text-xs text-red-300">
          Refund needs manual review. Please contact support with your reference.
        </p>
        <p v-else-if="order.refundState === 'pending'" class="mt-3 text-xs text-sun-300">
          Refund is being processed.
        </p>
        <p v-else-if="order.refundState === 'refunded'" class="mt-3 text-xs text-mint-400">
          Refunded to your wallet.
        </p>
      </li>
    </ul>

    <PaginationControls v-if="!loading && pagination" :meta="pagination" @change="load" />
  </div>
</template>
