<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { formatPhone, isValidPhone, limitPhone, normalizePhone, phoneErrorMessage } from '@/lib/orders'
import { NETWORK_FULL_NAMES, NETWORK_LABELS, orderDisplayInfo } from '@/lib/account'
import { networks as networkConfigs } from '@/data/bundles'
import BundleTypeTabs from '@/components/BundleTypeTabs.vue'
import { openPaystackPopup } from '@/lib/paystack'

const POLL_INTERVAL_MS = 3000
const POLL_LIMIT_MS = 60000
const CONFIRMED_STATUSES = ['paid', 'processing', 'delivered']
const FAILED_PAYMENT_STATUSES = ['failed', 'abandoned', 'mismatch']

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const bundles = ref([])
const afaOffer = ref(null)
const wallet = ref({ balance_pesewas: 0 })
const activeCategory = ref('normal')
const activeNetwork = ref('mtn')
const selectedId = ref(null)
const form = reactive({ phone: '' })
const phoneError = ref('')
const paymentMethod = ref('momo')
const submitting = ref(false)
const submitError = ref('')

const checkout = ref(null)
const modalClose = ref(null)
let pollTimer = null
let pollStartedAt = 0
let popupHandle = null

const networkMap = Object.fromEntries(networkConfigs.map((network) => [network.id, network]))
const isExpressNetwork = (id) => String(id).endsWith('-express')

const availableNetworks = computed(() =>
  networkConfigs.filter((network) => {
    const categoryMatch = activeCategory.value === 'express' ? isExpressNetwork(network.id) : !isExpressNetwork(network.id)
    if (!categoryMatch) return false
    return network.id === 'afa'
      ? Boolean(afaOffer.value?.available)
      : bundles.value.some((bundle) => bundle.network === network.id)
  }),
)
const isAfa = computed(() => activeNetwork.value === 'afa')
const afaForm = reactive({
  full_name: '',
  phone_number: '',
  ghana_card_number: '',
  date_of_birth: '',
  location: '',
  region: '',
})
const afaError = ref('')
const afaRegions = computed(() => afaOffer.value?.regions ?? [])
const activePricePesewas = computed(() =>
  isAfa.value ? Number(afaOffer.value?.pricePesewas ?? 0) : Number(selectedBundle.value?.pricePesewas ?? 0),
)

const activeNetworkConfig = computed(
  () => networkMap[activeNetwork.value] ?? networkConfigs[0],
)

const visibleBundles = computed(() =>
  bundles.value.filter((bundle) =>
    bundle.network === activeNetwork.value
    && (activeCategory.value === 'express' ? isExpressNetwork(bundle.network) : !isExpressNetwork(bundle.network)),
  ),
)

const selectedBundle = computed(
  () => bundles.value.find((bundle) => bundle.id === selectedId.value) ?? null,
)

const canPayWithWallet = computed(() => {
  if (isAfa.value) {
    return Boolean(afaOffer.value?.available) && wallet.value.balance_pesewas >= activePricePesewas.value
  }
  if (!selectedBundle.value) return false
  return wallet.value.balance_pesewas >= selectedBundle.value.pricePesewas
})

function selectNetwork(code) {
  if (activeNetwork.value === code) return
  activeNetwork.value = code
  selectedId.value = null
  submitError.value = ''
}

function selectCategory(category) {
  if (activeCategory.value === category) return
  activeCategory.value = category
  selectedId.value = null
  submitError.value = ''
  activeNetwork.value = availableNetworks.value[0]?.id ?? ''
}

