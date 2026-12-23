<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import PaginationControls from '@/components/PaginationControls.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatDateTime } from '@/lib/account'
import { formatCedis } from '@/lib/format'

const router = useRouter()

const PAYOUT_NETWORKS = [
  { id: 'mtn', label: 'MTN' },
  { id: 'telecel', label: 'Telecel' },
  { id: 'airtel', label: 'AirtelTigo' },
]

const WITHDRAWAL_STATUS = {
  pending: { label: 'Pending', pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' },
  processing: { label: 'Processing', pillClass: 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40' },
  success: { label: 'Paid', pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' },
  failed: { label: 'Failed', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
  rejected: { label: 'Rejected', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
  cancelled: { label: 'Cancelled', pillClass: 'bg-dash-800 text-mist-300 ring-1 ring-dash-600' },
}

function withdrawalStatus(status) {
  return WITHDRAWAL_STATUS[status] ?? WITHDRAWAL_STATUS.pending
}

const loading = ref(true)
const loadError = ref('')
const actionError = ref('')
const actionSuccess = ref('')

const overview = ref(null)
const payout = reactive({ name: '', phone: '', network: 'mtn' })
const savingPayout = ref(false)

const withdrawAmount = ref('')
const requesting = ref(false)

const withdrawals = ref([])
const withdrawalPage = ref(1)
const withdrawalPagination = ref(null)
const cancellingId = ref(null)

const entries = ref([])
const entryPage = ref(1)
const entryPagination = ref(null)

const balance = computed(() => Number(overview.value?.wallet?.balancePesewas ?? 0))
const balanceNegative = computed(() => balance.value < 0)
const minWithdrawal = computed(() => Number(overview.value?.wallet?.minWithdrawalPesewas ?? 1000))
const payoutReady = computed(() => Boolean(overview.value?.profile?.ready))
const canRequest = computed(
  () => payoutReady.value && balance.value >= minWithdrawal.value && !balanceNegative.value,
)

async function handleAuth(error) {
  if (error.status === 401) {
    clearSession()
    await router.replace('/login')
    return true
  }
  return false
}

function fillPayout(profile) {
  payout.name = profile?.payoutName ?? ''
  payout.phone = profile?.payoutPhone ?? ''
  payout.network = profile?.payoutNetwork ?? 'mtn'
}

async function loadOverview() {
  const session = getSession()
  const result = await api.agentOverview(session.token)
  overview.value = result
  if (!savingPayout.value) fillPayout(result.profile)
}

async function loadWithdrawals(page = withdrawalPage.value) {
  const session = getSession()
  const result = await api.agentWithdrawals(session.token, page, 10)
  withdrawals.value = result.withdrawals ?? []
  withdrawalPagination.value = result.pagination ?? null
  withdrawalPage.value = result.pagination?.page ?? page
}

async function loadWallet(page = entryPage.value) {
  const session = getSession()
  const result = await api.agentWallet(session.token, page, 10)
  entries.value = result.entries ?? []
  entryPagination.value = result.pagination ?? null
  entryPage.value = result.pagination?.page ?? page
  if (overview.value && result.wallet) {
    overview.value = { ...overview.value, wallet: { ...overview.value.wallet, ...result.wallet } }
  }
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    await loadOverview()
    await Promise.all([loadWithdrawals(1), loadWallet(1)])
  } catch (error) {
    if (await handleAuth(error)) return
    loadError.value = error.message
  } finally {
    loading.value = false
  }
}

async function savePayout() {
  if (savingPayout.value) return
  actionError.value = ''
  actionSuccess.value = ''
  if (payout.name.trim().length < 2) {
    actionError.value = 'Enter the registered Mobile Money name.'
    return
  }
  if (!/^0\d{9}$/.test(payout.phone.replace(/\D/g, ''))) {
    actionError.value = 'Enter a valid mobile money number, for example 0241234567.'
    return
  }
  savingPayout.value = true
  try {
    const result = await api.agentUpdatePayout(getSession().token, {
      payout_name: payout.name.trim(),
      payout_phone: payout.phone.replace(/\D/g, ''),
      payout_network: payout.network,
    })
    if (overview.value) overview.value = { ...overview.value, profile: result.profile }
    fillPayout(result.profile)
    actionSuccess.value = 'Payout profile saved.'
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    savingPayout.value = false
  }
}

async function requestWithdrawal() {
  if (requesting.value) return
  actionError.value = ''
  actionSuccess.value = ''
  const amount = Math.round(Number(withdrawAmount.value) * 100)
  if (!Number.isFinite(amount) || amount < minWithdrawal.value) {
    actionError.value = `Enter at least ${formatCedis(minWithdrawal.value / 100)}.`
    return
  }
  if (amount > balance.value) {
    actionError.value = `You can withdraw up to ${formatCedis(balance.value / 100)}.`
    return
  }
  requesting.value = true
  try {
    const result = await api.agentRequestWithdrawal(getSession().token, { amount_pesewas: amount })
    withdrawAmount.value = ''
    actionSuccess.value = `Withdrawal ${result.withdrawal.requestRef} requested. Funds are held until an admin sends the transfer.`
    await Promise.all([loadOverview(), loadWithdrawals(1), loadWallet(1)])
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    requesting.value = false
  }
}

async function cancelWithdrawal(item) {
  if (cancellingId.value) return
  actionError.value = ''
  actionSuccess.value = ''
  cancellingId.value = item.id
  try {
    await api.agentCancelWithdrawal(getSession().token, item.id)
    actionSuccess.value = `Withdrawal ${item.requestRef} cancelled. Funds returned to your balance.`
    await Promise.all([loadOverview(), loadWithdrawals(withdrawalPage.value), loadWallet(1)])
  } catch (error) {
    if (await handleAuth(error)) return
    actionError.value = error.message
  } finally {
    cancellingId.value = null
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div v-if="loading" class="dash-card p-8 text-center text-sm text-mist-400" role="status">
      Loading your earnings…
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

    <template v-else-if="overview">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="dash-card p-5">
          <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Agent balance</p>
          <p class="num mt-2 font-display text-2xl font-bold" :class="balanceNegative ? 'text-red-300' : 'text-white'">
            {{ formatCedis(balance / 100) }}
          </p>
          <p class="mt-1 text-xs text-mist-400">
            {{ balanceNegative ? 'Negative balance: settle before withdrawing.' : 'Available to withdraw' }}
          </p>
        </div>
        <div class="dash-card p-5">
          <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Store sales</p>
          <p class="num mt-2 font-display text-2xl font-bold text-white">{{ overview.stats.orders_total }}</p>
          <p class="num mt-1 text-xs text-mist-400">{{ overview.stats.delivered_orders }} delivered</p>
        </div>
        <div class="dash-card p-5">
          <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Revenue</p>
          <p class="num mt-2 font-display text-2xl font-bold text-white">{{ formatCedis(overview.stats.revenue_pesewas / 100) }}</p>
          <p class="num mt-1 text-xs text-mist-400">Profit earned: {{ formatCedis(overview.stats.profit_pesewas / 100) }}</p>
        </div>
        <div class="dash-card p-5">
          <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Open withdrawals</p>
          <p class="num mt-2 font-display text-2xl font-bold text-white">{{ overview.withdrawals.openCount }}</p>
          <p class="num mt-1 text-xs text-mist-400">{{ formatCedis(overview.withdrawals.openPesewas / 100) }} held</p>
        </div>
      </div>

      <p v-if="actionError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
        {{ actionError }}
      </p>
      <p v-if="actionSuccess" class="rounded-xl border border-mint-400/40 bg-mint-400/10 px-4 py-3 text-sm text-mint-400" role="status">
        {{ actionSuccess }}
      </p>

      <div class="grid gap-4 lg:grid-cols-2">
        <section class="dash-card dash-card-bar p-5 sm:p-6">
          <h2 class="font-display text-lg font-bold text-white">Mobile Money payout profile</h2>
          <p class="mt-1 text-sm text-mist-400">
            The admin checks these details before sending your money. Keep them correct.
          </p>
          <form class="mt-4 space-y-3" novalidate @submit.prevent="savePayout">
            <div>
              <label for="payout-name" class="block text-sm font-medium text-mist-200">Registered name</label>
              <input
                id="payout-name"
                v-model="payout.name"
                type="text"
                maxlength="100"
                placeholder="Name on the Mobile Money account"
                class="field mt-1.5"
              />
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label for="payout-network" class="block text-sm font-medium text-mist-200">Network</label>
                <select id="payout-network" v-model="payout.network" class="field mt-1.5">
                  <option v-for="net in PAYOUT_NETWORKS" :key="net.id" :value="net.id">{{ net.label }}</option>
                </select>
              </div>
              <div>
                <label for="payout-phone" class="block text-sm font-medium text-mist-200">Mobile Money number</label>
                <input
                  id="payout-phone"
                  v-model="payout.phone"
                  type="tel"
                  inputmode="tel"
                  placeholder="0241234567"
                  class="field num mt-1.5"
                />
              </div>
            </div>
            <button
              type="submit"
              class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
              :disabled="savingPayout"
            >
              {{ savingPayout ? 'Saving…' : 'Save payout profile' }}
            </button>
          </form>
        </section>

        <section class="dash-card dash-card-bar p-5 sm:p-6">
          <h2 class="font-display text-lg font-bold text-white">Request withdrawal</h2>
          <p class="mt-1 text-sm text-mist-400">
            Minimum withdrawal is {{ formatCedis(minWithdrawal / 100) }}. The amount is held while an admin sends the transfer.
          </p>
          <form class="mt-4 space-y-3" novalidate @submit.prevent="requestWithdrawal">
            <div>
              <label for="withdraw-amount" class="block text-sm font-medium text-mist-200">Amount (GHS)</label>
              <input
                id="withdraw-amount"
                v-model="withdrawAmount"
                type="number"
                min="0"
                step="0.01"
                inputmode="decimal"
                placeholder="0.00"
                class="field num mt-1.5"
                :disabled="!canRequest"
              />
            </div>
            <p v-if="!payoutReady" class="rounded-xl border border-sun-500/50 bg-sun-400/10 px-3.5 py-3 text-sm text-sun-200">
              Save your payout profile first.
            </p>
            <p v-else-if="balanceNegative" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200">
              Your balance is below zero. Withdrawals are blocked until refund debits are settled.
            </p>
            <p v-else-if="balance < minWithdrawal" class="rounded-xl border border-dash-700 bg-dash-850 px-3.5 py-3 text-sm text-mist-300">
              You need at least {{ formatCedis(minWithdrawal / 100) }} to request a withdrawal.
            </p>
            <button
              type="submit"
              class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
              :disabled="!canRequest || requesting"
            >
              {{ requesting ? 'Requesting…' : 'Request withdrawal' }}
            </button>
          </form>
          <p class="mt-3 text-xs text-mist-500">
            Payout goes to {{ overview.profile.payoutName || 'your saved profile' }}
            {{ overview.profile.payoutPhone ? `· ${overview.profile.payoutPhone}` : '' }}
            {{ overview.profile.payoutNetwork ? `(${overview.profile.payoutNetwork.toUpperCase()})` : '' }}
          </p>
        </section>
      </div>

      <section class="dash-card overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-dash-700/70 px-5 py-4">
          <div>
            <h2 class="font-display text-lg font-bold text-white">Withdrawals</h2>
            <p class="mt-1 text-sm text-mist-400">Status follows Paystack: pending, processing, paid or failed.</p>
          </div>
        </div>

        <div v-if="withdrawals.length === 0" class="p-8 text-center text-sm text-mist-400">
          No withdrawals yet.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[820px] text-left text-sm">
            <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
              <tr>
                <th class="px-4 py-3 font-semibold">Reference</th>
                <th class="px-4 py-3 font-semibold">Amount</th>
                <th class="px-4 py-3 font-semibold">Status</th>
                <th class="px-4 py-3 font-semibold">Payout</th>
                <th class="px-4 py-3 font-semibold">Paystack status</th>
                <th class="px-4 py-3 font-semibold">Requested</th>
                <th class="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-dash-700/50">
              <tr v-for="item in withdrawals" :key="item.id" class="transition-colors hover:bg-dash-850/40">
                <td class="num px-4 py-3 font-semibold text-white">{{ item.requestRef }}</td>
                <td class="num px-4 py-3 text-mist-200">{{ formatCedis(item.amountPesewas / 100) }}</td>
                <td class="px-4 py-3">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap" :class="withdrawalStatus(item.status).pillClass">
                    {{ withdrawalStatus(item.status).label }}
                  </span>
                </td>
                <td class="px-4 py-3 text-xs text-mist-300">
                  {{ item.payoutName }}
                  <p class="num text-mist-500">{{ item.payoutPhone }} · {{ item.payoutNetworkLabel }}</p>
                </td>
                <td class="px-4 py-3 text-xs text-mist-300">
                  <p>{{ item.gatewayStatus || '—' }}</p>
                  <p v-if="item.failureReason" class="max-w-[220px] truncate text-red-300" :title="item.failureReason">{{ item.failureReason }}</p>
                </td>
                <td class="px-4 py-3 text-xs text-mist-400">{{ formatDateTime(item.createdAt) }}</td>
                <td class="px-4 py-3">
                  <button
                    v-if="item.canCancel"
                    type="button"
                    class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
                    :disabled="cancellingId === item.id"
                    @click="cancelWithdrawal(item)"
                  >
                    {{ cancellingId === item.id ? 'Cancelling…' : 'Cancel' }}
                  </button>
                  <span v-else class="text-xs text-mist-500">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="px-4 pb-4">
          <PaginationControls
            v-if="withdrawalPagination"
            :meta="withdrawalPagination"
            @change="(page) => loadWithdrawals(page)"
          />
        </div>
      </section>

      <section class="dash-card overflow-hidden">
        <div class="border-b border-dash-700/70 px-5 py-4">
          <h2 class="font-display text-lg font-bold text-white">Agent wallet ledger</h2>
          <p class="mt-1 text-sm text-mist-400">Profit credits, refund debits and withdrawal holds.</p>
        </div>
        <div v-if="entries.length === 0" class="p-8 text-center text-sm text-mist-400">
          No wallet activity yet.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
            <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
              <tr>
                <th class="px-4 py-3 font-semibold">Activity</th>
                <th class="px-4 py-3 font-semibold">Amount</th>
                <th class="px-4 py-3 font-semibold">Balance after</th>
                <th class="px-4 py-3 font-semibold">Reference</th>
                <th class="px-4 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-dash-700/50">
              <tr v-for="entry in entries" :key="entry.id" class="transition-colors hover:bg-dash-850/40">
                <td class="px-4 py-3">
                  <p class="font-medium text-mist-100">{{ entry.label }}</p>
                  <p class="text-xs text-mist-500">{{ entry.description }}</p>
                </td>
                <td class="num px-4 py-3 font-semibold" :class="entry.direction === 'credit' ? 'text-mint-400' : 'text-red-300'">
                  {{ entry.direction === 'credit' ? '+' : '-' }}{{ formatCedis(entry.amountPesewas / 100) }}
                </td>
                <td class="num px-4 py-3" :class="entry.balanceAfterPesewas < 0 ? 'text-red-300' : 'text-mist-200'">
                  {{ formatCedis(entry.balanceAfterPesewas / 100) }}
                </td>
                <td class="num px-4 py-3 text-xs text-mist-400">{{ entry.reference }}</td>
                <td class="px-4 py-3 text-xs text-mist-400">{{ formatDateTime(entry.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="px-4 pb-4">
          <PaginationControls
            v-if="entryPagination"
            :meta="entryPagination"
            @change="(page) => loadWallet(page)"
          />
        </div>
      </section>

      <p class="text-xs text-mist-500">
        Want to change your store or prices?
        <RouterLink :to="{ name: 'dashboard-agent-store' }" class="font-semibold text-sun-400 hover:text-sun-300">
          Open My store
        </RouterLink>
      </p>
    </template>
  </div>
</template>
