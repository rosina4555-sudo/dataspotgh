<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { copyText, shareFeedback, shareLink } from '@/lib/share'

const router = useRouter()

const NETWORK_LABELS = {
  mtn: 'MTN',
  'mtn-express': 'MTN Express',
  telecel: 'Telecel',
  airtel: 'AirtelTigo',
  mashup: 'MashUp',
  afa: 'AFA',
}

const loading = ref(true)
const loadError = ref('')
const savingStore = ref(false)
const actionError = ref('')
const actionSuccess = ref('')
const savingBundleId = ref('')

const store = reactive({
  exists: false,
  id: null,
  name: '',
  slug: '',
  description: '',
  status: 'active',
  suspendedReason: null,
})

const bundles = ref([])
const edits = reactive({})

const grouped = computed(() => {
  const out = []
  for (const item of bundles.value) {
    let group = out.find((entry) => entry.network === item.network)
    if (!group) {
      group = { network: item.network, label: NETWORK_LABELS[item.network] ?? item.network, items: [] }
      out.push(group)
    }
    group.items.push(item)
  }
  return out
})

const listedCount = computed(() => bundles.value.filter((item) => edits[item.bundleId]?.listed).length)
const storeUrl = computed(() => (store.slug ? `/store/${store.slug}` : ''))
const fullStoreUrl = computed(() => (storeUrl.value ? `${window.location.origin}${storeUrl.value}` : ''))
const isSuspended = computed(() => store.status === 'suspended')
const shareNotice = ref('')
const sharing = ref(false)
let shareTimer = null

function setShareNotice(message) {
  shareNotice.value = message
  if (shareTimer) clearTimeout(shareTimer)
  if (message) {
    shareTimer = setTimeout(() => {
      shareNotice.value = ''
    }, 3000)
  }
}

async function copyStoreLink() {
  if (!fullStoreUrl.value || sharing.value) return
  sharing.value = true
  const ok = await copyText(fullStoreUrl.value)
  setShareNotice(ok ? 'Store link copied.' : 'Could not copy the link.')
  sharing.value = false
}

async function shareStoreLink() {
  if (!fullStoreUrl.value || sharing.value) return
  sharing.value = true
  const result = await shareLink({
    title: store.name || 'DataSpot GH store',
    text: `Buy data bundles from ${store.name || 'my store'} on DataSpot GH.`,
    url: fullStoreUrl.value,
  })
  setShareNotice(shareFeedback(result))
  sharing.value = false
}

function profitPesewas(item) {
  const edit = edits[item.bundleId]
  const price = Number(edit?.price)
  if (!Number.isFinite(price)) return null
  return Math.round(price * 100) - item.basePricePesewas
}

async function handleAuth(error) {
  if (error.status === 401) {
    clearSession()
    await router.replace('/login')
    return true
  }
  return false
}

function fillStore(row) {
  store.exists = Boolean(row)
  store.id = row?.id ?? null
  store.name = row?.name ?? ''
  store.slug = row?.slug ?? ''
  store.description = row?.description ?? ''
  store.status = row?.status ?? 'active'
  store.suspendedReason = row?.suspendedReason ?? null
}

function populateBundles(rows) {
  bundles.value = rows
  for (const item of rows) {
    edits[item.bundleId] = {
      price: item.listed && item.pricePesewas !== null
        ? (item.pricePesewas / 100).toFixed(2)
        : (item.basePricePesewas / 100).toFixed(2),
      listed: Boolean(item.listed),
    }
  }
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const session = getSession()
    const [storeResult, bundleResult] = await Promise.all([
      api.agentStore(session.token),
      api.agentStoreBundles(session.token),
    ])
    fillStore(storeResult.store)
    populateBundles(bundleResult.bundles ?? [])
  } catch (error) {
    if (await handleAuth(error)) return
    loadError.value = error.message
  } finally {
    loading.value = false
  }
}

