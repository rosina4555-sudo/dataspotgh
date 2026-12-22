<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { api } from '@/lib/api'

const TOKEN_KEY = 'dataspotgh_admin_token'

const token = ref(sessionStorage.getItem(TOKEN_KEY) || '')
const password = ref('')
const loading = ref(false)
const authError = ref('')
const actionError = ref('')
const actionSuccess = ref('')
const activeTab = ref('bundles')
const data = ref(null)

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

async function login() {
  authError.value = ''
  loading.value = true
  try {
    const result = await api.adminLogin(password.value)
    token.value = result.token
    sessionStorage.setItem(TOKEN_KEY, result.token)
    password.value = ''
    await load()
  } catch (error) {
    authError.value = error.message
  } finally {
    loading.value = false
  }
}

function signOut() {
  sessionStorage.removeItem(TOKEN_KEY)
  token.value = ''
  data.value = null
}

async function load() {
  if (!token.value) return
  loading.value = true
  actionError.value = ''
  try {
    data.value = await api.adminOverview(token.value)
    for (const bundle of data.value.bundles) {
      edits[bundle.id] = {
        price: (bundle.price_pesewas / 100).toFixed(2),
        active: bundle.active,
      }
      mapEdits[bundle.id] = bundle.provider_package_id ?? ''
    }
  } catch (error) {
    if (error.status === 401) {
      signOut()
      authError.value = 'Your admin session expired. Sign in again.'
    } else {
      actionError.value = error.message
    }
  } finally {
    loading.value = false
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
    await api.adminUpdateBundle(token.value, bundle.id, {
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
    await api.adminMapBundle(token.value, bundle.id, packageId)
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
    await api.adminRetryOrder(token.value, ref)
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
  <main class="page-wrap min-h-[70vh] py-10 md:py-14">
    <section v-if="!token" class="mx-auto max-w-md rounded-2xl border border-ink-700 bg-ink-900/70 p-7">
      <h1 class="font-display text-2xl font-bold text-mist-50">Admin sign in</h1>
      <p class="mt-2 text-sm text-mist-400">Manage provider pricing, sellability and fulfilment.</p>

      <form class="mt-6 space-y-4" @submit.prevent="login">
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-mist-200">Admin password</span>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            class="w-full rounded-xl border border-ink-600 bg-ink-950 px-4 py-3 text-sm text-mist-50 placeholder:text-mist-500 focus:border-sun-400"
            placeholder="Enter admin password"
          />
        </label>
        <p v-if="authError" class="text-sm text-red-300" role="alert">{{ authError }}</p>
        <button
          type="submit"
          :disabled="loading"
          class="w-full rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
        >
          {{ loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>
    </section>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-3xl font-bold text-mist-50">Operations console</h1>
          <p class="mt-1 text-sm text-mist-400">
            Provider wallet, catalogue pricing and fulfilment health
            <span v-if="data?.tenant"> · {{ data.tenant.name }}</span>
          </p>
        </div>
        <button
          type="button"
          class="rounded-xl border border-ink-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-ink-800"
          @click="signOut"
        >
          Sign out
        </button>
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
      <p v-if="actionError" class="mt-4 text-sm text-red-300" role="alert">{{ actionError }}</p>
      <p v-if="actionSuccess" class="mt-4 text-sm text-mint-400" role="status">{{ actionSuccess }}</p>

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

      <div v-if="data" class="mt-8 flex gap-2 border-b border-ink-700 pb-3">
        <button
          v-for="tab in [
            { id: 'bundles', label: 'Bundles & pricing' },
            { id: 'orders', label: 'Orders' },
            { id: 'packages', label: 'Provider packages' },
          ]"
          :key="tab.id"
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-semibold transition"
          :class="activeTab === tab.id ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:bg-ink-800'"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="data && activeTab === 'bundles'" class="mt-6 overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/50">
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
    </template>
  </main>
</template>
