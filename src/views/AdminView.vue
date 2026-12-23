<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
import PaginationControls from '@/components/PaginationControls.vue'
import { formatDateTime } from '@/lib/account'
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
const listLoading = ref(false)
const packageOptions = ref([])
const pagination = reactive({ bundles: null, orders: null, users: null, refunds: null, packages: null })
const pages = reactive({ bundles: 1, orders: 1, users: 1, refunds: 1, packages: 1 })
const userFilters = reactive({ search: '', role: 'all', status: 'all' })
const userCounts = ref({ total: 0, active: 0, suspended: 0, admins: 0 })
const userActionLoading = ref('')
const editingUser = ref(null)
const editUserForm = reactive({ name: '', email: '', phone: '' })
const editUserErrors = reactive({ name: '', email: '', phone: '' })
const editUserSaving = ref(false)
const editUserError = ref('')

const adminTabs = [
  { id: 'bundles', label: 'Bundles & pricing' },
  { id: 'orders', label: 'Orders' },
  { id: 'users', label: 'Users' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'packages', label: 'Provider packages' },
]

const refundActionLoading = ref('')

const REFUND_STATUS = {
  queued: { label: 'Queued', pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' },
  processing: { label: 'Processing', pillClass: 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40' },
  success: { label: 'Refunded', pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' },
  failed: { label: 'Failed', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
  manual: { label: 'Needs attention', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
}

function refundStatusInfo(status) {
  return REFUND_STATUS[status] ?? REFUND_STATUS.queued
}

function refundMethodClass(refund) {
  return refund.method === 'wallet'
    ? 'bg-ink-800 text-mist-200 ring-1 ring-ink-600'
    : 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40'
}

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
  mobileMenuOpen.value = false
  activeTab.value = id
  loadTab(id, 1)
}

const NETWORK_LABELS = {
  mtn: 'MTN',
  telecel: 'Telecel',
  airtel: 'AirtelTigo',
  mashup: 'Mashup',
}

const networks = computed(() =>
  (data.value?.network_summary ?? []).map((row) => ({
    code: row.network,
    label: NETWORK_LABELS[row.network] ?? String(row.network).toUpperCase(),
    total: Number(row.total ?? 0),
    visible: Number(row.visible ?? 0),
  })),
)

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
  return packageOptions.value.filter((p) => codes.includes(p.network_code))
}

function signOut() {
  clearSession()
  data.value = null
  mobileMenuOpen.value = false
  router.push('/login')
}

function populateBundleEdits(bundles) {
  for (const bundle of bundles) {
    edits[bundle.id] = {
      price: (bundle.price_pesewas / 100).toFixed(2),
      active: bundle.active,
    }
    mapEdits[bundle.id] = bundle.provider_package_id ?? ''
  }
}

async function loadTab(tab = activeTab.value, pageNumber = pages[tab] || 1) {
  const session = getSession()
  if (!session || !data.value) return
  listLoading.value = true
  try {
    let result
    if (tab === 'bundles') {
      result = await api.adminBundles(session.token, pageNumber, 10)
      data.value.bundles = result.bundles ?? []
      populateBundleEdits(data.value.bundles)
    } else if (tab === 'orders') {
      result = await api.adminOrders(session.token, pageNumber, 10)
      data.value.orders = result.orders ?? []
    } else if (tab === 'refunds') {
      result = await api.adminRefunds(session.token, pageNumber, 10)
      data.value.refunds = result.refunds ?? []
    } else if (tab === 'users') {
      result = await api.adminUsers(session.token, {
        page: pageNumber,
        perPage: 10,
        search: userFilters.search.trim(),
        role: userFilters.role,
        status: userFilters.status,
      })
      data.value.users = result.users ?? []
      userCounts.value = result.counts ?? userCounts.value
    } else {
      result = await api.adminPackages(session.token, pageNumber, 10)
      data.value.packages = result.packages ?? []
    }
    pagination[tab] = result.pagination ?? null
    pages[tab] = result.pagination?.page ?? pageNumber
  } catch (error) {
    if (error.status === 401) {
      clearSession()
      await router.replace('/login')
    } else {
      actionError.value = error.message
    }
  } finally {
    listLoading.value = false
  }
}

function goToPage(tab, nextPage) {
  loadTab(tab, nextPage)
}

async function refreshAfterAction() {
  const session = getSession()
  if (!session) return
  try {
    const overview = await api.adminOverview(session.token)
    data.value = {
      ...(data.value ?? {}),
      ...overview,
      bundles: data.value?.bundles ?? [],
      orders: data.value?.orders ?? [],
      users: data.value?.users ?? [],
      refunds: data.value?.refunds ?? [],
      packages: data.value?.packages ?? [],
    }
    await loadTab(activeTab.value, pages[activeTab.value] || 1)
  } catch (error) {
    if (error.status === 401) {
      clearSession()
      await router.replace('/login')
    } else {
      actionError.value = error.message
    }
  }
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
    const [overview, packages] = await Promise.all([
      api.adminOverview(session.token),
      api.adminPackages(session.token, 1, 100),
    ])
    packageOptions.value = packages.packages ?? []
    data.value = {
      ...overview,
      bundles: [],
      orders: [],
      users: [],
      refunds: [],
      packages: [],
    }
    await loadTab(activeTab.value, 1)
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
    await refreshAfterAction()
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
    await refreshAfterAction()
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
    await refreshAfterAction()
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
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  }
}

async function initiateRefund(refund) {
  if (refundActionLoading.value) return
  refundActionLoading.value = `${refund.order_ref}:initiate`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminInitiateRefund(getSession().token, refund.order_ref)
    const state = result.refund?.status ?? 'processing'
    actionSuccess.value = `${refund.order_ref}: refund transfer started (${state}). Paystack status: ${result.refund?.gateway_status ?? state}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    refundActionLoading.value = ''
  }
}

async function verifyRefund(refund) {
  if (refundActionLoading.value) return
  refundActionLoading.value = `${refund.order_ref}:verify`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminVerifyRefund(getSession().token, refund.order_ref)
    actionSuccess.value = `${refund.order_ref}: Paystack refund status is ${result.refund?.gateway_status ?? result.refund?.status ?? 'unknown'} (${result.refund?.status ?? 'unknown'}).`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    refundActionLoading.value = ''
  }
}

function applyUserFilters() {
  pages.users = 1
  loadTab('users', 1)
}

function resetUserFilters() {
  userFilters.search = ''
  userFilters.role = 'all'
  userFilters.status = 'all'
  applyUserFilters()
}

async function toggleUserStatus(user) {
  if (user.role === 'admin' || userActionLoading.value) return
  const next = user.status === 'suspended' ? 'active' : 'suspended'
  userActionLoading.value = `${user.id}:${next}`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminUpdateUserStatus(getSession().token, user.id, { status: next })
    actionSuccess.value = `${user.name} ${next === 'suspended' ? 'suspended' : 'reactivated'}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    userActionLoading.value = ''
  }
}

function openEditUser(user) {
  editingUser.value = user
  editUserForm.name = user.name
  editUserForm.email = user.email
  editUserForm.phone = user.phone
  editUserErrors.name = ''
  editUserErrors.email = ''
  editUserErrors.phone = ''
  editUserError.value = ''
}

function closeEditUser() {
  if (editUserSaving.value) return
  editingUser.value = null
}

async function saveUserEdits() {
  if (!editingUser.value || editUserSaving.value) return
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  editUserErrors.name = editUserForm.name.trim().length >= 2 ? '' : 'Enter a valid name.'
  editUserErrors.email = emailPattern.test(editUserForm.email.trim()) ? '' : 'Enter a valid email address.'
  editUserErrors.phone = /^0\d{9}$/.test(String(editUserForm.phone).replace(/\D/g, '')) ? '' : 'Enter a valid 10-digit phone number.'
  editUserError.value = ''
  if (editUserErrors.name || editUserErrors.email || editUserErrors.phone) return
  editUserSaving.value = true
  try {
    await api.adminUpdateUser(getSession().token, editingUser.value.id, {
      name: editUserForm.name.trim(),
      email: editUserForm.email.trim().toLowerCase(),
      phone: String(editUserForm.phone).replace(/\D/g, ''),
    })
    const name = editUserForm.name.trim()
    editingUser.value = null
    actionSuccess.value = `${name}'s details updated.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    editUserError.value = error.message
  } finally {
    editUserSaving.value = false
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
          <p class="mt-2 font-display text-2xl font-bold text-mist-50">
            {{ (data.stats.pending_refunds || 0) + (data.stats.processing_refunds || 0) + (data.stats.failed_refunds || 0) }}
          </p>
          <p class="mt-1 text-xs text-mist-400">
            {{ data.stats.pending_refunds || 0 }} queued · {{ data.stats.processing_refunds || 0 }} processing · {{ data.stats.failed_refunds || 0 }} failed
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
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading bundles…</p>
          <p v-else class="text-xs text-mist-400">
            Showing {{ data.bundles.length }} of {{ pagination.bundles ? pagination.bundles.total : data.bundles.length }} bundles
          </p>
        </div>
        <PaginationControls
          v-if="pagination.bundles"
          :meta="pagination.bundles"
          @change="(page) => goToPage('bundles', page)"
        />
      </div>

      <div v-else-if="data && activeTab === 'orders'" class="mt-6 space-y-3">
        <div class="overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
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
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading orders…</p>
          <p v-else class="text-xs text-mist-400">
            Showing {{ data.orders.length }} of {{ pagination.orders ? pagination.orders.total : data.orders.length }} orders
          </p>
        </div>
        <PaginationControls
          v-if="pagination.orders"
          :meta="pagination.orders"
          @change="(page) => goToPage('orders', page)"
        />
      </div>

      <div v-else-if="data && activeTab === 'users'" class="mt-8 space-y-4">
        <section class="rounded-2xl border border-ink-700 bg-ink-900/50 p-5">
          <h2 class="font-display text-lg font-bold text-mist-50">Users</h2>
          <p class="mt-1 text-sm text-mist-300">
            View customer accounts, orders, wallet balances and activity. Suspend an account to block login and dashboard access.
          </p>
          <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist-400">
            <span><strong class="num text-mist-200">{{ userCounts.total }}</strong> total</span>
            <span><strong class="num text-mint-400">{{ userCounts.active }}</strong> active</span>
            <span><strong class="num text-red-300">{{ userCounts.suspended }}</strong> suspended</span>
            <span><strong class="num text-mist-200">{{ userCounts.admins }}</strong> admins</span>
          </div>
        </section>

        <form class="rounded-2xl border border-ink-700 bg-ink-900/50 p-4" @submit.prevent="applyUserFilters">
          <div class="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px_160px_auto]">
            <input
              v-model="userFilters.search"
              type="search"
              class="field"
              placeholder="Search name, email or phone"
              aria-label="Search users"
            />
            <select v-model="userFilters.role" class="field" aria-label="Filter by role">
              <option value="all">All roles</option>
              <option value="user">Users</option>
              <option value="admin">Admins</option>
            </select>
            <select v-model="userFilters.status" class="field" aria-label="Filter by status">
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <div class="flex gap-2">
              <button
                type="submit"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300"
              >
                Filter
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-3 py-2.5 text-sm font-semibold text-mist-200 transition hover:bg-ink-800"
                @click="resetUserFilters"
              >
                Reset
              </button>
            </div>
          </div>
        </form>

        <div v-if="listLoading" class="rounded-2xl border border-ink-700 bg-ink-900/50 p-8 text-center text-sm text-mist-400" role="status">
          Loading users…
        </div>
        <div v-else-if="data.users.length === 0" class="rounded-2xl border border-ink-700 bg-ink-900/50 p-8 text-center text-sm text-mist-400">
          No users match these filters.
        </div>
        <div v-else class="overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
          <table class="w-full min-w-[1100px] text-left text-sm">
            <thead class="border-b border-ink-700 text-xs uppercase tracking-wider text-mist-400">
              <tr>
                <th class="px-4 py-3">User</th>
                <th class="px-4 py-3">Contact</th>
                <th class="px-4 py-3">Role</th>
                <th class="px-4 py-3">Account</th>
                <th class="px-4 py-3">Orders</th>
                <th class="px-4 py-3">Wallet</th>
                <th class="px-4 py-3">Last login</th>
                <th class="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-ink-700/70">
              <tr v-for="user in data.users" :key="user.id">
                <td class="px-4 py-3">
                  <p class="font-semibold text-mist-50">{{ user.name }}</p>
                  <p class="text-xs text-mist-500">#{{ user.id }} · joined {{ formatDateTime(user.created_at) }}</p>
                </td>
                <td class="px-4 py-3 text-xs text-mist-300">
                  <p class="text-mist-200">{{ user.email }}</p>
                  <p class="num mt-0.5">{{ user.phone || '—' }}</p>
                </td>
                <td class="px-4 py-3">
                  <span
                    class="rounded-full px-2.5 py-1 text-xs font-semibold"
                    :class="user.role === 'admin' ? 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' : 'bg-ink-800 text-mist-300 ring-1 ring-ink-600'"
                  >
                    {{ user.role === 'admin' ? 'Admin' : 'User' }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span
                    class="rounded-full px-2.5 py-1 text-xs font-semibold"
                    :class="user.status === 'suspended' ? 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' : 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40'"
                  >
                    {{ user.status === 'suspended' ? 'Suspended' : 'Active' }}
                  </span>
                  <p v-if="user.status === 'suspended' && user.suspended_at" class="mt-1 text-xs text-mist-500">
                    {{ formatDateTime(user.suspended_at) }}
                  </p>
                  <p v-if="user.suspended_reason" class="mt-1 max-w-[180px] text-xs text-red-200" :title="user.suspended_reason">
                    {{ user.suspended_reason }}
                  </p>
                </td>
                <td class="px-4 py-3">
                  <p class="num font-semibold text-mist-100">{{ user.orders_total }}</p>
                  <p class="text-xs text-mist-500">{{ user.delivered_orders }} delivered · {{ user.failed_orders }} failed</p>
                </td>
                <td class="num px-4 py-3 text-mist-100">GHS {{ ghs(user.wallet_balance_pesewas) }}</td>
                <td class="px-4 py-3 text-xs text-mist-300">
                  {{ user.last_login_at ? formatDateTime(user.last_login_at) : 'Never' }}
                </td>
                <td class="px-4 py-3">
                  <div class="flex flex-wrap gap-2">
                    <button
                      type="button"
                      class="rounded-lg border border-ink-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-ink-800"
                      @click="openEditUser(user)"
                    >
                      Edit
                    </button>
                    <button
                      v-if="user.role === 'admin'"
                      type="button"
                      disabled
                      class="cursor-not-allowed rounded-lg border border-ink-700 px-3 py-1.5 text-xs font-semibold text-mist-500 opacity-50"
                      title="Admin accounts cannot be suspended here"
                    >
                      Protected
                    </button>
                    <button
                      v-else
                      type="button"
                      class="rounded-lg px-3 py-1.5 text-xs font-bold transition disabled:opacity-50"
                      :class="user.status === 'suspended' ? 'bg-mint-400 text-ink-950 hover:bg-mint-400/80' : 'border border-red-400/50 text-red-200 hover:bg-red-400/10'"
                      :disabled="Boolean(userActionLoading)"
                      @click="toggleUserStatus(user)"
                    >
                      {{
                        userActionLoading === `${user.id}:${user.status === 'suspended' ? 'active' : 'suspended'}`
                          ? 'Saving…'
                          : user.status === 'suspended'
                            ? 'Reactivate'
                            : 'Suspend'
                      }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <PaginationControls
          v-if="pagination.users"
          :meta="pagination.users"
          @change="(page) => goToPage('users', page)"
        />
      </div>

      <div v-else-if="data && activeTab === 'refunds'" class="mt-8 space-y-4">
        <section class="rounded-2xl border border-ink-700 bg-ink-900/50 p-5">
          <h2 class="font-display text-lg font-bold text-mist-50">Order refunds</h2>
          <p class="mt-1 text-sm text-mist-300">
            Wallet refunds are credited automatically and cannot be sent manually. Direct MoMo refunds wait for an admin and are paid through Paystack Transfer API. Statuses are checked against Paystack.
          </p>
        </section>

        <div v-if="!data.refunds || data.refunds.length === 0" class="rounded-2xl border border-ink-700 bg-ink-900/50 p-8 text-center text-sm text-mist-300">
          No orders need a refund right now.
        </div>

        <ul v-else class="space-y-3">
          <li
            v-for="refund in data.refunds"
            :key="refund.order_ref"
            class="rounded-2xl border border-ink-700 bg-ink-900/60 p-4 sm:p-5"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <p class="num font-display text-lg font-bold text-sun-400">{{ refund.order_ref }}</p>
                  <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="refundStatusInfo(refund.status).pillClass">
                    {{ refundStatusInfo(refund.status).label }}
                  </span>
                  <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="refundMethodClass(refund)">
                    {{ refund.method === 'wallet' ? 'Wallet · automatic' : 'Direct MoMo' }}
                  </span>
                </div>
                <p class="mt-1 text-sm text-mist-300">
                  {{ refund.customer_name }} · {{ refund.phone }} · {{ refund.network.toUpperCase() }} {{ refund.bundle_size }}
                </p>
                <p class="mt-0.5 text-xs text-mist-500">
                  Order {{ refund.order_status }} · refund state {{ refund.order_refund_state }}
                </p>
              </div>
              <p class="num font-display text-lg font-bold text-mist-50">GHS {{ ghs(refund.amount_pesewas) }}</p>
            </div>

            <dl class="mt-4 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt class="text-mist-500 uppercase">Refund reference</dt>
                <dd class="num mt-0.5 break-all text-mist-200">{{ refund.reference || '—' }}</dd>
              </div>
              <div>
                <dt class="text-mist-500 uppercase">Paystack status</dt>
                <dd class="mt-0.5 text-mist-200">{{ refund.gateway_status || '—' }}</dd>
              </div>
              <div>
                <dt class="text-mist-500 uppercase">Transfer code</dt>
                <dd class="num mt-0.5 break-all text-mist-200">{{ refund.transfer_code || '—' }}</dd>
              </div>
              <div>
                <dt class="text-mist-500 uppercase">Attempts</dt>
                <dd class="num mt-0.5 text-mist-200">{{ refund.attempts }}</dd>
              </div>
            </dl>

            <p v-if="refund.gateway_response" class="mt-3 rounded-lg border border-ink-700 bg-ink-950/40 px-3 py-2 text-xs text-mist-300">
              Paystack: {{ refund.gateway_response }}
            </p>
            <p v-if="refund.failure_reason" class="mt-2 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">
              {{ refund.failure_reason }}
            </p>

            <div class="mt-4 flex flex-wrap items-center gap-2">
              <template v-if="refund.method === 'wallet'">
                <button
                  type="button"
                  disabled
                  class="cursor-not-allowed rounded-lg border border-ink-700 px-3 py-1.5 text-xs font-semibold text-mist-500 opacity-50"
                  title="Wallet refunds are processed automatically"
                >
                  Automatic wallet refund
                </button>
                <span class="text-xs text-mist-400">Wallet refunds are credited automatically and cannot be sent manually.</span>
              </template>

              <template v-else>
                <button
                  v-if="refund.can_initiate"
                  type="button"
                  class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                  :disabled="Boolean(refundActionLoading)"
                  @click="initiateRefund(refund)"
                >
                  {{
                    refundActionLoading === `${refund.order_ref}:initiate`
                      ? 'Starting transfer…'
                      : refund.status === 'failed' || refund.status === 'manual'
                        ? 'Retry refund transfer'
                        : 'Initiate refund'
                  }}
                </button>
                <button
                  v-if="refund.reference"
                  type="button"
                  class="rounded-lg border border-ink-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-ink-800 disabled:opacity-60"
                  :disabled="Boolean(refundActionLoading)"
                  @click="verifyRefund(refund)"
                >
                  {{ refundActionLoading === `${refund.order_ref}:verify` ? 'Checking Paystack…' : 'Check Paystack status' }}
                </button>
                <span v-if="refund.status === 'queued'" class="text-xs text-mist-400">
                  Waiting for an admin to start the transfer.
                </span>
                <span v-else-if="refund.status === 'processing'" class="text-xs text-mist-400">
                  Transfer submitted; status is refreshed from Paystack.
                </span>
              </template>
            </div>
          </li>
        </ul>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading refunds…</p>
          <p v-else class="text-xs text-mist-400">
            Showing {{ data.refunds.length }} of {{ pagination.refunds ? pagination.refunds.total : data.refunds.length }} refunds
          </p>
        </div>
        <PaginationControls
          v-if="pagination.refunds"
          :meta="pagination.refunds"
          @change="(page) => goToPage('refunds', page)"
        />
      </div>

      <div v-else-if="data" class="mt-6 space-y-3">
        <div class="overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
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
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading packages…</p>
          <p v-else class="text-xs text-mist-400">
            Showing {{ data.packages.length }} of {{ pagination.packages ? pagination.packages.total : data.packages.length }} packages
          </p>
        </div>
        <PaginationControls
          v-if="pagination.packages"
          :meta="pagination.packages"
          @change="(page) => goToPage('packages', page)"
        />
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

    <Teleport to="body">
      <div
        v-if="editingUser"
        class="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="closeEditUser"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
          class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-ink-700 bg-ink-900 p-6"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 id="edit-user-title" class="font-display text-xl font-bold text-mist-50">Edit user</h2>
              <p class="mt-1 text-xs text-mist-400">Account #{{ editingUser.id }} · {{ editingUser.role === 'admin' ? 'Admin' : 'User' }}</p>
            </div>
            <button
              type="button"
              class="grid size-9 place-items-center rounded-lg text-mist-400 transition hover:bg-ink-800 hover:text-mist-50"
              aria-label="Close edit user"
              @click="closeEditUser"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <form class="mt-5 space-y-4" novalidate @submit.prevent="saveUserEdits">
            <div>
              <label for="edit-user-name" class="block text-sm font-medium text-mist-200">Full name</label>
              <input
                id="edit-user-name"
                v-model="editUserForm.name"
                type="text"
                class="field mt-1.5"
                :class="{ 'field-error': editUserErrors.name }"
                @input="editUserErrors.name = ''; editUserError = ''"
              />
              <p v-if="editUserErrors.name" class="mt-1.5 text-sm text-red-300">{{ editUserErrors.name }}</p>
            </div>
            <div>
              <label for="edit-user-email" class="block text-sm font-medium text-mist-200">Email</label>
              <input
                id="edit-user-email"
                v-model="editUserForm.email"
                type="email"
                class="field mt-1.5"
                :class="{ 'field-error': editUserErrors.email }"
                @input="editUserErrors.email = ''; editUserError = ''"
              />
              <p v-if="editUserErrors.email" class="mt-1.5 text-sm text-red-300">{{ editUserErrors.email }}</p>
            </div>
            <div>
              <label for="edit-user-phone" class="block text-sm font-medium text-mist-200">Phone number</label>
              <input
                id="edit-user-phone"
                v-model="editUserForm.phone"
                type="tel"
                inputmode="tel"
                class="field num mt-1.5"
                :class="{ 'field-error': editUserErrors.phone }"
                @input="editUserErrors.phone = ''; editUserError = ''"
              />
              <p v-if="editUserErrors.phone" class="mt-1.5 text-sm text-red-300">{{ editUserErrors.phone }}</p>
            </div>

            <p v-if="editUserError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
              {{ editUserError }}
            </p>

            <div class="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                :disabled="editUserSaving"
              >
                {{ editUserSaving ? 'Saving…' : 'Save changes' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 transition hover:bg-ink-800"
                @click="closeEditUser"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