async function saveStore() {
  if (savingStore.value) return
  actionError.value = ''
  actionSuccess.value = ''
  if (store.name.trim().length < 2) {
    actionError.value = 'Enter a store name between 2 and 100 characters.'
    return
  }
  const wasExisting = store.exists
  savingStore.value = true
  try {
    const result = await api.agentSaveStore(getSession().token, {
      name: store.name.trim(),
      slug: store.slug.trim().toLowerCase(),
      description: store.description.trim(),
      status: store.status,
    })
    fillStore(result.store)
    actionSuccess.value = wasExisting ? 'Store saved.' : 'Store created.'
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    savingStore.value = false
  }
}

async function setStoreStatus(status) {
  if (savingStore.value || isSuspended.value) return
  actionError.value = ''
  actionSuccess.value = ''
  savingStore.value = true
  try {
    const result = await api.agentSaveStore(getSession().token, {
      name: store.name.trim(),
      slug: store.slug.trim().toLowerCase(),
      description: store.description.trim(),
      status,
    })
    fillStore(result.store)
    actionSuccess.value = status === 'active' ? 'Store is open.' : 'Store is closed. Customers cannot buy right now.'
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    savingStore.value = false
  }
}

async function saveBundle(item) {
  if (savingBundleId.value) return
  actionError.value = ''
  actionSuccess.value = ''
  const edit = edits[item.bundleId]
  const pesewas = Math.round(Number(edit?.price) * 100)
  if (!Number.isFinite(pesewas) || pesewas < 100) {
    actionError.value = `${NETWORK_LABELS[item.network] ?? item.network} ${item.size}: enter a valid price.`
    return
  }
  if (pesewas < item.basePricePesewas) {
    actionError.value = `${NETWORK_LABELS[item.network] ?? item.network} ${item.size} must cost at least ${formatCedis(item.basePricePesewas / 100)}.`
    return
  }
  savingBundleId.value = item.bundleId
  try {
    await api.agentSaveStoreBundle(getSession().token, {
      bundle_id: item.bundleId,
      price_pesewas: pesewas,
      active: true,
    })
    edit.listed = true
    edit.price = (pesewas / 100).toFixed(2)
    actionSuccess.value = `${NETWORK_LABELS[item.network] ?? item.network} ${item.size} saved at ${formatCedis(pesewas / 100)}.`
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    savingBundleId.value = ''
  }
}