function selectBundle(bundle) {
  selectedId.value = selectedId.value === bundle.id ? null : bundle.id
  submitError.value = ''
  paymentMethod.value = 'momo'
  nextTick(() => {
    if (!selectedBundle.value) return
    document.getElementById('account-buy-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    document.getElementById('account-buy-phone')?.focus({ preventScroll: true })
  })
}

async function load() {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  loading.value = true
  error.value = ''
  try {
    const [bundleResult, walletResult] = await Promise.all([
      api.bundles(),
      api.accountWallet(session.token),
    ])
    bundles.value = bundleResult.bundles ?? []
    afaOffer.value = bundleResult.afa ?? null
    wallet.value = walletResult.wallet ?? { balance_pesewas: 0 }
    if (!form.phone) form.phone = session.user?.phone ?? ''
    const requested = String(route.query.network ?? '').toLowerCase()
    if (requested && isExpressNetwork(requested)) {
      activeCategory.value = 'express'
    }
    if (requested && availableNetworks.value.some((network) => network.id === requested)) {
      activeNetwork.value = requested
      selectedId.value = null
    } else if (!availableNetworks.value.some((network) => network.id === activeNetwork.value)) {
      activeNetwork.value = availableNetworks.value[0]?.id ?? ''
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

function isConfirmed(order) {
  return CONFIRMED_STATUSES.includes(order?.status)
}

function isFailedPayment(payment) {
  return FAILED_PAYMENT_STATUSES.includes(payment?.status)
}

async function submitOrder() {
  if (submitting.value) return
  phoneError.value = ''
  submitError.value = ''

  if (isAfa.value) {
    afaError.value = ''
    if (!afaForm.full_name.trim() || !afaForm.phone_number.trim() || !afaForm.ghana_card_number.trim() || !afaForm.date_of_birth || !afaForm.location.trim() || !afaForm.region) {
      afaError.value = 'Fill all AFA registration fields.'
      return
    }
    if (!isValidPhone(afaForm.phone_number)) {
      afaError.value = 'Enter a valid 10-digit phone number, for example 024 000 0000.'
      return
    }
    if (paymentMethod.value === 'wallet' && !canPayWithWallet.value) {
      afaError.value = 'Not enough wallet balance. Top up your wallet or pay with Mobile Money.'
      return
    }
    submitting.value = true
    try {
      const result = await api.accountCreateOrder(getSession().token, {
        full_name: afaForm.full_name.trim(),
        phone_number: normalizePhone(afaForm.phone_number),
        phone: normalizePhone(afaForm.phone_number),
        ghana_card_number: afaForm.ghana_card_number.trim(),
        date_of_birth: afaForm.date_of_birth,
        location: afaForm.location.trim(),
        region: afaForm.region,
        network: 'afa',
        bundle_id: 'afa',
        payment_method: paymentMethod.value === 'wallet' ? 'wallet' : 'momo',
      })
      if (result.wallet) {
        wallet.value = { ...wallet.value, balance_pesewas: result.wallet.balance_pesewas ?? result.wallet.balance_pesewas }
      }
      openCheckout(result)
    } catch (err) {
      if (err.status === 401) {
        clearSession()
        await router.replace('/login')
        return
      }
      afaError.value = err.message
    } finally {
      submitting.value = false
    }
    return
  }

  if (!selectedBundle.value) return

  phoneError.value = phoneErrorMessage(form.phone, activeNetwork.value)
  if (phoneError.value) return
  if (paymentMethod.value === 'wallet' && !canPayWithWallet.value) {
    submitError.value = 'Not enough wallet balance. Top up your wallet or pay with Mobile Money.'
    return
  }

  submitting.value = true
  try {
    const result = await api.accountCreateOrder(getSession().token, {
      phone: normalizePhone(form.phone),
      network: activeNetwork.value,
      bundle_id: selectedBundle.value.id,
      payment_method: paymentMethod.value === 'wallet' ? 'wallet' : 'momo',
    })
    if (result.wallet) {
      wallet.value = { ...wallet.value, ...result.wallet }
    }
    openCheckout(result)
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

function openCheckout(result) {
  stopPoll()
  closePopup()
  const phase = isConfirmed(result.order)
    ? 'paid'
    : result.payment?.accessCode
      ? 'prompt'
      : 'failed'
  checkout.value = {
    order: result.order,
    payment: result.payment,
    phase,
    secondsLeft: Math.ceil(POLL_LIMIT_MS / 1000),
    busy: '',
    notice:
      result.order?.paymentMethod === 'wallet' && phase === 'paid'
        ? 'Paid from your wallet. Your bundle is on its way.'
        : '',
    error: '',
  }
  nextTick(() => modalClose.value?.focus())
  if (phase === 'prompt') startPrompt()
}

function startPrompt() {
  const current = checkout.value
  if (!current || !current.payment?.accessCode) return
  startPoll()
  try {
    popupHandle = openPaystackPopup(current.payment.accessCode, {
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
  const current = checkout.value
  if (!current) return
  popupHandle = null
  stopPoll()
  current.phase = 'prompt'
  current.error = ''
  current.notice = 'Payment received. Confirming your order…'

  try {
    const result = await api.verify(current.order.ref)
    if (checkout.value !== current) return
    applyResult(result)
    if (current.phase === 'prompt') {
      current.notice = 'Payment received. Waiting for Paystack to confirm…'
      startPoll()
    }
  } catch {
    if (checkout.value !== current) return
    current.phase = 'delayed'
    current.error = ''
    current.notice = 'Payment received. We could not confirm it yet. Tap Verify transaction to check again.'
  }
}

async function handlePopupCancel() {
  const current = checkout.value
  if (!current) return
  popupHandle = null
  stopPoll()
  current.notice = ''
  current.error = ''
  try {
    const result = await api.order(current.order.ref)
    if (checkout.value !== current) return
    applyResult(result)
  } catch {
    // The customer can retry payment.
  }
  if (checkout.value !== current || current.phase === 'paid') return
  current.phase = 'failed'
  current.error = 'Payment was cancelled. No money was taken. You can try again below.'
}

function handlePopupError(err) {
  const current = checkout.value
  if (!current) return
  popupHandle = null
  stopPoll()
  current.phase = 'failed'
  current.error = err?.message || 'Could not open the payment window. Please try again.'
}

function applyResult(result) {
  const current = checkout.value
  if (!current) return
  current.order = result.order
  current.payment = result.payment
  if (isConfirmed(result.order)) {
    stopPoll()
    closePopup()
    current.phase = 'paid'
  } else if (isFailedPayment(result.payment)) {
    stopPoll()
    closePopup()
    current.phase = 'failed'
  }
}

function startPoll() {
  const current = checkout.value
  if (!current) return
  stopPoll()
  pollStartedAt = Date.now()
  current.secondsLeft = Math.ceil(POLL_LIMIT_MS / 1000)

  const tick = async () => {
    pollTimer = null
    const active = checkout.value
    if (!active || active.phase !== 'prompt' || active !== current) return

    const elapsed = Date.now() - pollStartedAt
    active.secondsLeft = Math.max(0, Math.ceil((POLL_LIMIT_MS - elapsed) / 1000))
    if (elapsed >= POLL_LIMIT_MS) {
      active.phase = 'delayed'
      return
    }

    try {
      const result = await api.order(active.order.ref)
      applyResult(result)
      if (!checkout.value || checkout.value.phase !== 'prompt') return
    } catch {
      // Keep polling until the time runs out.
    }

    if (Date.now() - pollStartedAt >= POLL_LIMIT_MS) {
      if (checkout.value?.phase === 'prompt') checkout.value.phase = 'delayed'
      return
    }
    pollTimer = window.setTimeout(tick, POLL_INTERVAL_MS)
  }

  pollTimer = window.setTimeout(tick, POLL_INTERVAL_MS)
}

async function refreshStatus() {
  const current = checkout.value
  if (!current || current.busy) return
  current.busy = 'refresh'
  current.error = ''
  try {
    const result = await api.order(current.order.ref)
    applyResult(result)
    if (current.phase === 'delayed') {
      current.notice = 'Payment is not confirmed yet. If you approved the prompt, wait a moment and try again.'
    }
  } catch (err) {
    current.error = err.message
  } finally {
    if (checkout.value === current) current.busy = ''
  }
}

async function verifyTransaction() {
  const current = checkout.value
  if (!current || current.busy) return
  current.busy = 'verify'
  current.error = ''
  try {
    const result = await api.verify(current.order.ref)
    applyResult(result)
    if (current.phase === 'delayed') {
      current.notice = 'Paystack has not confirmed this payment yet. Check your phone for the prompt and try again.'
    }
  } catch (err) {
    current.error = err.message
  } finally {
    if (checkout.value === current) current.busy = ''
  }
}

async function retryPayment() {
  const current = checkout.value
  if (!current || current.busy) return
  current.busy = 'retry'
  current.error = ''
  current.notice = ''
  try {
    const result = await api.pay(current.order.ref)
    current.order = result.order
    current.payment = result.payment
    current.phase = isConfirmed(result.order)
      ? 'paid'
      : result.payment?.accessCode
        ? 'prompt'
        : 'failed'
    if (checkout.value !== current) return
    if (current.phase === 'prompt') startPrompt()
  } catch (err) {
    current.error = err.message
  } finally {
    if (checkout.value === current) current.busy = ''
  }
}

function closeCheckout() {
  stopPoll()
  closePopup()
  checkout.value = null
}

function finishCheckout() {
  closeCheckout()
  load()
}

function onKeydown(event) {
  if (event.key === 'Escape' && checkout.value) closeCheckout()
}

onMounted(() => {
  load()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  stopPoll()
  closePopup()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div>
    <div v-if="loading" class="animate-pulse space-y-6" role="status" aria-label="Loading bundles">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div v-for="n in 4" :key="n" class="h-20 rounded-3xl bg-dash-900"></div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 6" :key="n" class="h-36 rounded-3xl bg-dash-900"></div>
      </div>
      <span class="sr-only">Loading bundles…</span>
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

    <div v-else class="space-y-6">
      <section class="dash-card p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-display text-lg font-bold text-mist-50">Choose a network</h2>
            <p class="mt-1 text-sm text-mist-400">Buy a bundle with Mobile Money or your wallet.</p>
          </div>
          <div class="rounded-xl border border-dash-700 bg-dash-950/50 px-4 py-2 text-sm">
            <span class="text-mist-400">Wallet: </span>
            <span class="num font-semibold text-mist-50">
              {{ formatCedis(wallet.balance_pesewas / 100) }}
            </span>
            <RouterLink :to="{ name: 'dashboard-wallet' }" class="ml-2 font-semibold text-sun-400 hover:text-sun-300">
              Top up
            </RouterLink>
          </div>
        </div>

        <div class="mt-4">
          <BundleTypeTabs :model-value="activeCategory" @update:model-value="selectCategory" />
        </div>

        <div v-if="availableNetworks.length === 0" class="mt-4 rounded-xl border border-dash-700 bg-dash-900/40 p-6 text-center text-sm text-mist-300">
          No {{ activeCategory === 'express' ? 'Express' : 'normal' }} packages are available right now.
        </div>

        <div v-else class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5" role="group" aria-label="Choose a network">
          <button
            v-for="network in availableNetworks"
            :key="network.id"
            type="button"
            :aria-pressed="activeNetwork === network.id"
            class="flex flex-col items-start gap-1 rounded-2xl px-4 py-3.5 text-left transition-opacity duration-150"
            :class="[
              network.tabClass,
              activeNetwork === network.id
                ? 'ring-2 ring-mist-50 ring-offset-2 ring-offset-ink-950'
                : 'opacity-80 hover:opacity-100',
            ]"
            @click="selectNetwork(network.id)"
          >
            <span class="font-display text-lg leading-none font-bold">{{ NETWORK_LABELS[network.id] ?? network.name }}</span>
            <span class="text-xs font-medium opacity-80">{{ network.blurb }}</span>
          </button>
        </div>
      </section>

      <section v-if="isAfa">
        <form class="dash-card border-sun-400/60 p-5 sm:p-6" novalidate @submit.prevent="submitOrder">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span class="inline-flex rounded-lg bg-sun-400 px-2.5 py-1.5 font-display text-xs font-bold text-ink-950">MTN</span>
            <h3 class="font-display text-xl font-bold text-mist-50">AFA Registration</h3>
            <span class="num font-display text-xl font-bold text-sun-400">{{ formatCedis(afaOffer?.price ?? 0) }}</span>
            <span class="text-sm text-mist-400">3 working days</span>
          </div>
          <p class="mt-2 text-sm text-mist-400">Fill in your details and pay the registration fee. The registration is processed within 3 working days after payment.</p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <input v-model="afaForm.full_name" type="text" placeholder="Full name (as on Ghana Card)" class="field sm:col-span-2" autocomplete="name" />
            <input v-model="afaForm.phone_number" type="tel" inputmode="tel" placeholder="Phone number (0XXXXXXXXX)" class="field num" autocomplete="tel" @input="afaForm.phone_number = limitPhone(afaForm.phone_number)" />
            <input v-model="afaForm.ghana_card_number" type="text" placeholder="Ghana Card number (GHA-XXXXXXXXX-X)" class="field" />
            <div class="date-field" :class="{ 'has-value': Boolean(afaForm.date_of_birth) }">
            <span class="date-placeholder" aria-hidden="true">Date of birth</span>
            <input v-model="afaForm.date_of_birth" type="date" class="field num" aria-label="Date of birth" />
          </div>
            <select v-model="afaForm.region" class="field" aria-label="Region">
              <option value="" disabled>Select region</option>
              <option v-for="region in afaRegions" :key="region" :value="region">{{ region }}</option>
            </select>
            <input v-model="afaForm.location" type="text" placeholder="Location / Town" class="field sm:col-span-2" />
          </div>
          <div class="mt-4">
            <p class="text-sm font-medium text-mist-200">Payment method</p>
            <div class="mt-1.5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Payment method">
              <button type="button" class="rounded-xl border px-4 py-3 text-left transition-colors duration-150" :class="paymentMethod === 'momo' ? 'border-sun-400 bg-sun-400/10' : 'border-ink-600 bg-ink-950/40 hover:border-ink-500'" :aria-pressed="paymentMethod === 'momo'" @click="paymentMethod = 'momo'">
                <span class="block text-sm font-semibold text-mist-50">Mobile Money</span>
                <span class="mt-0.5 block text-xs text-mist-400">Approve the Paystack prompt</span>
              </button>
              <button type="button" class="rounded-xl border px-4 py-3 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50" :class="paymentMethod === 'wallet' ? 'border-sun-400 bg-sun-400/10' : 'border-ink-600 bg-ink-950/40 hover:border-ink-500'" :aria-pressed="paymentMethod === 'wallet'" :disabled="!canPayWithWallet" @click="paymentMethod = 'wallet'">
                <span class="block text-sm font-semibold text-mist-50">Wallet</span>
                <span class="mt-0.5 block text-xs text-mist-400">Balance {{ formatCedis(wallet.balance_pesewas / 100) }}</span>
              </button>
            </div>
          </div>
          <p v-if="afaError" class="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">{{ afaError }}</p>
          <div class="mt-5">
            <button type="submit" :disabled="submitting" class="inline-flex items-center justify-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60">
              {{ submitting ? 'Placing order…' : paymentMethod === 'wallet' ? `Pay ${formatCedis(afaOffer?.price ?? 0)} from wallet` : `Pay ${formatCedis(afaOffer?.price ?? 0)} with MoMo` }}
            </button>
          </div>
        </form>
      </section>

      <template v-else>
      <section>
        <div v-if="visibleBundles.length === 0" class="dash-card p-8 text-center text-sm text-mist-300">
          No bundles are available on this network right now.
        </div>
        <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="bundle in visibleBundles"
            :key="bundle.id"
            type="button"
            class="flex w-full flex-col rounded-2xl p-5 text-left shadow-lg shadow-ink-950/40 transition-transform duration-150 sm:p-6"
            :class="[
              (networkMap[bundle.network] ?? activeNetworkConfig).cardClass,
              selectedId === bundle.id ? 'ring-2 ring-mist-50 ring-offset-2 ring-offset-ink-950' : '',
            ]"
            :aria-pressed="selectedId === bundle.id"
            @click="selectBundle(bundle)"
          >
            <div class="flex items-start justify-between gap-3">
              <span
                class="inline-flex items-center rounded-full border-2 px-3 py-1 font-display text-xs leading-none font-bold tracking-wide uppercase"
                :class="(networkMap[bundle.network] ?? activeNetworkConfig).pillClass"
              >
                {{ (networkMap[bundle.network] ?? activeNetworkConfig).name }}
              </span>
              <span
                class="grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-150"
                :class="(networkMap[bundle.network] ?? activeNetworkConfig).btnClass"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="size-5 transition-transform duration-150"
                  :class="selectedId === bundle.id ? 'rotate-180' : ''"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </div>

            <span class="mt-5 font-display text-4xl leading-none font-bold">{{ bundle.size }}</span>
            <span
              class="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium"
              :class="(networkMap[bundle.network] ?? activeNetworkConfig).subClass"
            >
              {{ (networkMap[bundle.network] ?? activeNetworkConfig).name }} Bundle
              <span
                v-if="bundle.tag"
                class="rounded-full px-2 py-0.5 text-xs font-bold"
                :class="(networkMap[bundle.network] ?? activeNetworkConfig).tagClass"
              >
                {{ bundle.tag }}
              </span>
            </span>

            <span class="mt-6 flex w-full items-end justify-between gap-3">
              <span class="num font-display text-2xl font-bold sm:text-3xl">
                {{ formatCedis(bundle.price) }}
              </span>
              <span class="text-xs font-medium" :class="(networkMap[bundle.network] ?? activeNetworkConfig).subClass">
                {{ bundle.validity }}
              </span>
            </span>
          </button>
        </div>
      </section>

      <section
        v-if="selectedBundle"
        id="account-buy-panel"
        class="dash-card border-sun-400/60 p-5 sm:p-6"
        aria-label="Buy selected bundle"
      >
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            class="inline-flex rounded-lg px-2.5 py-1.5 font-display text-xs font-bold"
            :class="(networkMap[selectedBundle.network] ?? activeNetworkConfig).chipClass"
          >
            {{ NETWORK_LABELS[selectedBundle.network] ?? selectedBundle.network }}
          </span>
          <h3 class="font-display text-xl font-bold text-mist-50">{{ selectedBundle.size }}</h3>
          <span class="num font-display text-xl font-bold text-sun-400">{{ formatCedis(selectedBundle.price) }}</span>
          <span class="text-sm text-mist-400">{{ selectedBundle.validity }}</span>
        </div>

        <form class="mt-5 grid gap-5 lg:grid-cols-2" novalidate @submit.prevent="submitOrder">
          <div>
            <label for="account-buy-phone" class="block text-sm font-medium text-mist-200">Phone number</label>
            <input
              id="account-buy-phone"
              v-model="form.phone"
              type="tel"
              inputmode="tel"
              name="phone"
              autocomplete="tel"
              placeholder="0XXXXXXXXX"
              class="field num mt-1.5"
              :class="{ 'field-error': phoneError }"
              :aria-invalid="Boolean(phoneError)"
              aria-describedby="account-buy-phone-error"
              @input="form.phone = limitPhone(form.phone); phoneError = ''; submitError = ''"
            />
            <p v-if="phoneError" id="account-buy-phone-error" class="mt-1.5 text-sm text-red-300">
              {{ phoneError }}
            </p>
            <p class="mt-2 text-xs text-mist-400">
              Data is sent to this number. It must match the {{ NETWORK_FULL_NAMES[selectedBundle.network] ?? NETWORK_LABELS[selectedBundle.network] }} network.
            </p>
          </div>

          <div>
            <p class="text-sm font-medium text-mist-200">Payment method</p>
            <div class="mt-1.5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Payment method">
              <button
                type="button"
                class="rounded-xl border px-4 py-3 text-left transition-colors duration-150"
                :class="paymentMethod === 'momo' ? 'border-sun-400 bg-sun-400/10' : 'border-ink-600 bg-ink-950/40 hover:border-ink-500'"
                :aria-pressed="paymentMethod === 'momo'"
                @click="paymentMethod = 'momo'"
              >
                <span class="block text-sm font-semibold text-mist-50">Mobile Money</span>
                <span class="mt-0.5 block text-xs text-mist-400">Approve the Paystack prompt</span>
              </button>
              <button
                type="button"
                class="rounded-xl border px-4 py-3 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50"
                :class="paymentMethod === 'wallet' ? 'border-sun-400 bg-sun-400/10' : 'border-ink-600 bg-ink-950/40 hover:border-ink-500'"
                :aria-pressed="paymentMethod === 'wallet'"
                :disabled="!canPayWithWallet"
                @click="paymentMethod = 'wallet'"
              >
                <span class="block text-sm font-semibold text-mist-50">Wallet</span>
                <span class="mt-0.5 block text-xs text-mist-400">
                  Balance {{ formatCedis(wallet.balance_pesewas / 100) }}
                </span>
              </button>
            </div>
            <p v-if="!canPayWithWallet" class="mt-2 text-xs text-mist-400">
              Wallet balance is lower than this bundle.
              <RouterLink :to="{ name: 'dashboard-wallet' }" class="font-semibold text-sun-400 hover:text-sun-300">
                Top up wallet
              </RouterLink>
            </p>
          </div>

          <p
            v-if="submitError"
            class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200 lg:col-span-2"
            role="alert"
          >
            {{ submitError }}
          </p>

          <div class="flex flex-wrap items-center gap-3 lg:col-span-2">
            <button
              type="submit"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
              :disabled="submitting || (paymentMethod === 'wallet' && !canPayWithWallet)"
            >
              {{ submitting ? 'Placing order…' : paymentMethod === 'wallet' ? `Pay ${formatCedis(selectedBundle.price)} from wallet` : `Pay ${formatCedis(selectedBundle.price)} with MoMo` }}
            </button>
            <button
              type="button"
              class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-300 hover:bg-ink-800"
              @click="selectedId = null"
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
      </template>
    </div>

    <Teleport to="body">
      <div
        v-if="checkout"
        class="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="closeCheckout"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-checkout-title"
          class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-ink-700 bg-ink-900 p-6 sm:p-7"
        >
          <div class="flex items-start justify-between gap-4">
            <span
              class="grid size-11 place-items-center rounded-xl"
              :class="{
                'bg-sun-400/15 text-sun-400': checkout.phase === 'prompt' || checkout.phase === 'delayed',
                'bg-mint-400/15 text-mint-400': checkout.phase === 'paid',
                'bg-red-400/15 text-red-300': checkout.phase === 'failed',
              }"
            >
              <svg
                v-if="checkout.phase === 'paid'"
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
                v-else-if="checkout.phase === 'prompt' || checkout.phase === 'delayed'"
                class="size-5"
                :class="{ 'animate-spin': checkout.phase === 'prompt' }"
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
              @click="closeCheckout"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <h2 id="account-checkout-title" class="mt-4 font-display text-2xl font-bold text-mist-50">
            <template v-if="checkout.phase === 'prompt'">Approve the payment</template>
            <template v-else-if="checkout.phase === 'paid'">
              {{ checkout.order.paymentMethod === 'wallet' ? 'Paid from wallet' : 'Payment confirmed' }}
            </template>
            <template v-else-if="checkout.phase === 'delayed'">Still waiting for payment</template>
            <template v-else>Payment not completed</template>
          </h2>

          <div aria-live="polite" class="mt-1.5 space-y-2 text-sm text-mist-300">
            <template v-if="checkout.phase === 'prompt'">
              <p>{{ checkout.payment?.displayText || 'Complete your payment in the Paystack window.' }}</p>
              <p class="flex items-center gap-2 text-mist-400">
                <span class="size-2 animate-pulse rounded-full bg-sun-400" aria-hidden="true"></span>
                Waiting for confirmation… {{ checkout.secondsLeft }}s
              </p>
            </template>
            <template v-else-if="checkout.phase === 'paid'">
              <p v-if="checkout.order.status === 'delivered'">
                Your bundle has been delivered to {{ formatPhone(checkout.order.phone) }}.
              </p>
              <p v-else>
                Your data bundle is on its way to {{ formatPhone(checkout.order.phone) }}.
              </p>
            </template>
            <template v-else-if="checkout.phase === 'delayed'">
              <p>We did not get a confirmation in time. If you approved the prompt on your phone, check again below.</p>
            </template>
            <template v-else>
              <p>The payment did not go through. Send a new prompt and try again.</p>
            </template>
          </div>

          <p
            v-if="checkout.notice"
            class="mt-4 rounded-xl border border-ink-700 bg-ink-850 px-3.5 py-3 text-sm text-mist-300"
            role="status"
          >
            {{ checkout.notice }}
          </p>
          <p
            v-if="checkout.error"
            class="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200"
            role="alert"
          >
            {{ checkout.error }}
          </p>

          <p class="mt-4 text-sm text-mist-400">Order reference</p>
          <div class="mt-1 flex flex-wrap items-center gap-2">
            <span class="num inline-flex rounded-lg border border-ink-600 bg-ink-950 px-3 py-1.5 font-display text-lg font-bold tracking-wide text-sun-400">
              {{ checkout.order.ref }}
            </span>
            <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="orderDisplayInfo(checkout.order).pillClass">
              {{ orderDisplayInfo(checkout.order).label }}
            </span>
          </div>

          <dl class="mt-5 space-y-2.5 border-t border-ink-700 pt-4 text-sm">
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Bundle</dt>
              <dd class="text-right font-medium text-mist-100">
                {{ NETWORK_LABELS[checkout.order.network] ?? checkout.order.network }} {{ checkout.order.bundleSize }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Phone</dt>
              <dd class="num text-right font-medium text-mist-100">{{ formatPhone(checkout.order.phone) }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Bundle price</dt>
              <dd class="num text-right font-medium text-mist-100">{{ formatCedis(checkout.order.amount) }}</dd>
            </div>
            <div class="flex justify-between gap-4 border-t border-ink-700 pt-3 text-base">
              <dt class="font-medium text-mist-200">Total</dt>
              <dd class="num text-right font-display font-bold text-sun-400">{{ formatCedis(checkout.order.amount) }}</dd>
            </div>
          </dl>

          <div class="mt-5 flex flex-col gap-3 sm:flex-row">
            <template v-if="checkout.phase === 'delayed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60"
                :disabled="Boolean(checkout.busy)"
                @click="verifyTransaction"
              >
                {{ checkout.busy === 'verify' ? 'Verifying…' : 'Verify transaction' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 hover:bg-ink-800 disabled:opacity-60"
                :disabled="Boolean(checkout.busy)"
                @click="refreshStatus"
              >
                {{ checkout.busy === 'refresh' ? 'Refreshing…' : 'Refresh' }}
              </button>
            </template>
            <template v-else-if="checkout.phase === 'failed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60"
                :disabled="Boolean(checkout.busy)"
                @click="retryPayment"
              >
                {{ checkout.busy === 'retry' ? 'Sending prompt…' : 'Try again' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 hover:bg-ink-800"
                @click="closeCheckout"
              >
                Close
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300"
                @click="finishCheckout"
              >
                Done
              </button>
              <RouterLink
                :to="{ name: 'dashboard-orders' }"
                class="rounded-xl border border-ink-600 px-4 py-3 text-center text-sm font-semibold text-mist-200 hover:bg-ink-800"
                @click="closeCheckout"
              >
                View orders
              </RouterLink>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
