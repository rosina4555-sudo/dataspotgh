<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { ui } from '@/lib/ui'
import { useAgentUpgrade } from '@/lib/useAgentUpgrade'
import {
  formatDateTime,
  networkName,
  orderDisplayInfo,
  transactionStatusInfo,
} from '@/lib/account'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const overview = ref(null)
const availableNetworkIds = ref([])
const agentStore = ref(null)
const agentStoreChecked = ref(false)

const userRole = computed(() => overview.value?.user?.role ?? getSession()?.user?.role ?? 'user')

const {
  agentUpgrading,
  agentError,
  agentPayment,
  agentIsPaid,
  agentPriceLabel,
  becomeAgent,
  verifyAgentPayment,
  retryAgentPayment,
  cancelAgentPayment,
  reopenAgentPayment,
} = useAgentUpgrade(async () => {
  await router.push({ name: 'dashboard-agent-store' })
})

const firstName = computed(() => {
  const name = String(overview.value?.user?.name ?? '').trim()
  return name ? name.split(/\s+/)[0] : 'there'
})

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
})

const afaOrdersRoute = computed(() =>
  userRole.value === 'agent' ? 'dashboard-agent-afa-orders' : 'dashboard-afa-orders',
)

const networkTiles = [
  { id: 'mtn', label: 'MTN', logo: 'mtn', tile: 'net-tile-mtn hover:border-sun-400/70' },
  { id: 'airtel', label: 'AirtelTigo', logo: 'airtel', tile: 'net-tile-airtel hover:border-aqua-400/70' },
  { id: 'telecel', label: 'Telecel', logo: 'telecel', tile: 'net-tile-telecel hover:border-red-400/70' },
  { id: 'mashup', label: 'MashUp', logo: 'mashup', tile: 'net-tile-mashup hover:border-sun-400/70' },
  { id: 'afa', label: 'AFA', logo: 'afa', tile: 'net-tile-afa hover:border-sun-400/70' },
]

const visibleNetworkTiles = computed(() =>
  networkTiles.filter((network) => availableNetworkIds.value.includes(network.id)),
)

const networkGridClass = computed(() => {
  const count = visibleNetworkTiles.value.length
  if (count <= 2) return 'grid-cols-2'
  if (count === 3) return 'grid-cols-3'
  if (count === 5) return 'grid-cols-3 sm:grid-cols-5'
  return 'grid-cols-4'
})

const quickActions = [
  {
    label: 'Buy data',
    name: 'dashboard-buy',
    tile: 'bg-dash-800 text-aqua-300',
    paths: ['M12 3 4 7.5v9L12 21l8-4.5v-9z', 'M4 7.5 12 12l8-4.5', 'M12 12v9'],
  },
  {
    label: 'Orders',
    name: 'dashboard-orders',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6', 'M9 12h6'],
  },
  {
    label: 'Transactions',
    name: 'dashboard-transactions',
    tile: 'bg-[#2c1f5c] text-[#a78bfa]',
    paths: ['M4 8h14l-3-3', 'M20 16H6l3 3'],
  },
  {
    label: 'Top up',
    name: 'dashboard-wallet',
    tile: 'bg-aqua-500 text-[#fff]',
    paths: ['M3 7h18v12H3z', 'M3 10.5h18', 'M16 14.5h2.5'],
  },
  {
    label: 'Profile',
    name: 'dashboard-profile',
    tile: 'bg-[#17345c] text-[#60a5fa]',
    paths: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  },
  {
    label: 'Track order',
    action: 'track',
    tile: 'bg-[#103a2c] text-[#34d399]',
    paths: ['M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', 'M9 12l2 2 4-4'],
  },
  {
    label: 'Store',
    href: '/',
    tile: 'bg-[#33233f] text-[#d8b4fe]',
    paths: ['M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z'],
  },
]

