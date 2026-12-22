<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'

const router = useRouter()
const loading = ref(true)
const bulkLoading = ref('')
const mobileMenuOpen = ref(false)
const actionError = ref('')
const actionSuccess = ref('')
const activeTab = ref('bundles')
const data = ref(null)

const adminTabs = [
  { id: 'bundles', label: 'Bundles & pricing' },
  { id: 'orders', label: 'Orders' },
  { id: 'packages', label: 'Provider packages' },
]

const adminUser = computed(() => getSession()?.user ?? {})
const adminInitials = computed(() => {
  const name = String(adminUser.value.name ?? '').trim()
  if (!name) return 'A'
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
})

function selectAdminTab(id) {
  activeTab.value = id
  mobileMenuOpen.value = false
}

const NETWORK_LABELS = {
  mtn: 'MTN',
  telecel: 'Telecel',
  airtel: 'AirtelTigo',
  mashup: 'Mashup',
}

const networks = computed(() => {
  const grouped = new Map()
  for (const bundle of data.value?.bundles ?? []) {
    const entry = grouped.get(bundle.network) ?? {
      code: bundle.network,
      label: NETWORK_LABELS[bundle.network] ?? bundle.network.toUpperCase(),
      total: 0,
      visible: 0,
    }
    entry.total++
    if (bundle.active) entry.visible++
    grouped.set(bundle.network, entry)
  }
  return [...grouped.values()]
})

const edits = reactive({})
const mapEdits = reactive({})

const networkCodes = {
  mtn: ['MTN'],
  telecel: ['TELECEL', 'VODAFONE', 'VOD'],
  airtel: ['AT', 'AIRTELTIGO', 'AIRTEL-TIGO', 'AIRTEL TIGO', 'TIGO'],
  mashup: ['MASHUP'],
}

const sellableBundles = computed(() => (data.value?.bundles ?? []).filter((b) => b.provider_sellable))

function ghs(minor) {
  return minor === null || minor === undefined ? '—' : (Number(minor) / 100).toFixed(2)
}

function packagesFor(bundle) {
  const codes = networkCodes[bundle.network] ?? []
  return (data.value?.packages ?? []).filter((p) => codes.includes(p.network_code))
}

function signOut() {
  clearSession()
  data.value = null
  mobileMenuOpen.value = false
  router.push('/login')
}

async function load() {
  const session = getSession()
  if (!session || session.user?.role !== 'admin') {
    loading.value = false
    await router.replace('/login')
    return
  }
  loading.value = true
  actionError.value = ''
  try {
    data.value = await api.adminOverview(session.token)
    for (const bundle of data.value.bundles) {
      edits[bundle.id] = {
        price: (bundle.price_pesewas / 100).toFixed(2),
        active: bundle.active,
      }
      mapEdits[bundle.id] = bundle.provider_package_id ?? ''
    }
  } catch (error) {
    if (error.status === 401) {
      clearSession()
      await router.replace('/login')
    } else {
      actionError.value = error.message
    }
  } finally {
    loading.value = false
  }
}

async function setVisibility(active, network = '') {
  const key = `${network || 'all'}-${active}`
  bulkLoading.value = key
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminBulkVisibility(getSession().token, {
      active,
      ...(network ? { network } : {}),
    })
    const scope = network ? (NETWORK_LABELS[network] ?? network.toUpperCase()) : 'All networks'
    actionSuccess.value = `${scope}: ${result.updated} bundle${result.updated === 1 ? '' : 's'} now ${active ? 'visible' : 'hidden'}.`
    await load()
  } catch (error) {
    actionError.value = error.message
  } finally {
    bulkLoading.value = ''
  }
}

async function saveBundle(bundle) {
  actionError.value = ''
  actionSuccess.value = ''
  const edit = edits[bundle.id]
  const pesewas = Math.round(Number(edit?.price) * 100)
  if (!Number.isFinite(pesewas) || pesewas < 100) {
    actionError.value = `${bundle.id}: enter a retail price of at least GHS 1.00.`
    return
  }
  try {
    await api.adminUpdateBundle(getSession().token, bundle.id, {
      price_pesewas: pesewas,
      active: Boolean(edit.active),
    })
    actionSuccess.value = `${bundle.id} saved.`
    await load()
  } catch (error) {
    actionError.value = error.message
  }
}

