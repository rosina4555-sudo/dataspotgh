<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PaginationControls from '@/components/PaginationControls.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { formatDateTime, transactionStatusInfo } from '@/lib/account'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const transactions = ref([])
const filter = ref('all')
const page = ref(1)
const pagination = ref(null)

const filters = [
  { id: 'all', label: 'All' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'payment', label: 'Payments' },
]

async function load(pageNumber = page.value) {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await api.accountTransactions(session.token, pageNumber, 10, filter.value)
    transactions.value = result.transactions ?? []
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

function goPage(nextPage) {
  load(nextPage)
}

watch(filter, () => {
  page.value = 1
  load(1)
})

onMounted(() => load(1))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex gap-2" role="group" aria-label="Filter transactions">
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150"
          :class="filter === item.id ? 'bg-sun-400 text-ink-950' : 'border border-ink-700 bg-ink-900/60 text-mist-300 hover:bg-ink-800 hover:text-mist-50'"
          :aria-pressed="filter === item.id"
          @click="filter = item.id"
        >
          {{ item.label }}
        </button>
      </div>
      <p class="text-xs text-mist-400">Wallet top-ups, purchases, refunds and MoMo payments.</p>
    </div>

    <div v-if="loading" class="animate-pulse space-y-3" role="status" aria-label="Loading transactions">
      <div v-for="n in 5" :key="n" class="h-16 rounded-2xl bg-ink-800"></div>
      <span class="sr-only">Loading transactions…</span>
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

    <div v-else-if="transactions.length === 0" class="rounded-2xl border border-ink-700 bg-ink-900/60 p-8 text-center text-sm text-mist-300">
      No transactions to show yet.
    </div>

    <ul v-else class="divide-y divide-ink-700/70 overflow-hidden rounded-2xl border border-ink-700 bg-ink-900/60">
      <li v-for="tx in transactions" :key="tx.id" class="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-mist-50">{{ tx.title }}</p>
          <p class="mt-0.5 truncate text-xs text-mist-400">{{ tx.description }}</p>
          <p class="num mt-1 text-xs text-mist-500">{{ tx.reference }} · {{ formatDateTime(tx.created_at) }}</p>
        </div>
        <div class="text-right">
          <p
            class="num text-base font-bold"
            :class="tx.direction === 'credit' ? 'text-mint-400' : 'text-mist-100'"
          >
            {{ tx.direction === 'credit' ? '+' : '-' }}{{ formatCedis(tx.amount) }}
          </p>
          <span
            class="mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
            :class="transactionStatusInfo(tx.status).pillClass"
          >
            {{ transactionStatusInfo(tx.status).label }}
          </span>
        </div>
      </li>
    </ul>

    <PaginationControls v-if="!loading && pagination" :meta="pagination" @change="goPage" />
  </div>
</template>