async function load() {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    const [overviewResult, bundlesResult] = await Promise.all([
      api.accountOverview(session.token),
      api.bundles(),
    ])
    overview.value = overviewResult
    const ids = new Set((bundlesResult.bundles ?? []).map((bundle) => bundle.network))
    if (bundlesResult.afa?.available) ids.add('afa')
    availableNetworkIds.value = networkTiles.map((network) => network.id).filter((id) => ids.has(id))
    if (overviewResult.user?.role === 'agent') {
      try {
        const storeResult = await api.agentStore(session.token)
        agentStore.value = storeResult.store ?? null
      } catch {
        agentStore.value = null
      } finally {
        agentStoreChecked.value = true
      }
    } else {
      agentStoreChecked.value = true
    }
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
    <div v-if="loading" class="animate-pulse space-y-5" role="status" aria-label="Loading account overview">
      <div class="h-60 rounded-3xl border border-dash-700/60 bg-dash-900"></div>
      <div class="h-44 rounded-3xl border border-dash-700/60 bg-dash-900"></div>
      <div class="h-44 rounded-3xl border border-dash-700/60 bg-dash-900"></div>
      <span class="sr-only">Loading account overview…</span>
    </div>

    <div v-else-if="error" class="dash-card p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ error }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
        @click="load"
      >
        Try again
      </button>
    </div>

    <div v-else-if="overview" class="space-y-5">
      <section class="hero-panel dash-card border-aqua-500/30 bg-linear-to-br from-[#17375f] via-[#12294a] to-[#0e2038] p-5 sm:p-6">
        <div class="pointer-events-none absolute -top-20 -right-12 size-56 rounded-full bg-aqua-500/20 blur-3xl" aria-hidden="true"></div>
        <div class="relative">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-display text-2xl leading-tight font-bold text-white sm:text-3xl">
                {{ greeting }}, {{ firstName }}!
              </h2>
              <p class="mt-1.5 text-sm text-mist-300">Welcome back to DataSpot GH. Buy data in minutes.</p>
              <span class="mt-3 inline-flex items-center rounded-full border border-aqua-400/40 bg-aqua-500/15 px-3 py-1 text-xs font-semibold text-aqua-200">
                Data bundles for every network
              </span>
            </div>
            <RouterLink
              :to="{ name: 'dashboard-profile' }"
              class="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-aqua-200 ring-1 ring-white/15 transition-colors duration-150 hover:bg-white/15 hover:text-white"
              aria-label="Open profile"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
                <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
              </svg>
            </RouterLink>
          </div>

          <div class="mt-4 flex flex-wrap gap-2.5">
            <RouterLink
              :to="{ name: 'dashboard-wallet' }"
              class="inline-flex items-center gap-2 rounded-xl bg-grass-500 px-4 py-2.5 text-sm font-bold text-[#fff] transition-colors duration-150 hover:bg-grass-400"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 7h18v12H3z" />
                <path d="M3 10.5h18" />
              </svg>
              Top up wallet
            </RouterLink>
            <RouterLink
              :to="{ name: 'dashboard-orders' }"
              class="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/15"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
                <path d="M4 7.5 12 12l8-4.5" />
              </svg>
              Orders
            </RouterLink>
            <RouterLink
              :to="{ name: afaOrdersRoute }"
              class="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/15"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              AFA orders
            </RouterLink>
            <RouterLink
              :to="{ name: 'dashboard-transactions' }"
              class="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/15"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 8h14l-3-3" />
                <path d="M20 16H6l3 3" />
              </svg>
              Transactions
            </RouterLink>
            <RouterLink
              :to="{ name: 'dashboard-buy' }"
              class="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/15"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
              </svg>
              Buy data
            </RouterLink>
            <RouterLink
              v-if="userRole === 'agent'"
              :to="{ name: 'dashboard-agent-store' }"
              class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 9.5 5.5 5h13L20 9.5" />
                <path d="M4 9.5h16V20H4z" />
                <path d="M9 20v-5h6v5" />
              </svg>
              My store
            </RouterLink>
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <ul class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-mist-300">
              <li class="flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" class="size-3.5 text-aqua-300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
                </svg>
                Instant
              </li>
              <li class="flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" class="size-3.5 text-aqua-300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />
                </svg>
                Secure
              </li>
              <li class="flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" class="size-3.5 text-aqua-300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                24/7
              </li>
            </ul>
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/15"
              @click="ui.trackOpen = true"
            >
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              Track order
            </button>
          </div>
        </div>
      </section>

      <section
        v-if="userRole === 'user'"
        class="hero-panel hero-panel-gold dash-card dash-card-bar border-sun-400/30 bg-linear-to-br from-[#2a230f] via-dash-900 to-dash-900 p-5 sm:p-6"
      >
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="min-w-0">
            <p class="text-[11px] font-semibold tracking-[0.16em] text-sun-400 uppercase">Become an agent</p>
            <h2 class="mt-1 font-display text-lg font-bold text-white">Open your own data shop</h2>
            <p class="mt-1 max-w-xl text-sm text-mist-300">
              Create a storefront, set your prices and earn the profit on every sale. No approval needed.
            </p>
            <p v-if="agentError" class="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
              {{ agentError }}
            </p>
          </div>
          <button
            v-if="!agentPayment"
            type="button"
            class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
            :disabled="agentUpgrading"
            @click="becomeAgent"
          >
            {{ agentUpgrading ? (agentIsPaid ? 'Starting payment…' : 'Activating…') : agentIsPaid ? `Pay ${agentPriceLabel} and open your shop` : 'Open your shop' }}
          </button>
        </div>

        <div v-if="agentPayment" class="mt-4 rounded-2xl border border-sun-400/40 bg-sun-400/10 p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p class="text-sm font-bold text-white">Agent registration payment</p>
              <p class="mt-1 text-sm text-mist-300">
                Pay {{ formatCedis(agentPayment.data.amount) }} once to activate your agent account.
              </p>
            </div>
            <span class="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold tracking-wider text-mist-200 uppercase">
              Mobile Money
            </span>
          </div>
          <p v-if="agentPayment.notice" class="mt-3 text-sm text-mist-200" role="status">{{ agentPayment.notice }}</p>
          <p v-if="agentPayment.error" class="mt-3 text-sm text-red-300" role="alert">{{ agentPayment.error }}</p>
          <p v-if="agentPayment.phase === 'prompt'" class="mt-3 text-xs text-mist-400">
            Approve the prompt in the Paystack window. If it closed, reopen it below.
          </p>
          <div class="mt-4 flex flex-col gap-2 sm:flex-row">
            <template v-if="agentPayment.phase === 'prompt'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300"
                @click="reopenAgentPayment"
              >
                Reopen payment window
              </button>
              <button
                type="button"
                class="rounded-xl border border-dash-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-dash-800"
                @click="cancelAgentPayment"
              >
                Cancel
              </button>
            </template>
            <template v-else-if="agentPayment.phase === 'delayed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60"
                :disabled="Boolean(agentPayment.busy)"
                @click="verifyAgentPayment"
              >
                {{ agentPayment.busy === 'verify' ? 'Verifying…' : 'Verify payment' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-dash-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-dash-800"
                @click="cancelAgentPayment"
              >
                Cancel
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300"
                @click="retryAgentPayment"
              >
                Try payment again
              </button>
              <button
                type="button"
                class="rounded-xl border border-dash-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-dash-800"
                @click="cancelAgentPayment"
              >
                Cancel
              </button>
            </template>
          </div>
        </div>
      </section>

      <section
        v-if="userRole === 'agent' && agentStoreChecked && !agentStore"
        class="hero-panel dash-card dash-card-bar border-aqua-500/30 bg-linear-to-br from-[#17375f] via-[#12294a] to-[#0e2038] p-5 sm:p-6"
      >
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="min-w-0">
            <p class="text-[11px] font-semibold tracking-[0.16em] text-aqua-300 uppercase">Agent account</p>
            <h2 class="mt-1 font-display text-lg font-bold text-white">Your shop is not open yet</h2>
            <p class="mt-1 max-w-xl text-sm text-mist-300">
              Create your store name, set bundle prices and share your store link to start selling.
            </p>
          </div>
          <RouterLink
            :to="{ name: 'dashboard-agent-store' }"
            class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300"
          >
            Set up my shop
          </RouterLink>
        </div>
      </section>

      <section v-if="visibleNetworkTiles.length > 0" class="dash-card dash-card-bar p-5">
        <h2 class="font-display text-lg font-bold text-white">Place New Order</h2>
        <div
          class="mt-4 grid gap-2.5 sm:gap-3"
          :class="networkGridClass"
          role="group"
          aria-label="Choose a network to buy data"
        >
          <RouterLink
            v-for="network in visibleNetworkTiles"
            :key="network.id"
            :to="{ name: 'dashboard-buy', query: { network: network.id } }"
            class="dash-tile"
            :class="network.tile"
          >
            <span v-if="network.logo === 'mtn'" class="grid size-11 place-items-center rounded-xl bg-[#ffcb05] text-ink-950 sm:size-12">
              <span class="rounded-full border-2 border-ink-950 px-1.5 py-0.5 text-[8px] leading-none font-black tracking-tight">MTN</span>
            </span>
            <span v-else-if="network.logo === 'airtel'" class="grid size-11 place-items-center rounded-full bg-[#1e88e5] text-[#fff] sm:size-12" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="size-8" fill="none">
                <circle cx="8.5" cy="10" r="1.6" fill="currentColor" />
                <circle cx="15.5" cy="10" r="1.6" fill="currentColor" />
                <path d="M7.5 14.5c1.3 1.6 3 2.4 4.5 2.4s3.2-.8 4.5-2.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
            </span>
            <span v-else-if="network.logo === 'telecel'" class="grid size-11 place-items-center rounded-xl bg-white sm:size-12" aria-hidden="true">
              <span class="grid size-8 place-items-center rounded-full bg-[#e11d2e] pb-0.5 font-display text-xl leading-none font-black text-[#fff]">t</span>
            </span>
            <span v-else-if="network.logo === 'afa'" class="grid size-11 place-items-center rounded-xl bg-sun-400 text-ink-950 sm:size-12" aria-hidden="true">
              <span class="rounded-full border-2 border-ink-950 px-1.5 py-0.5 text-[8px] leading-none font-black tracking-tight">AFA</span>
            </span>
            <span v-else class="grid size-11 place-items-center rounded-xl bg-black text-[#ffd12e] ring-1 ring-white/10 sm:size-12" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
              </svg>
            </span>
            <span class="truncate text-[11px] font-semibold text-white sm:text-xs">{{ network.label }}</span>
          </RouterLink>
        </div>
      </section>

      <section class="dash-card p-5 sm:p-6" aria-label="Account stats">
        <div class="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4">
          <RouterLink :to="{ name: 'dashboard-wallet' }" class="group flex flex-col items-center text-center">
            <span class="grid size-12 place-items-center rounded-full bg-dash-800 text-aqua-300 transition-colors duration-150 group-hover:bg-dash-700">
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 7h18v12H3z" />
                <path d="M3 10.5h18" />
                <path d="M16 14.5h2.5" />
              </svg>
            </span>
            <p class="mt-2.5 text-xs font-medium text-mist-300">Balance</p>
            <p class="num mt-1 font-display text-lg font-bold text-white">{{ formatCedis(overview.wallet.balance_pesewas / 100) }}</p>
            <span class="mt-2 inline-flex items-center rounded-full bg-aqua-500 px-3 py-1 text-[11px] font-semibold text-[#fff] transition-colors duration-150 group-hover:bg-aqua-600">
              + Top up
            </span>
          </RouterLink>

          <RouterLink :to="{ name: 'dashboard-orders' }" class="group flex flex-col items-center text-center">
            <span class="grid size-12 place-items-center rounded-full bg-dash-800 text-aqua-300 transition-colors duration-150 group-hover:bg-dash-700">
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
                <path d="M4 7.5 12 12l8-4.5" />
                <path d="M12 12v9" />
              </svg>
            </span>
            <p class="mt-2.5 text-xs font-medium text-mist-300">Orders</p>
            <p class="num mt-1 font-display text-lg font-bold text-white">{{ overview.stats.orders_total }}</p>
            <p class="mt-1 text-[11px] text-mist-500">{{ overview.stats.pending_orders }} awaiting payment</p>
          </RouterLink>

          <div class="flex flex-col items-center text-center">
            <span class="grid size-12 place-items-center rounded-full bg-dash-800 text-sun-300">
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <p class="mt-2.5 text-xs font-medium text-mist-300">In progress</p>
            <p class="num mt-1 font-display text-lg font-bold text-sun-300">{{ overview.stats.processing_orders }}</p>
            <p class="mt-1 text-[11px] text-mist-500">Being delivered</p>
          </div>

          <div class="flex flex-col items-center text-center">
            <span class="grid size-12 place-items-center rounded-full bg-dash-800 text-grass-400">
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m8.5 12.5 2.5 2.5 4.5-5" />
              </svg>
            </span>
            <p class="mt-2.5 text-xs font-medium text-mist-300">Delivered</p>
            <p class="num mt-1 font-display text-lg font-bold text-grass-400">{{ overview.stats.delivered_orders }}</p>
            <p class="num mt-1 text-[11px] text-mist-500">Spent {{ formatCedis(overview.stats.total_spent_pesewas / 100) }}</p>
          </div>
        </div>
      </section>

      <div class="grid gap-5 xl:grid-cols-2">
        <section class="dash-card dash-card-bar p-5">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-display text-lg font-bold text-white">Recent Orders</h2>
            <RouterLink
              :to="{ name: 'dashboard-orders' }"
              class="inline-flex items-center gap-1 rounded-full bg-aqua-500/15 px-3 py-1.5 text-xs font-semibold text-aqua-300 transition-colors duration-150 hover:bg-aqua-500/25"
            >
              View All
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </RouterLink>
          </div>

          <div v-if="overview.recent_orders.length === 0" class="py-5 text-center">
            <div class="relative mx-auto grid size-40 place-items-center" aria-hidden="true">
              <span class="absolute inset-0 rounded-full border border-dash-700/70"></span>
              <span class="absolute inset-5 rounded-full border border-dash-700/50"></span>
              <span class="absolute top-7 left-6 size-2 rounded-full bg-[#b5813a]/70"></span>
              <span class="absolute top-10 right-8 size-1.5 rounded-full bg-[#4b6a8f]"></span>
              <span class="absolute bottom-8 left-12 size-1 rounded-full bg-[#b5813a]/50"></span>
              <span class="grid size-20 place-items-center rounded-full empty-orbit-icon text-sun-400 ring-1 ring-sun-400/20">
                <svg viewBox="0 0 24 24" class="size-9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
                  <path d="M4 7.5 12 12l8-4.5" />
                  <path d="M12 12v9" />
                </svg>
              </span>
            </div>
            <p class="mt-4 font-display text-lg font-bold text-white">No orders yet</p>
            <p class="mx-auto mt-1 max-w-[17rem] text-sm text-mist-400">
              Your recent orders will appear here once you start buying.
            </p>
            <RouterLink
              :to="{ name: 'dashboard-buy' }"
              class="mt-5 inline-flex rounded-xl bg-sun-400 px-6 py-2.5 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            >
              Buy Data
            </RouterLink>
          </div>

          <ul v-else class="mt-3 divide-y divide-dash-700/50">
            <li v-for="order in overview.recent_orders" :key="order.ref" class="flex flex-wrap items-center justify-between gap-3 py-3">
              <div class="min-w-0">
                <p class="text-sm font-semibold text-white">
                  {{ networkName(order.network) }} {{ order.bundleSize }}
                </p>
                <p class="mt-0.5 text-xs text-mist-400">
                  <span class="num">{{ order.ref }}</span> · {{ order.phone }} · {{ formatDateTime(order.createdAt) }}
                </p>
              </div>
              <div class="flex items-center gap-3">
                <span class="num text-sm font-semibold text-mist-100">{{ formatCedis(order.amount) }}</span>
                <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="orderDisplayInfo(order).pillClass">
                  {{ orderDisplayInfo(order).label }}
                </span>
              </div>
            </li>
          </ul>
        </section>

        <section class="dash-card dash-card-bar p-5">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-display text-lg font-bold text-white">Quick Actions</h2>
          </div>

          <div class="mt-4 grid grid-cols-4 gap-2.5">
            <template v-for="action in quickActions" :key="action.label">
              <component
                :is="action.href ? 'a' : action.name ? RouterLink : 'button'"
                :href="action.href"
                :to="action.name ? { name: action.name } : undefined"
                :type="action.action ? 'button' : undefined"
                class="flex flex-col items-center gap-2 rounded-2xl border border-dash-700/40 bg-dash-850/60 px-1.5 py-3 text-center transition-colors duration-150 hover:border-aqua-500/50 hover:bg-dash-850"
                @click="action.action === 'track' ? (ui.trackOpen = true) : undefined"
              >
                <span class="grid size-11 place-items-center rounded-xl" :class="action.tile">
                  <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path v-for="(d, index) in action.paths" :key="index" :d="d" />
                  </svg>
                </span>
                <span class="text-[11px] leading-tight font-medium text-mist-200">{{ action.label }}</span>
              </component>
            </template>
          </div>

          <div class="mt-5 border-t border-dash-700/50 pt-4">
            <div class="flex items-center justify-between gap-3">
              <h3 class="font-display text-base font-bold text-white">Recent activity</h3>
              <RouterLink
                :to="{ name: 'dashboard-transactions' }"
                class="inline-flex items-center gap-1 rounded-full bg-aqua-500/15 px-3 py-1 text-xs font-semibold text-aqua-300 transition-colors duration-150 hover:bg-aqua-500/25"
              >
                View All
                <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </RouterLink>
            </div>

            <p v-if="overview.recent_transactions.length === 0" class="mt-3 text-sm text-mist-400">
              No wallet or payment activity yet.
            </p>

            <ul v-else class="mt-2 divide-y divide-dash-700/50">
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
                    :class="tx.direction === 'credit' ? 'text-grass-400' : 'text-mist-100'"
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
  </div>
</template>