async function saveMapping(bundle) {
  actionError.value = ''
  actionSuccess.value = ''
  const packageId = Number(mapEdits[bundle.id])
  if (!packageId) {
    actionError.value = `${bundle.id}: choose a provider package.`
    return
  }
  try {
    await api.adminMapBundle(getSession().token, bundle.id, packageId)
    actionSuccess.value = `${bundle.id} mapped to package ${packageId}.`
    await load()
  } catch (error) {
    actionError.value = error.message
  }
}

async function retryOrder(ref) {
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminRetryOrder(getSession().token, ref)
    actionSuccess.value = `${ref} queued for fulfilment.`
    await load()
  } catch (error) {
    actionError.value = error.message
  }
}

function statusClass(status) {
  return {
    delivered: 'text-mint-400',
    processing: 'text-sun-300',
    failed: 'text-red-300',
    paid: 'text-sun-200',
    pending: 'text-mist-300',
    cancelled: 'text-mist-500',
  }[status] ?? 'text-mist-200'
}

onMounted(load)
</script>

<template>
  <div class="min-h-screen bg-ink-950 text-mist-100">
    <header class="sticky top-0 z-30 border-b border-ink-700/60 bg-ink-950/90 backdrop-blur-md lg:hidden">
      <div class="page-wrap flex h-16 items-center justify-between gap-3">
        <RouterLink to="/admin" class="flex items-center gap-2" aria-label="Admin console home">
          <BrandLogo />
        </RouterLink>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-900 px-4 py-2.5 text-sm font-semibold text-mist-100 transition-colors duration-150 hover:bg-ink-800"
          aria-controls="admin-sidebar"
          :aria-expanded="mobileMenuOpen"
          aria-label="Open admin menu"
          @click="mobileMenuOpen = true"
        >
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          Menu
        </button>
      </div>
    </header>

    <div class="page-wrap py-6 md:py-10">
      <div class="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <aside
          class="sticky top-6 hidden rounded-2xl border border-ink-700 bg-ink-900/70 p-4 lg:block"
          aria-label="Admin navigation"
        >
          <RouterLink to="/admin" class="mb-4 flex items-center gap-2" aria-label="Admin console home">
            <BrandLogo />
          </RouterLink>

          <div class="flex items-center gap-3 rounded-xl bg-ink-850 px-3 py-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-sun-400 font-display text-sm font-bold text-ink-950">
              {{ adminInitials }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-mist-50">{{ adminUser.name }}</p>
              <p class="truncate text-xs text-mist-400">{{ adminUser.email }}</p>
            </div>
          </div>

          <nav class="mt-4 space-y-1">
            <button
              v-for="tab in adminTabs"
              :key="tab.id"
              type="button"
              class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150"
              :class="activeTab === tab.id ? 'bg-sun-400 text-ink-950 font-bold' : 'text-mist-300 hover:bg-ink-800 hover:text-mist-50'"
              @click="selectAdminTab(tab.id)"
            >
              {{ tab.label }}
            </button>
          </nav>

          <button
            type="button"
            class="mt-4 w-full rounded-xl border border-ink-600 px-3 py-2.5 text-left text-sm font-semibold text-mist-300 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
            @click="signOut"
          >
            Sign out
          </button>
        </aside>

        <main class="min-w-0">
    <div
      v-if="!data && loading"
      class="animate-pulse"
      role="status"
      aria-live="polite"
      aria-label="Loading operations console"
    >
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-3">
          <div class="h-8 w-56 rounded-lg bg-ink-800"></div>
          <div class="h-4 w-80 max-w-full rounded bg-ink-800"></div>
        </div>
        <div class="h-10 w-24 rounded-xl bg-ink-800"></div>
      </div>

      <div class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="n in 4" :key="n" class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <div class="h-3 w-24 rounded bg-ink-800"></div>
          <div class="mt-4 h-8 w-28 rounded bg-ink-800"></div>
          <div class="mt-3 h-3 w-36 rounded bg-ink-800"></div>
        </div>
      </div>

      <div class="mt-8 flex gap-2 border-b border-ink-700 pb-3">
        <div class="h-9 w-36 rounded-xl bg-ink-800"></div>
        <div class="h-9 w-24 rounded-xl bg-ink-800"></div>
        <div class="h-9 w-36 rounded-xl bg-ink-800"></div>
      </div>

      <div class="mt-6 rounded-2xl border border-ink-700 bg-ink-900/50 p-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-2">
            <div class="h-5 w-36 rounded bg-ink-800"></div>
            <div class="h-3 w-80 max-w-full rounded bg-ink-800"></div>
          </div>
          <div class="flex gap-2">
            <div class="h-9 w-24 rounded-xl bg-ink-800"></div>
            <div class="h-9 w-24 rounded-xl bg-ink-800"></div>
          </div>
        </div>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="n in 4" :key="n" class="rounded-xl border border-ink-700 bg-ink-950/60 p-3">
            <div class="flex items-center justify-between gap-2">
              <div class="h-4 w-20 rounded bg-ink-800"></div>
              <div class="h-3 w-16 rounded bg-ink-800"></div>
            </div>
            <div class="mt-3 flex gap-2">
              <div class="h-7 w-14 rounded-lg bg-ink-800"></div>
              <div class="h-7 w-14 rounded-lg bg-ink-800"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 overflow-hidden rounded-2xl border border-ink-700 bg-ink-900/50">
        <div class="h-10 border-b border-ink-700 bg-ink-950/40"></div>
        <div
          v-for="n in 6"
          :key="n"
          class="flex items-center gap-6 border-b border-ink-700/70 px-4 py-4 last:border-0"
        >
          <div class="space-y-2">
            <div class="h-4 w-32 rounded bg-ink-800"></div>
            <div class="h-3 w-40 rounded bg-ink-800"></div>
          </div>
          <div class="h-4 w-16 rounded bg-ink-800"></div>
          <div class="h-8 w-24 rounded-lg bg-ink-800"></div>
          <div class="h-4 w-28 rounded bg-ink-800"></div>
          <div class="h-8 w-40 rounded-lg bg-ink-800"></div>
          <div class="h-4 w-20 rounded bg-ink-800"></div>
          <div class="ml-auto h-8 w-24 rounded-lg bg-ink-800"></div>
        </div>
      </div>

      <span class="sr-only">Loading operations console…</span>
    </div>

    <div
      v-else-if="!data && actionError"
      class="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-2xl border border-ink-700 bg-ink-900/50 p-8 text-center"
      role="alert"
    >
      <p class="max-w-md text-sm text-red-300">{{ actionError }}</p>
      <button
        type="button"
        class="rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 transition hover:bg-sun-300"
        @click="load"
      >
        Try again
      </button>
    </div>

    <div v-if="data" class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-xs font-semibold tracking-widest text-mist-400 uppercase">Admin</p>
          <h1 class="mt-1 font-display text-2xl font-bold text-mist-50 md:text-3xl">Operations console</h1>
          <p class="mt-1 text-sm text-mist-400">
            Provider wallet, catalogue pricing and fulfilment health
            <span v-if="data?.tenant"> · {{ data.tenant.name }}</span>
          </p>
        </div>
      </div>

      <div
        v-if="data?.low_wallet"
        class="mt-6 rounded-xl border border-sun-500/50 bg-sun-400/10 px-4 py-3 text-sm text-sun-200"
        role="status"
      >
        Low DataPadi wallet balance: GHS {{ ghs(data.wallet?.available_minor) }}. Top up before customers buy bundles.
      </div>
      <p v-if="data?.provider_error" class="mt-4 text-sm text-red-300" role="alert">
        Provider error: {{ data.provider_error }}
      </p>
      <p v-if="data && actionError" class="mt-4 text-sm text-red-300" role="alert">{{ actionError }}</p>
      <p v-if="data && actionSuccess" class="mt-4 text-sm text-mint-400" role="status">{{ actionSuccess }}</p>

      <div v-if="data" class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-mist-400">Wallet balance</p>
          <p class="mt-2 font-display text-2xl font-bold text-mist-50">GHS {{ ghs(data.wallet?.balance_minor) }}</p>
          <p class="mt-1 text-xs text-mist-400">Available: GHS {{ ghs(data.wallet?.available_minor) }}</p>
        </div>
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-mist-400">Sellable bundles</p>
          <p class="mt-2 font-display text-2xl font-bold text-mist-50">{{ data.stats.sellable_bundles }} / {{ data.stats.active_bundles }}</p>
          <p class="mt-1 text-xs text-mist-400">{{ data.stats.mapped_bundles }} mapped to provider</p>
        </div>
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-mist-400">Orders</p>
          <p class="mt-2 font-display text-2xl font-bold text-mist-50">{{ data.stats.orders_total }}</p>
          <p class="mt-1 text-xs text-mist-400">
            {{ data.stats.processing_orders }} processing · {{ data.stats.delivered_orders }} delivered · {{ data.stats.failed_orders }} failed
          </p>
        </div>
        <div class="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-mist-400">Refunds</p>
          <p class="mt-2 font-display text-2xl font-bold text-mist-50">{{ data.stats.pending_refunds + data.stats.manual_refunds }}</p>
          <p class="mt-1 text-xs text-mist-400">
            {{ data.stats.pending_refunds }} queued · {{ data.stats.manual_refunds }} need manual action
          </p>
        </div>
      </div>

      <div v-if="data && activeTab === 'bundles'" class="mt-8 space-y-6">
        <section class="rounded-2xl border border-ink-700 bg-ink-900/50 p-5">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 class="font-display text-lg font-bold text-mist-50">Bulk visibility</h2>
              <p class="mt-1 text-xs text-mist-400">
                Show or hide all bundles at once, or switch one network at a time. Prices and provider mappings stay unchanged.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                :disabled="loading || bulkLoading !== ''"
                class="rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                @click="setVisibility(true)"
              >
                {{ bulkLoading === 'all-true' ? 'Showing…' : 'Show all' }}
              </button>
              <button
                type="button"
                :disabled="loading || bulkLoading !== ''"
                class="rounded-xl border border-ink-600 px-4 py-2 text-sm font-semibold text-mist-200 transition hover:bg-ink-800 disabled:opacity-60"
                @click="setVisibility(false)"
              >
                {{ bulkLoading === 'all-false' ? 'Hiding…' : 'Hide all' }}
              </button>
            </div>
          </div>

          <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div
              v-for="net in networks"
              :key="net.code"
              class="rounded-xl border border-ink-700 bg-ink-950/60 p-3"
            >
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold text-mist-50">{{ net.label }}</p>
                <span
                  class="text-xs"
                  :class="net.visible === net.total ? 'text-mint-400' : net.visible === 0 ? 'text-mist-500' : 'text-sun-300'"
                >
                  {{ net.visible }}/{{ net.total }} visible
                </span>
              </div>
              <div class="mt-3 flex gap-2">
                <button
                  type="button"
                  :disabled="loading || bulkLoading !== ''"
                  class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                  @click="setVisibility(true, net.code)"
                >
                  Show
                </button>
                <button
                  type="button"
                  :disabled="loading || bulkLoading !== ''"
                  class="rounded-lg border border-ink-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-ink-800 disabled:opacity-60"
                  @click="setVisibility(false, net.code)"
                >
                  Hide
                </button>
              </div>
            </div>
          </div>
        </section>

        <div class="overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
        <table class="w-full min-w-[900px] text-left text-sm">
          <thead class="border-b border-ink-700 text-xs uppercase tracking-wider text-mist-400">
            <tr>
              <th class="px-4 py-3">Bundle</th>
              <th class="px-4 py-3">Provider cost</th>
              <th class="px-4 py-3">Retail (GHS)</th>
              <th class="px-4 py-3">Margin</th>
              <th class="px-4 py-3">Provider package</th>
              <th class="px-4 py-3">Visible</th>
              <th class="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ink-700/70">
            <tr v-for="bundle in data.bundles" :key="bundle.id">
              <td class="px-4 py-3">
                <p class="font-semibold text-mist-50">{{ bundle.id }}</p>
                <p class="text-xs text-mist-400">{{ bundle.network }} · {{ bundle.size }} · {{ bundle.validity }}</p>
              </td>
              <td class="px-4 py-3 text-mist-200">
                {{ ghs(bundle.provider_price_minor) }}
                <p v-if="bundle.provider_price_updated_at" class="text-xs text-mist-500">{{ bundle.provider_price_updated_at }}</p>
              </td>
              <td class="px-4 py-3">
                <input
                  v-model="edits[bundle.id].price"
                  type="number"
                  min="1"
                  step="0.01"
                  class="w-24 rounded-lg border border-ink-600 bg-ink-950 px-2.5 py-1.5 text-sm text-mist-50"
                />
              </td>
              <td class="px-4 py-3">
                <span v-if="bundle.margin_pesewas !== null" :class="bundle.margin_pesewas <= 0 ? 'text-red-300' : 'text-mint-400'">
                  +{{ ghs(bundle.margin_pesewas) }} ({{ bundle.margin_pct }}%)
                </span>
                <span v-else class="text-mist-500">Not mapped</span>
              </td>
              <td class="px-4 py-3">
                <select
                  v-model="mapEdits[bundle.id]"
                  class="max-w-[210px] rounded-lg border border-ink-600 bg-ink-950 px-2.5 py-1.5 text-xs text-mist-100"
                >
                  <option value="">Unmapped</option>
                  <option v-for="pkg in packagesFor(bundle)" :key="pkg.id" :value="pkg.id">
                    #{{ pkg.id }} {{ pkg.name }} — {{ ghs(pkg.price_minor) }}
                  </option>
                </select>
              </td>
              <td class="px-4 py-3">
                <label class="inline-flex items-center gap-2 text-xs text-mist-200">
                  <input v-model="edits[bundle.id].active" type="checkbox" class="accent-sun-400" />
                  <span :class="bundle.provider_sellable ? 'text-mint-400' : 'text-mist-500'">
                    {{ bundle.provider_sellable ? 'Sellable' : 'Hidden' }}
                  </span>
                </label>
              </td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 hover:bg-sun-300"
                    @click="saveBundle(bundle)"
                  >
                    Save price
                  </button>
                  <button
                    type="button"
                    class="rounded-lg border border-ink-600 px-3 py-1.5 text-xs font-semibold text-mist-200 hover:bg-ink-800"
                    @click="saveMapping(bundle)"
                  >
                    Map
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>

      <div v-else-if="data && activeTab === 'orders'" class="mt-6 overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
        <table class="w-full min-w-[900px] text-left text-sm">
          <thead class="border-b border-ink-700 text-xs uppercase tracking-wider text-mist-400">
            <tr>
              <th class="px-4 py-3">Order</th>
              <th class="px-4 py-3">Customer</th>
              <th class="px-4 py-3">Amount</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Fulfilment</th>
              <th class="px-4 py-3">Provider</th>
              <th class="px-4 py-3">Refund</th>
              <th class="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ink-700/70">
            <tr v-for="order in data.orders" :key="order.id">
              <td class="px-4 py-3 font-semibold text-mist-50">{{ order.ref }}</td>
              <td class="px-4 py-3 text-mist-200">
                {{ order.customer_name }}
                <p class="text-xs text-mist-400">{{ order.phone }} · {{ order.bundle_size }}</p>
              </td>
              <td class="px-4 py-3 text-mist-200">GHS {{ ghs(order.amount_pesewas) }}</td>
              <td class="px-4 py-3 font-semibold" :class="statusClass(order.status)">{{ order.status }}</td>
              <td class="px-4 py-3 text-mist-300">
                {{ order.fulfilment_status }} ({{ order.fulfilment_attempts }})
                <p v-if="order.fulfilment_last_error" class="max-w-[220px] truncate text-xs text-red-300" :title="order.fulfilment_last_error">
                  {{ order.fulfilment_last_error }}
                </p>
              </td>
              <td class="px-4 py-3 text-xs text-mist-300">
                <p>{{ order.provider_status || '—' }}</p>
                <p class="text-mist-500">{{ order.provider_reference || '' }}</p>
              </td>
              <td class="px-4 py-3 text-xs" :class="order.customer_refund_state === 'manual' ? 'text-red-300' : 'text-mist-300'">
                {{ order.customer_refund_state }}
                <p v-if="order.customer_refund_reference" class="text-mist-500">{{ order.customer_refund_reference }}</p>
              </td>
              <td class="px-4 py-3">
                <button
                  v-if="order.status === 'paid'"
                  type="button"
                  class="rounded-lg border border-ink-600 px-3 py-1.5 text-xs font-semibold text-mist-200 hover:bg-ink-800"
                  @click="retryOrder(order.ref)"
                >
                  Retry
                </button>
                <span v-else class="text-xs text-mist-500">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else-if="data" class="mt-6 overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
        <table class="w-full min-w-[700px] text-left text-sm">
          <thead class="border-b border-ink-700 text-xs uppercase tracking-wider text-mist-400">
            <tr>
              <th class="px-4 py-3">ID</th>
              <th class="px-4 py-3">Network</th>
              <th class="px-4 py-3">Package</th>
              <th class="px-4 py-3">Cost</th>
              <th class="px-4 py-3">Sellable</th>
              <th class="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-ink-700/70">
            <tr v-for="pkg in data.packages" :key="pkg.id">
              <td class="px-4 py-3 text-mist-200">#{{ pkg.id }}</td>
              <td class="px-4 py-3 text-mist-200">{{ pkg.network_code }}</td>
              <td class="px-4 py-3 text-mist-50">{{ pkg.name }} <span class="text-xs text-mist-400">({{ pkg.size_label }})</span></td>
              <td class="px-4 py-3 text-mist-200">GHS {{ ghs(pkg.price_minor) }}</td>
              <td class="px-4 py-3" :class="pkg.sellable ? 'text-mint-400' : 'text-red-300'">{{ pkg.sellable ? 'Yes' : 'No' }}</td>
              <td class="px-4 py-3 text-xs text-mist-400">{{ pkg.synced_at }}</td>
            </tr>
          </tbody>
        </table>
      </div>
        </main>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="mobileMenuOpen" class="fixed inset-0 z-50 lg:hidden">
        <div class="absolute inset-0 bg-ink-950/75 backdrop-blur-sm" @click="mobileMenuOpen = false"></div>
        <aside
          id="admin-sidebar"
          class="absolute top-0 right-0 flex h-full w-72 max-w-[85vw] flex-col border-l border-ink-700 bg-ink-900 shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <div class="flex items-center justify-between gap-3 border-b border-ink-700 px-4 py-4">
            <RouterLink to="/admin" class="flex items-center gap-2" aria-label="Admin console home" @click="mobileMenuOpen = false">
              <BrandLogo />
            </RouterLink>
            <button
              type="button"
              class="grid size-9 shrink-0 place-items-center rounded-lg text-mist-300 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
              aria-label="Close admin menu"
              @click="mobileMenuOpen = false"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div class="flex items-center gap-3 border-b border-ink-700 px-4 py-4">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-sun-400 font-display text-sm font-bold text-ink-950">
              {{ adminInitials }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-mist-50">{{ adminUser.name }}</p>
              <p class="truncate text-xs text-mist-400">{{ adminUser.email }}</p>
            </div>
          </div>

          <nav class="flex-1 space-y-1 overflow-y-auto p-3">
            <button
              v-for="tab in adminTabs"
              :key="tab.id"
              type="button"
              class="flex w-full items-center rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors duration-150"
              :class="activeTab === tab.id ? 'bg-sun-400 text-ink-950 font-bold' : 'text-mist-200 hover:bg-ink-800 hover:text-mist-50'"
              @click="selectAdminTab(tab.id)"
            >
              {{ tab.label }}
            </button>
          </nav>

          <div class="border-t border-ink-700 p-3">
            <button
              type="button"
              class="w-full rounded-xl border border-ink-600 px-3 py-3 text-left text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
              @click="signOut"
            >
              Sign out
            </button>
          </div>
        </aside>
      </div>
    </Teleport>
  </div>
</template>