async function removeBundle(item) {
  if (savingBundleId.value) return
  actionError.value = ''
  actionSuccess.value = ''
  savingBundleId.value = item.bundleId
  try {
    await api.agentRemoveStoreBundle(getSession().token, item.bundleId)
    const edit = edits[item.bundleId]
    if (edit) {
      edit.listed = false
      edit.price = (item.basePricePesewas / 100).toFixed(2)
    }
    actionSuccess.value = `${NETWORK_LABELS[item.network] ?? item.network} ${item.size} removed from your store.`
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    savingBundleId.value = ''
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div v-if="loading" class="dash-card p-8 text-center text-sm text-mist-400" role="status">
      Loading your store…
    </div>

    <div v-else-if="loadError" class="dash-card p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ loadError }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
        @click="load"
      >
        Try again
      </button>
    </div>

    <template v-else>
      <div
        v-if="isSuspended"
        class="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        role="alert"
      >
        Your store is suspended by an admin{{ store.suspendedReason ? `: ${store.suspendedReason}` : '.' }}
      </div>
      <p v-if="actionError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
        {{ actionError }}
      </p>
      <p v-if="actionSuccess" class="rounded-xl border border-mint-400/40 bg-mint-400/10 px-4 py-3 text-sm text-mint-400" role="status">
        {{ actionSuccess }}
      </p>

      <section class="dash-card dash-card-bar p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p class="text-[11px] font-semibold tracking-[0.16em] text-sun-400 uppercase">Storefront</p>
            <h2 class="mt-1 font-display text-lg font-bold text-white">
              {{ store.exists ? 'Store settings' : 'Create your store' }}
            </h2>
            <p class="mt-1 text-sm text-mist-400">
              Customers open your store link and buy as guests with Mobile Money.
            </p>
          </div>
          <div v-if="store.exists" class="flex flex-wrap items-center gap-2">
            <a
              v-if="storeUrl"
              :href="storeUrl"
              target="_blank"
              rel="noopener"
              class="rounded-xl border border-dash-600 px-3.5 py-2 text-xs font-semibold text-mist-200 transition hover:bg-dash-800"
            >
              Open store link
            </a>
            <button
              v-if="fullStoreUrl"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border border-dash-600 px-3.5 py-2 text-xs font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
              :disabled="sharing"
              @click="copyStoreLink"
            >
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
                <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
              </svg>
              Copy link
            </button>
            <button
              v-if="fullStoreUrl"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl bg-sun-400 px-3.5 py-2 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
              :disabled="sharing"
              @click="shareStoreLink"
            >
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              Share store
            </button>
            <span
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="{
                'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40': store.status === 'active',
                'bg-dash-800 text-mist-300 ring-1 ring-dash-600': store.status === 'inactive',
                'bg-red-400/15 text-red-300 ring-1 ring-red-400/40': store.status === 'suspended',
              }"
            >
              {{ store.status }}
            </span>
          </div>
        </div>
        <p v-if="shareNotice" class="mt-3 text-xs font-medium text-mint-400" role="status">{{ shareNotice }}</p>

        <form class="mt-5 grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="saveStore">
          <div>
            <label for="store-name" class="block text-sm font-medium text-mist-200">Store name</label>
            <input
              id="store-name"
              v-model="store.name"
              type="text"
              maxlength="100"
              placeholder="e.g. Ama Data Hub"
              class="field mt-1.5"
            />
          </div>
          <div>
            <label for="store-slug" class="block text-sm font-medium text-mist-200">Store link</label>
            <div class="mt-1.5 flex items-center overflow-hidden rounded-xl border border-ink-700 bg-ink-950/50 focus-within:border-sun-400">
              <span class="hidden shrink-0 px-3 text-xs text-mist-500 sm:block">/store/</span>
              <input
                id="store-slug"
                v-model="store.slug"
                type="text"
                maxlength="40"
                placeholder="auto from store name"
                class="w-full bg-transparent px-3 py-3 text-sm text-mist-100 outline-none sm:pl-0"
              />
            </div>
            <p class="mt-1 text-xs text-mist-500">Letters, numbers and dashes only. Leave empty to generate from the name.</p>
          </div>
          <div class="sm:col-span-2">
            <label for="store-description" class="block text-sm font-medium text-mist-200">Short description</label>
            <input
              id="store-description"
              v-model="store.description"
              type="text"
              maxlength="255"
              placeholder="Fast data bundles at fair prices"
              class="field mt-1.5"
            />
          </div>
          <div class="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button
              type="submit"
              class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
              :disabled="savingStore || isSuspended"
            >
              {{ savingStore ? 'Saving…' : store.exists ? 'Save store' : 'Create store' }}
            </button>
            <template v-if="store.exists && !isSuspended">
              <button
                v-if="store.status !== 'active'"
                type="button"
                class="rounded-xl border border-mint-400/40 px-4 py-2.5 text-sm font-semibold text-mint-400 transition hover:bg-mint-400/10 disabled:opacity-60"
                :disabled="savingStore"
                @click="setStoreStatus('active')"
              >
                Open store
              </button>
              <button
                v-if="store.status === 'active'"
                type="button"
                class="rounded-xl border border-dash-600 px-4 py-2.5 text-sm font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
                :disabled="savingStore"
                @click="setStoreStatus('inactive')"
              >
                Close store
              </button>
            </template>
          </div>
        </form>
      </section>

      <section class="dash-card overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-dash-700/70 px-5 py-4">
          <div>
            <h2 class="font-display text-lg font-bold text-white">Store packages & prices</h2>
            <p class="mt-1 text-sm text-mist-400">
              Pick the bundles your store sells. Your price must be at least the agent base price shown. Profit is your price minus the agent base price.
            </p>
          </div>
          <span class="rounded-full border border-dash-700 bg-dash-900 px-3 py-1.5 text-xs font-semibold text-mist-200">
            {{ listedCount }} listed
          </span>
        </div>

        <div v-if="!store.exists" class="p-8 text-center text-sm text-mist-400">
          Create your store first, then add bundles here.
        </div>

        <div v-else class="divide-y divide-dash-700/50">
          <div v-for="group in grouped" :key="group.network" class="px-4 py-4 sm:px-5">
            <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">{{ group.label }}</p>
            <div class="mt-3 overflow-x-auto">
              <table class="w-full min-w-[720px] text-left text-sm">
                <thead class="text-[11px] uppercase tracking-wider text-mist-500">
                  <tr>
                    <th class="px-2 py-2 font-semibold">Bundle</th>
                    <th class="px-2 py-2 font-semibold">Validity</th>
                    <th class="px-2 py-2 font-semibold">Agent base price</th>
                    <th class="px-2 py-2 font-semibold">Your price (GHS)</th>
                    <th class="px-2 py-2 font-semibold">Profit</th>
                    <th class="px-2 py-2 font-semibold">Status</th>
                    <th class="px-2 py-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/40">
                  <tr v-for="item in group.items" :key="item.bundleId">
                    <td class="px-2 py-2.5 font-semibold text-white">{{ item.size }}</td>
                    <td class="px-2 py-2.5 text-mist-300">{{ item.validity }}</td>
                    <td class="num px-2 py-2.5 text-mist-200">{{ formatCedis(item.basePrice) }}</td>
                    <td class="px-2 py-2.5">
                      <input
                        v-model="edits[item.bundleId].price"
                        type="number"
                        min="0"
                        step="0.01"
                        inputmode="decimal"
                        class="field num w-28 px-3 py-2"
                        :aria-label="`Price for ${group.label} ${item.size}`"
                      />
                    </td>
                    <td class="num px-2 py-2.5" :class="profitPesewas(item) !== null && profitPesewas(item) < 0 ? 'text-red-300' : 'text-mint-400'">
                      <template v-if="profitPesewas(item) !== null">{{ formatCedis(profitPesewas(item) / 100) }}</template>
                      <template v-else>—</template>
                    </td>
                    <td class="px-2 py-2.5">
                      <span
                        class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                        :class="edits[item.bundleId].listed
                          ? 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40'
                          : 'bg-dash-800 text-mist-400 ring-1 ring-dash-600'"
                      >
                        {{ edits[item.bundleId].listed ? 'Listed' : 'Not listed' }}
                      </span>
                    </td>
                    <td class="px-2 py-2.5">
                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                          :disabled="savingBundleId === item.bundleId"
                          @click="saveBundle(item)"
                        >
                          {{ savingBundleId === item.bundleId ? 'Saving…' : edits[item.bundleId].listed ? 'Update' : 'Add' }}
                        </button>
                        <button
                          v-if="edits[item.bundleId].listed"
                          type="button"
                          class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-300 transition hover:bg-dash-800 disabled:opacity-60"
                          :disabled="savingBundleId === item.bundleId"
                          @click="removeBundle(item)"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <p class="text-xs text-mist-500">
        Need to change your payout details or request a withdrawal?
        <RouterLink :to="{ name: 'dashboard-agent-earnings' }" class="font-semibold text-sun-400 hover:text-sun-300">
          Go to Earnings
        </RouterLink>
      </p>
    </template>
  </div>
</template>
