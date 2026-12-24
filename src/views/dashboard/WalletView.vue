<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PaginationControls from '@/components/PaginationControls.vue'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { PAYSTACK_FEE_PERCENT, paymentTotals } from '@/lib/fees'
import { formatDateTime, transactionStatusInfo } from '@/lib/account'
import { openPaystackPopup } from '@/lib/paystack'

const POLL_INTERVAL_MS = 3000
const POLL_LIMIT_MS = 60000

const router = useRouter()
const loading = ref(true)
const error = ref('')
const wallet = ref({ balance_pesewas: 0 })
const entries = ref([])
const page = ref(1)
const pagination = ref(null)
const amount = ref('')
const amountError = ref('')
const submitError = ref('')
const submitting = ref(false)
const topup = ref(null)
const modalClose = ref(null)
const presets = [10, 20, 50, 100]
let pollTimer = null
let pollStartedAt = 0
let popupHandle = null

const amountPesewas = computed(() => Math.round(Number(amount.value) * 100))
const topupTotals = computed(() => paymentTotals(amountPesewas.value / 100))

function stopPoll() {
  if (pollTimer) {
    window.clearTimeout(pollTimer)
    pollTimer = null
  }
}

function closePopup() {
  popupHandle?.cancel()
  popupHandle = null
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
    const result = await api.accountWallet(session.token, pageNumber, 10)
    wallet.value = result.wallet ?? { balance_pesewas: 0 }
    entries.value = result.entries ?? []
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

function choosePreset(value) {
  amount.value = String(value)
  amountError.value = ''
  submitError.value = ''
}

async function startTopup() {
  if (submitting.value) return
  amountError.value = ''
  submitError.value = ''
  if (!Number.isFinite(amountPesewas.value) || amountPesewas.value < 100) {
    amountError.value = 'Enter at least GHS 1.00.'
    return
  }
  if (amountPesewas.value > 10000000) {
    amountError.value = 'Maximum top-up is GHS 100,000.00.'
    return
  }

  submitting.value = true
  try {
    const result = await api.accountStartTopup(getSession().token, {
      amount_pesewas: amountPesewas.value,
    })
    wallet.value = result.wallet ?? wallet.value
    openTopup(result.topup)
  } catch (err) {
    if (err.status === 401) {
      clearSession()
      await router.replace('/login')
      return
    }
    submitError.value = err.message
  } finally {
    submitting.value = false
  }
}

function openTopup(topupData) {
  stopPoll()
  closePopup()
  topup.value = {
    data: topupData,
    phase: topupData.status === 'success' ? 'success' : topupData.accessCode ? 'prompt' : 'failed',
    secondsLeft: Math.ceil(POLL_LIMIT_MS / 1000),
    busy: '',
    notice: '',
    error: '',
  }
  nextTick(() => modalClose.value?.focus())
  if (topup.value.phase === 'prompt') startPrompt()
}

function startPrompt() {
  const current = topup.value
  if (!current || !current.data?.accessCode) return
  startPoll()
  try {
    popupHandle = openPaystackPopup(current.data.accessCode, {
      onSuccess() {
        handlePopupSuccess()
      },
      onCancel() {
        handlePopupCancel()
      },
      onError(err) {
        handlePopupError(err)
      },
    })
  } catch {
    stopPoll()
    current.phase = 'failed'
    current.error = 'Could not open the payment window. Please try again.'
  }
}

async function handlePopupSuccess() {
  const current = topup.value
  if (!current) return
  popupHandle = null
  stopPoll()
  current.phase = 'prompt'
  current.error = ''
  current.notice = 'Payment received. Adding money to your wallet…'

  try {
    const result = await api.accountVerifyTopup(getSession().token, current.data.reference)
    if (topup.value !== current) return
    applyResult(result)
    if (current.phase === 'prompt') {
      current.notice = 'Payment received. Waiting for confirmation…'
      startPoll()
    }
  } catch {
    if (topup.value !== current) return
    current.phase = 'delayed'
    current.error = ''
    current.notice = 'Payment received. We could not confirm it yet. Tap Verify payment to check again.'
  }
}

async function handlePopupCancel() {
  const current = topup.value
  if (!current) return
  popupHandle = null
  stopPoll()
  current.notice = ''
  current.error = ''
  try {
    const result = await api.accountTopup(getSession().token, current.data.reference)
    if (topup.value !== current) return
    applyResult(result)
  } catch {
    // The customer can try again.
  }
  if (topup.value !== current || current.phase === 'success') return
  current.phase = 'failed'
  current.error = 'Top-up was cancelled. No money was taken.'
}

function handlePopupError(err) {
  const current = topup.value
  if (!current) return
  popupHandle = null
  stopPoll()
  current.phase = 'failed'
  current.error = err?.message || 'Could not open the payment window. Please try again.'
}

function applyResult(result) {
  const current = topup.value
  if (!current) return
  current.data = result.topup
  if (result.wallet) wallet.value = result.wallet
  if (result.topup?.status === 'success') {
    stopPoll()
    closePopup()
    current.phase = 'success'
    current.notice = 'Wallet top-up completed.'
    load()
  } else if (['failed', 'abandoned', 'mismatch', 'reversed'].includes(result.topup?.status)) {
    stopPoll()
    closePopup()
    current.phase = 'failed'
    current.error = 'The top-up did not complete. You can try again.'
  }
}

function startPoll() {
  const current = topup.value
  if (!current) return
  stopPoll()
  pollStartedAt = Date.now()
  current.secondsLeft = Math.ceil(POLL_LIMIT_MS / 1000)

  const tick = async () => {
    pollTimer = null
    const active = topup.value
    if (!active || active.phase !== 'prompt' || active !== current) return

    const elapsed = Date.now() - pollStartedAt
    active.secondsLeft = Math.max(0, Math.ceil((POLL_LIMIT_MS - elapsed) / 1000))
    if (elapsed >= POLL_LIMIT_MS) {
      active.phase = 'delayed'
      return
    }

    try {
      const result = await api.accountTopup(getSession().token, active.data.reference)
      applyResult(result)
      if (!topup.value || topup.value.phase !== 'prompt') return
    } catch {
      // Keep polling until time runs out.
    }

    if (Date.now() - pollStartedAt >= POLL_LIMIT_MS) {
      if (topup.value?.phase === 'prompt') topup.value.phase = 'delayed'
      return
    }
    pollTimer = window.setTimeout(tick, POLL_INTERVAL_MS)
  }

  pollTimer = window.setTimeout(tick, POLL_INTERVAL_MS)
}

async function verifyTopup() {
  const current = topup.value
  if (!current || current.busy) return
  current.busy = 'verify'
  current.error = ''
  try {
    const result = await api.accountVerifyTopup(getSession().token, current.data.reference)
    applyResult(result)
    if (current.phase === 'delayed') {
      current.notice = 'Paystack has not confirmed this top-up yet. Check your phone and try again.'
    }
  } catch (err) {
    current.error = err.message
  } finally {
    if (topup.value === current) current.busy = ''
  }
}

async function refreshStatus() {
  const current = topup.value
  if (!current || current.busy) return
  current.busy = 'refresh'
  current.error = ''
  try {
    const result = await api.accountTopup(getSession().token, current.data.reference)
    applyResult(result)
  } catch (err) {
    current.error = err.message
  } finally {
    if (topup.value === current) current.busy = ''
  }
}

function closeTopup() {
  stopPoll()
  closePopup()
  topup.value = null
}

function retryTopup() {
  const currentAmount = topup.value?.data?.amount
  closeTopup()
  if (currentAmount) amount.value = String(currentAmount)
  startTopup()
}

function onKeydown(event) {
  if (event.key === 'Escape' && topup.value) closeTopup()
}

function goPage(nextPage) {
  load(nextPage)
}

onMounted(() => {
  load(1)
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  stopPoll()
  closePopup()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="space-y-6">
    <div v-if="loading" class="animate-pulse space-y-4" role="status" aria-label="Loading wallet">
      <div class="h-36 rounded-3xl bg-dash-900"></div>
      <div class="h-56 rounded-3xl bg-dash-900"></div>
      <span class="sr-only">Loading wallet…</span>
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

    <template v-else>
      <section class="dash-card dash-card-bar bg-linear-to-br from-[#17375f] via-[#12294a] to-[#0e2038] p-5 sm:p-6">
        <p class="text-xs font-semibold tracking-wider text-mist-400 uppercase">Wallet balance</p>
        <p class="num mt-2 font-display text-4xl font-bold text-mist-50">
          {{ formatCedis(wallet.balance_pesewas / 100) }}
        </p>
        <p class="mt-2 text-sm text-mist-300">
          Pay for bundles instantly from your wallet. Top up with Mobile Money.
        </p>
      </section>

      <section class="dash-card dash-card-bar p-5 sm:p-6">
        <h2 class="font-display text-lg font-bold text-mist-50">Top up wallet</h2>
        <p class="mt-1 text-sm text-mist-400">Choose an amount and approve the Mobile Money prompt.</p>

        <form class="mt-4 space-y-4" novalidate @submit.prevent="startTopup">
          <div class="flex flex-wrap gap-2" role="group" aria-label="Top-up amounts">
            <button
              v-for="preset in presets"
              :key="preset"
              type="button"
              class="rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors duration-150"
              :class="Number(amount) === preset ? 'border-sun-400 bg-sun-400/10 text-sun-300' : 'border-ink-600 bg-ink-950/40 text-mist-200 hover:border-ink-500'"
              @click="choosePreset(preset)"
            >
              GHS {{ preset }}
            </button>
          </div>

          <div class="max-w-xs">
            <label for="wallet-amount" class="block text-sm font-medium text-mist-200">Custom amount (GHS)</label>
            <input
              id="wallet-amount"
              v-model="amount"
              type="number"
              min="1"
              step="0.01"
              inputmode="decimal"
              placeholder="20.00"
              class="field num mt-1.5"
              :class="{ 'field-error': amountError }"
              :aria-invalid="Boolean(amountError)"
              aria-describedby="wallet-amount-error"
              @input="amountError = ''; submitError = ''"
            />
            <p v-if="amountError" id="wallet-amount-error" class="mt-1.5 text-sm text-red-300">
              {{ amountError }}
            </p>
            <p v-if="topupTotals.totalPesewas > 0" class="mt-2 text-xs text-mist-400">
              Paystack fee ({{ PAYSTACK_FEE_PERCENT }}%):
              <span class="num">{{ formatCedis(topupTotals.fee) }}</span>.
              Total to pay:
              <span class="num font-semibold text-sun-300">{{ formatCedis(topupTotals.total) }}</span>.
              <span class="num">{{ formatCedis(topupTotals.base) }}</span> goes into your wallet.
            </p>
          </div>

          <p v-if="submitError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
            {{ submitError }}
          </p>

          <button
            type="submit"
            class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
            :disabled="submitting"
          >
            {{ submitting ? 'Starting top-up…' : topupTotals.totalPesewas > 0 ? `Pay ${formatCedis(topupTotals.total)} with MoMo` : 'Top up with MoMo' }}
          </button>
        </form>
      </section>

      <section class="dash-card dash-card-bar p-5">
        <h2 class="font-display text-lg font-bold text-mist-50">Wallet activity</h2>
        <p v-if="entries.length === 0" class="mt-4 text-sm text-mist-400">No wallet activity yet.</p>
        <ul v-else class="mt-3 divide-y divide-dash-700/50">
          <li v-for="entry in entries" :key="entry.id" class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <p class="truncate text-sm font-medium text-mist-100">{{ entry.title }}</p>
              <p class="mt-0.5 truncate text-xs text-mist-400">{{ entry.description }} · {{ formatDateTime(entry.created_at) }}</p>
            </div>
            <div class="text-right">
              <p
                class="num text-sm font-semibold"
                :class="entry.direction === 'credit' ? 'text-mint-400' : 'text-mist-100'"
              >
                {{ entry.direction === 'credit' ? '+' : '-' }}{{ formatCedis(entry.amount) }}
              </p>
              <p class="mt-0.5 text-xs text-mist-400">
                {{ transactionStatusInfo(entry.status).label }}
                <template v-if="entry.balance_after_pesewas !== null && entry.balance_after_pesewas !== undefined">
                  · Balance {{ formatCedis(entry.balance_after_pesewas / 100) }}
                </template>
              </p>
            </div>
          </li>
        </ul>
      </section>

      <PaginationControls v-if="!loading && pagination" :meta="pagination" @change="goPage" />
    </template>

    <Teleport to="body">
      <div
        v-if="topup"
        class="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="closeTopup"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-topup-title"
          class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-ink-700 bg-ink-900 p-6 sm:p-7"
        >
          <div class="flex items-start justify-between gap-4">
            <span
              class="grid size-11 place-items-center rounded-xl"
              :class="{
                'bg-sun-400/15 text-sun-400': topup.phase === 'prompt' || topup.phase === 'delayed',
                'bg-mint-400/15 text-mint-400': topup.phase === 'success',
                'bg-red-400/15 text-red-300': topup.phase === 'failed',
              }"
            >
              <svg
                v-if="topup.phase === 'success'"
                viewBox="0 0 24 24"
                class="size-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              <svg
                v-else-if="topup.phase === 'prompt' || topup.phase === 'delayed'"
                class="size-5"
                :class="{ 'animate-spin': topup.phase === 'prompt' }"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M12 3a9 9 0 1 0 9 9" />
              </svg>
              <svg
                v-else
                viewBox="0 0 24 24"
                class="size-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </span>
            <button
              ref="modalClose"
              type="button"
              class="grid size-9 place-items-center rounded-lg text-mist-400 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
              aria-label="Close"
              @click="closeTopup"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <h2 id="wallet-topup-title" class="mt-4 font-display text-2xl font-bold text-mist-50">
            <template v-if="topup.phase === 'prompt'">Approve the top-up</template>
            <template v-else-if="topup.phase === 'success'">Wallet topped up</template>
            <template v-else-if="topup.phase === 'delayed'">Still waiting for payment</template>
            <template v-else>Top-up not completed</template>
          </h2>

          <div aria-live="polite" class="mt-1.5 space-y-2 text-sm text-mist-300">
            <template v-if="topup.phase === 'prompt'">
              <p>{{ topup.data.displayText || 'Complete your payment in the Paystack window.' }}</p>
              <p class="flex items-center gap-2 text-mist-400">
                <span class="size-2 animate-pulse rounded-full bg-sun-400" aria-hidden="true"></span>
                Waiting for confirmation… {{ topup.secondsLeft }}s
              </p>
            </template>
            <template v-else-if="topup.phase === 'success'">
              <p>{{ formatCedis(topup.data.amount) }} was added to your wallet.</p>
            </template>
            <template v-else-if="topup.phase === 'delayed'">
              <p>We did not get a confirmation in time. If you approved the prompt on your phone, check again below.</p>
            </template>
            <template v-else>
              <p>The top-up did not go through. No money was added.</p>
            </template>
          </div>

          <p v-if="topup.notice" class="mt-4 rounded-xl border border-ink-700 bg-ink-850 px-3.5 py-3 text-sm text-mist-300" role="status">
            {{ topup.notice }}
          </p>
          <p v-if="topup.error" class="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
            {{ topup.error }}
          </p>

          <dl class="mt-5 space-y-2.5 border-t border-ink-700 pt-4 text-sm">
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Reference</dt>
              <dd class="num text-right font-medium text-mist-100">{{ topup.data.reference }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Amount added</dt>
              <dd class="num text-right font-medium text-mist-100">{{ formatCedis(topup.data.amount) }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Paystack fee ({{ PAYSTACK_FEE_PERCENT }}%)</dt>
              <dd class="num text-right font-medium text-mist-100">{{ formatCedis(topup.data.fee ?? 0) }}</dd>
            </div>
            <div class="flex justify-between gap-4 border-t border-ink-700 pt-2">
              <dt class="font-medium text-mist-200">Total charged</dt>
              <dd class="num text-right font-display font-bold text-sun-400">{{ formatCedis(topup.data.total ?? topup.data.amount) }}</dd>
            </div>
          </dl>

          <div class="mt-5 flex flex-col gap-3 sm:flex-row">
            <template v-if="topup.phase === 'delayed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60"
                :disabled="Boolean(topup.busy)"
                @click="verifyTopup"
              >
                {{ topup.busy === 'verify' ? 'Verifying…' : 'Verify payment' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 hover:bg-ink-800 disabled:opacity-60"
                :disabled="Boolean(topup.busy)"
                @click="refreshStatus"
              >
                {{ topup.busy === 'refresh' ? 'Refreshing…' : 'Refresh' }}
              </button>
            </template>
            <template v-else-if="topup.phase === 'failed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300"
                @click="retryTopup"
              >
                Try again
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 hover:bg-ink-800"
                @click="closeTopup"
              >
                Close
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300"
                @click="closeTopup"
              >
                Done
              </button>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
