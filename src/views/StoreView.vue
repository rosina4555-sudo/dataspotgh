<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import PaystackPop from '@paystack/inline-js'
import { networks } from '@/data/bundles'
import { formatCedis } from '@/lib/format'
import { PAYSTACK_FEE_PERCENT, paymentTotals } from '@/lib/fees'
import { api } from '@/lib/api'
import { fetchSupportPhone } from '@/lib/contact'
import { formatPhone, isValidPhone, limitPhone, normalizePhone, phoneErrorMessage, statusInfo } from '@/lib/orders'
import { copyText, shareFeedback, shareLink } from '@/lib/share'
import { ui } from '@/lib/ui'
import WhatsAppButton from '@/components/WhatsAppButton.vue'

const route = useRoute()
const storeSlug = computed(() => String(route.params.slug ?? ''))
const store = ref(null)
const year = new Date().getFullYear()

const storeInitial = computed(() => {
  const name = String(store.value?.name ?? '').trim()
  return name ? name.charAt(0).toUpperCase() : 'S'
})

const supportPhone = ref('')
const storeShareUrl = computed(() =>
  typeof window === 'undefined' ? '' : `${window.location.origin}/store/${storeSlug.value}`,
)
const storeShareText = computed(
  () => `Buy data bundles from ${store.value?.name || 'this store'} on DataSpot GH.`,
)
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
  if (!storeShareUrl.value || sharing.value) return
  sharing.value = true
  const ok = await copyText(storeShareUrl.value)
  setShareNotice(ok ? 'Store link copied.' : 'Could not copy the link.')
  sharing.value = false
}

async function shareStoreLink() {
  if (!storeShareUrl.value || sharing.value) return
  sharing.value = true
  const result = await shareLink({
    title: store.value?.name || 'DataSpot GH store',
    text: storeShareText.value,
    url: storeShareUrl.value,
  })
  setShareNotice(shareFeedback(result))
  sharing.value = false
}
const agentPhone = computed(() => normalizePhone(store.value?.agentPhone || supportPhone.value))
const whatsappNumber = computed(() => {
  const phone = agentPhone.value
  if (phone.startsWith('0') && phone.length === 10) return `233${phone.slice(1)}`
  if (phone.startsWith('233') && phone.length === 12) return phone
  return ''
})
const whatsappUrl = computed(() => {
  if (!whatsappNumber.value) return ''
  const text = `Hello ${store.value?.name ?? 'there'}, I want to buy data.`
  return `https://wa.me/${whatsappNumber.value}?text=${encodeURIComponent(text)}`
})
const callUrl = computed(() => (whatsappNumber.value ? `tel:+${whatsappNumber.value}` : ''))

function scrollToBundles() {
  nextTick(() => {
    document.getElementById('bundles')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

function jumpToNetwork(id) {
  if (activeNetworkId.value !== id) {
    activeNetworkId.value = id
    resetSelection()
  }
  scrollToBundles()
}

const POLL_INTERVAL_MS = 3000
const POLL_LIMIT_MS = 60000
const CONFIRMED_STATUSES = ['paid', 'processing', 'delivered']
const FAILED_PAYMENT_STATUSES = ['failed', 'abandoned', 'mismatch']

const loading = ref(true)
const loadError = ref('')
const allBundles = ref([])
const afaOffer = ref(null)
const activeNetworkId = ref(networks[0].id)
const availableNetworks = computed(() =>
  networks.filter((network) =>
    network.id === 'afa'
      ? Boolean(afaOffer.value?.available)
      : allBundles.value.some((bundle) => bundle.network === network.id),
  ),
)
const activeNetwork = computed(
  () => networks.find((network) => network.id === activeNetworkId.value) ?? networks[0],
)
const bundles = computed(() =>
  allBundles.value.filter((bundle) => bundle.network === activeNetworkId.value),
)

async function loadStore() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await api.store(storeSlug.value)
    store.value = result.store ?? null
    allBundles.value = result.bundles ?? []
    afaOffer.value = result.afa ?? null
    if (
      availableNetworks.value.length > 0 &&
      !availableNetworks.value.some((network) => network.id === activeNetworkId.value)
    ) {
      activeNetworkId.value = availableNetworks.value[0].id
    }
  } catch (error) {
    loadError.value = error.message
  } finally {
    loading.value = false
  }
}

const columns = ref(1)
const rows = computed(() => {
  const list = bundles.value
  const out = []
  for (let i = 0; i < list.length; i += columns.value) {
    out.push(list.slice(i, i + columns.value))
  }
  return out
})

const selectedId = ref(null)
const selectedBundle = computed(
  () => bundles.value.find((bundle) => bundle.id === selectedId.value) ?? null,
)
const selectedRow = computed(() => {
  const index = bundles.value.findIndex((bundle) => bundle.id === selectedId.value)
  return index < 0 ? -1 : Math.floor(index / columns.value)
})

const form = reactive({ name: '', phone: '' })
const errors = reactive({ name: '', phone: '' })
const afaForm = reactive({
  full_name: '',
  phone_number: '',
  ghana_card_number: '',
  date_of_birth: '',
  location: '',
  region: '',
  email: '',
})
const afaError = ref('')
const afaSubmitting = ref(false)
const afaRegions = computed(() => afaOffer.value?.regions ?? [])

async function submitAfa() {
  if (afaSubmitting.value || !afaOffer.value?.available) return
  afaError.value = ''
  if (!afaForm.full_name.trim() || !afaForm.phone_number.trim() || !afaForm.ghana_card_number.trim() || !afaForm.date_of_birth || !afaForm.location.trim() || !afaForm.region) {
    afaError.value = 'Fill all AFA registration fields.'
    return
  }
  if (!isValidPhone(afaForm.phone_number)) {
    afaError.value = 'Enter a valid 10-digit phone number, for example 024 000 0000.'
    return
  }
  if (!afaForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(afaForm.email.trim())) {
    afaError.value = 'Enter a valid email address for the payment receipt.'
    return
  }
  afaSubmitting.value = true
  try {
    const result = await api.storeCreateOrder(storeSlug.value, {
      name: afaForm.full_name.trim(),
      phone: normalizePhone(afaForm.phone_number),
      phone_number: normalizePhone(afaForm.phone_number),
      network: 'afa',
      bundleId: 'afa',
      full_name: afaForm.full_name.trim(),
      ghana_card_number: afaForm.ghana_card_number.trim(),
      date_of_birth: afaForm.date_of_birth,
      location: afaForm.location.trim(),
      region: afaForm.region,
      email: afaForm.email.trim(),
    })
    afaForm.full_name = ''
    afaForm.ghana_card_number = ''
    afaForm.date_of_birth = ''
    afaForm.location = ''
    afaForm.region = ''
    openCheckout(result)
  } catch (error) {
    afaError.value = error.message
  } finally {
    afaSubmitting.value = false
  }
}
const submitError = ref('')
const submitting = ref(false)

// Snapshot of the order waiting for the customer to confirm before payment starts.
const pending = ref(null)
const confirmCancelEl = ref(null)

// Checkout state. null means the dialog is closed.
// phase: 'prompt' (Paystack popup is open), 'delayed' (time is up), 'paid', 'failed'
const checkout = ref(null)
const modalClose = ref(null)
let pollTimer = null
let pollStartedAt = 0
let paystackPopup = null
let paystackTransaction = null

function networkName(id) {
  return networks.find((network) => network.id === id)?.name ?? id
}

function isConfirmed(order) {
  return CONFIRMED_STATUSES.includes(order?.status)
}

function isFailedPayment(payment) {
  return FAILED_PAYMENT_STATUSES.includes(payment?.status)
}

function resetSelection() {
  selectedId.value = null
  errors.name = ''
  errors.phone = ''
}

function selectNetwork(id) {
  if (activeNetworkId.value === id) return
  activeNetworkId.value = id
  resetSelection()
}

function toggleBundle(bundle) {
  if (selectedId.value === bundle.id) {
    resetSelection()
    return
  }
  selectedId.value = bundle.id
  form.name = ''
  form.phone = ''
  errors.name = ''
  errors.phone = ''
  submitError.value = ''
  pending.value = null
  nextTick(() => {
    document.getElementById('buy-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    document.getElementById('buy-name')?.focus({ preventScroll: true })
  })
}

function validate() {
  errors.name = form.name.trim().length >= 2 ? '' : 'Enter the name for this order.'
  errors.phone = phoneErrorMessage(form.phone, activeNetwork.value.id)
  return !errors.name && !errors.phone
}

function submitOrder() {
  if (!selectedBundle.value || submitting.value || checkout.value || pending.value) return
  if (!validate()) return
  submitError.value = ''
  pending.value = {
    name: form.name.trim(),
    phone: normalizePhone(form.phone),
    networkId: activeNetwork.value.id,
    networkName: activeNetwork.value.name,
    chipClass: activeNetwork.value.chipClass,
    bundle: { ...selectedBundle.value },
  }
  nextTick(() => confirmCancelEl.value?.focus())
}

function cancelConfirm() {
  if (submitting.value) return
  pending.value = null
  submitError.value = ''
}

async function confirmPay() {
  if (!pending.value || submitting.value) return
  submitting.value = true
  submitError.value = ''
  try {
    const result = await api.storeCreateOrder(storeSlug.value, {
      name: pending.value.name,
      phone: pending.value.phone,
      network: pending.value.networkId,
      bundleId: pending.value.bundle.id,
    })
    pending.value = null
    form.name = ''
    form.phone = ''
    resetSelection()
    openCheckout(result)
  } catch (error) {
    submitError.value = error.message
  } finally {
    submitting.value = false
  }
}

function stopPoll() {
  if (pollTimer) {
    window.clearTimeout(pollTimer)
    pollTimer = null
  }
}

function openCheckout(result) {
  stopPoll()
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
    notice: '',
    error: '',
  }
  nextTick(() => modalClose.value?.focus())
  if (phase === 'prompt') startPrompt()
}

// Open the Paystack popup with the access code from our server, then watch the order.
function startPrompt() {
  const current = checkout.value
  if (!current || !current.payment?.accessCode) return
  startPoll()
  try {
    paystackPopup = new PaystackPop()
    paystackTransaction = paystackPopup.resumeTransaction(current.payment.accessCode, {
      onSuccess(transaction) {
        handlePopupSuccess(transaction)
      },
      onCancel() {
        handlePopupCancel()
      },
      onError(error) {
        handlePopupError(error)
      },
    })
  } catch {
    stopPoll()
    current.phase = 'failed'
    current.error = 'Could not open the payment window. Please try again.'
  }
}

function closePopup() {
  try {
    if (paystackPopup && paystackTransaction) {
      paystackPopup.cancelTransaction(paystackTransaction)
    }
  } catch {
    // The popup may already be closed.
  }
  paystackPopup = null
  paystackTransaction = null
}

async function handlePopupSuccess(transaction) {
  const current = checkout.value
  if (!current) return
  paystackTransaction = null
  stopPoll()
  current.phase = 'prompt'
  current.error = ''
  current.notice = 'Payment received. Confirming your order…'

  // Ask our server to check the payment on Paystack. Never trust the popup alone.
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
    current.notice = ''
    current.phase = 'delayed'
    current.error = ''
    current.notice =
      'Payment received. We could not confirm it yet. Tap Verify transaction to check again.'
  }
}

async function handlePopupCancel() {
  const current = checkout.value
  if (!current) return
  paystackTransaction = null
  stopPoll()
  current.notice = ''
  current.error = ''
  try {
    const result = await api.order(current.order.ref)
    if (checkout.value !== current) return
    applyResult(result)
  } catch {
    // If the check fails, the customer can still try again.
  }
  if (checkout.value !== current || current.phase === 'paid') return
  current.phase = 'failed'
  current.error = 'Payment was cancelled. No money was taken. You can try again below.'
}

function handlePopupError(error) {
  const current = checkout.value
  if (!current) return
  paystackTransaction = null
  stopPoll()
  current.phase = 'failed'
  current.error = error?.message || 'Could not open the payment window. Please try again.'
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
      // Network glitch. Keep polling until the time runs out.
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
  current.notice = ''
  try {
    const result = await api.order(current.order.ref)
    applyResult(result)
    if (current.phase === 'delayed') {
      current.notice =
        'Payment is not confirmed yet. If you approved the prompt, wait a moment and try again.'
    }
  } catch (error) {
    current.error = error.message
  } finally {
    if (checkout.value === current) current.busy = ''
  }
}

async function verifyTransaction() {
  const current = checkout.value
  if (!current || current.busy) return
  current.busy = 'verify'
  current.error = ''
  current.notice = ''
  try {
    const result = await api.verify(current.order.ref)
    applyResult(result)
    if (current.phase === 'delayed') {
      current.notice =
        'Paystack has not confirmed this payment yet. Check your phone for the prompt and try again.'
    }
  } catch (error) {
    current.error = error.message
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
  } catch (error) {
    current.error = error.message
  } finally {
    if (checkout.value === current) current.busy = ''
  }
}

function closeCheckout() {
  stopPoll()
  closePopup()
  checkout.value = null
}

function trackOrder() {
  const refCode = checkout.value?.order.ref
  closeCheckout()
  if (!refCode) return
  ui.trackRef = refCode
  ui.trackOpen = true
}

function buyAnother() {
  closeCheckout()
  nextTick(() => {
    document.getElementById('bundles')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

function onKeydown(event) {
  if (event.key !== 'Escape') return
  if (pending.value) cancelConfirm()
  else if (checkout.value) closeCheckout()
}

function updateColumns() {
  columns.value = window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1
}

onMounted(() => {
  fetchSupportPhone().then((phone) => {
    supportPhone.value = phone
  })
  loadStore()
  updateColumns()
  window.addEventListener('resize', updateColumns)
  window.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  stopPoll()
  window.removeEventListener('resize', updateColumns)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div>
    <header class="sticky top-0 z-30 border-b border-ink-800/80 bg-ink-950/95 backdrop-blur-md">
      <div class="page-wrap flex h-16 items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-sun-400 font-display text-lg font-black text-ink-950">
            {{ storeInitial }}
          </span>
          <div class="min-w-0">
            <p class="truncate font-display text-sm font-bold text-mist-50 sm:text-base">
              {{ store?.name || 'Agent store' }}
            </p>
            <p class="truncate text-[11px] text-mist-400">Data bundles · Mobile Money</p>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl border border-ink-700 px-3 py-2 text-xs font-semibold text-mist-200 transition-colors duration-150 hover:border-sun-400/60 hover:text-white disabled:opacity-60"
          :disabled="sharing"
          aria-label="Copy store link"
          @click="copyStoreLink"
        >
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
            <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
          </svg>
          <span class="hidden sm:inline">Copy link</span>
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-3 py-2 text-xs font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
          :disabled="sharing"
          aria-label="Share store"
          @click="shareStoreLink"
        >
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
          </svg>
          <span class="hidden sm:inline">Share</span>
        </button>
        <a
          v-if="whatsappUrl"
          :href="whatsappUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex shrink-0 items-center gap-2 rounded-xl border border-ink-700 px-3 py-2 text-xs font-semibold text-mist-200 transition-colors duration-150 hover:border-[#25D366]/60 hover:text-white"
        >
          <svg viewBox="0 0 24 24" class="size-4 text-[#25D366]" fill="currentColor" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.695.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
          <span class="hidden sm:inline">WhatsApp</span>
        </a>
        </div>
      </div>
      <p
        v-if="shareNotice"
        class="page-wrap pb-2 text-xs font-medium text-mint-400"
        role="status"
      >
        {{ shareNotice }}
      </p>
    </header>

    <section class="pt-6 pb-20 sm:pt-10 sm:pb-24">
    <div id="bundles" class="page-wrap scroll-mt-20 space-y-6">
    <div v-if="store" class="rounded-3xl border border-ink-700 bg-ink-900 p-6 sm:p-8">
      <p class="text-[11px] font-semibold tracking-[0.18em] text-sun-400 uppercase">Agent store</p>
      <h1 class="mt-1.5 font-display text-2xl font-bold tracking-tight text-mist-50 sm:text-3xl">{{ store.name }}</h1>
      <p v-if="store.description" class="mt-2 text-sm text-mist-300">{{ store.description }}</p>
      <p class="mt-2 text-sm text-mist-400">Sold by {{ store.agentName }} · Guest checkout · Mobile Money</p>
    </div>

    <div v-if="loading" class="animate-pulse space-y-6" role="status" aria-label="Loading bundles">
      <div class="grid grid-cols-4 gap-2 sm:gap-3">
        <div v-for="n in 4" :key="n" class="h-16 rounded-2xl bg-ink-800 sm:h-20"></div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 6" :key="n" class="h-52 rounded-2xl bg-ink-800"></div>
      </div>
      <span class="sr-only">Loading bundles…</span>
    </div>

    <div v-else-if="loadError" class="rounded-2xl border border-ink-700 bg-ink-900/50 p-8 text-center" role="alert">
      <p class="text-sm text-red-300">{{ loadError }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-300"
        @click="loadStore"
      >
        Try again
      </button>
    </div>

    <template v-else>
    <div v-if="availableNetworks.length > 0" class="rounded-2xl bg-ink-850/70 p-1.5 sm:p-2" role="group" aria-label="Choose a network">
      <div class="grid grid-cols-4 gap-1.5 sm:gap-2.5">
        <button
          v-for="network in availableNetworks"
          :key="network.id"
          type="button"
          :aria-pressed="activeNetworkId === network.id"
          class="flex min-w-0 flex-col items-center gap-1 rounded-xl px-1.5 py-3 text-center transition-opacity duration-150 sm:items-start sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-left"
          :class="[
            network.tabClass,
            activeNetworkId === network.id
              ? 'ring-2 ring-mist-50'
              : 'opacity-80 hover:opacity-100',
          ]"
          @click="selectNetwork(network.id)"
        >
          <span class="font-display text-xs leading-tight font-bold sm:text-lg sm:leading-none">{{ network.name }}</span>
          <span class="hidden text-xs font-medium opacity-80 sm:block">{{ network.blurb }}</span>
        </button>
      </div>
    </div>

    <template v-if="activeNetwork.id === 'afa'">
      <section class="rounded-2xl border border-sun-400 bg-linear-to-b from-ink-850 to-ink-900 p-4 sm:p-5" aria-label="Buy MTN AFA registration">
        <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span class="inline-flex items-center rounded-lg bg-sun-400 px-2.5 py-1.5 font-display text-xs font-bold text-ink-950">MTN</span>
          <h3 class="font-display text-lg font-bold text-mist-50">AFA Registration</h3>
          <span class="num font-display text-xl font-bold text-sun-400">{{ formatCedis(afaOffer?.price ?? 0) }}</span>
        </div>
        <p class="mt-1 text-center text-xs text-mist-400">Registration is processed within 3 working days after payment.</p>
        <p v-if="afaOffer?.price" class="mt-1 text-center text-xs text-mist-300">
          Total to pay: <span class="num font-semibold text-sun-300">{{ formatCedis(paymentTotals(afaOffer.price).total) }}</span>
          (includes {{ formatCedis(paymentTotals(afaOffer.price).fee) }} Paystack fee)
        </p>
        <form class="mx-auto mt-4 grid max-w-xl gap-3 sm:grid-cols-2" novalidate @submit.prevent="submitAfa">
          <input v-model="afaForm.ghana_card_number" type="text" placeholder="Ghana Card number (GHA-XXXXXXXXX-X)" class="field" />
          <select v-model="afaForm.region" class="field" aria-label="Region">
            <option value="" disabled>Select region</option>
            <option v-for="region in afaRegions" :key="region" :value="region">{{ region }}</option>
          </select>
          <input v-model="afaForm.full_name" type="text" placeholder="Full name (as on Ghana Card)" class="field sm:col-span-2" autocomplete="name" />
          <input v-model="afaForm.phone_number" type="tel" inputmode="tel" placeholder="Phone number (0XXXXXXXXX)" class="field num" autocomplete="tel" @input="afaForm.phone_number = limitPhone(afaForm.phone_number)" />
          <input v-model="afaForm.date_of_birth" type="date" class="field" aria-label="Date of birth" />
          <input v-model="afaForm.location" type="text" placeholder="Location / Town" class="field" />
          <input v-model="afaForm.email" type="email" placeholder="Email (for payment receipt)" class="field" autocomplete="email" />
          <p v-if="afaError" class="text-sm text-red-300 sm:col-span-2" role="alert">{{ afaError }}</p>
          <button type="submit" :disabled="afaSubmitting" class="inline-flex items-center justify-center rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60 sm:col-span-2">
            {{ afaSubmitting ? 'Placing…' : `Pay ${formatCedis(paymentTotals(afaOffer?.price ?? 0).total)} & submit` }}
          </button>
        </form>
      </section>
    </template>

    <template v-else>
    <div v-if="bundles.length === 0" class="rounded-2xl border border-ink-700 bg-ink-900/50 p-8 text-center text-sm text-mist-300">
      No bundles are available right now.
    </div>

    <div v-else class="space-y-4">
      <template v-for="(row, rowIndex) in rows" :key="rowIndex">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="bundle in row"
        :key="bundle.id"
        class="flex cursor-pointer flex-col rounded-2xl px-4 py-3.5 shadow-lg shadow-ink-950/40 transition-transform duration-150 sm:px-5 sm:py-4"
        :class="[
          activeNetwork.cardClass,
          selectedId === bundle.id ? 'ring-2 ring-mist-50 ring-offset-2 ring-offset-ink-950' : '',
        ]"
        @click="toggleBundle(bundle)"
      >
        <div class="flex items-start justify-between gap-3">
          <span
            class="inline-flex items-center rounded-full border-2 px-3 py-1 font-display text-xs leading-none font-bold tracking-wide uppercase"
            :class="activeNetwork.pillClass"
          >
            {{ activeNetwork.name }}
          </span>
          <button
            type="button"
            class="grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-150"
            :class="activeNetwork.btnClass"
            :aria-expanded="selectedId === bundle.id"
            :aria-label="`Buy ${bundle.size} ${activeNetwork.name} bundle`"
            @click.stop="toggleBundle(bundle)"
          >
            <svg
              viewBox="0 0 24 24"
              class="size-4 transition-transform duration-150"
              :class="selectedId === bundle.id ? 'rotate-180' : ''"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>

        <h3 class="mt-3 font-display text-3xl leading-none font-bold">{{ bundle.size }}</h3>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium" :class="activeNetwork.subClass">
          {{ activeNetwork.name }} Bundle
          <span
            v-if="bundle.tag"
            class="rounded-full px-2 py-0.5 text-xs font-bold"
            :class="activeNetwork.tagClass"
          >
            {{ bundle.tag }}
          </span>
        </p>

        <div class="mt-4 flex items-end justify-between gap-3">
          <span class="num font-display text-xl font-bold sm:text-2xl">
            {{ formatCedis(bundle.price) }}
          </span>
          <span class="text-xs font-medium" :class="activeNetwork.subClass">
            {{ bundle.validity }}
          </span>
        </div>
      </article>
      </div>

      <section
        v-if="selectedBundle && selectedRow === rowIndex"
        id="buy-panel"
        class="rounded-2xl border border-sun-400 bg-linear-to-b from-ink-850 to-ink-900 p-4 sm:p-5"
        :aria-label="`Buy ${selectedBundle.size} ${activeNetwork.name} bundle`"
      >
        <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span
            class="inline-flex items-center rounded-lg px-2.5 py-1.5 font-display text-xs font-bold"
            :class="activeNetwork.chipClass"
          >
            {{ activeNetwork.name }}
          </span>
          <h3 class="font-display text-lg font-bold text-mist-50">{{ selectedBundle.size }}</h3>
          <span class="num font-display text-xl font-bold text-sun-400">
            {{ formatCedis(selectedBundle.price) }}
          </span>
        </div>

        <form class="mx-auto mt-3 max-w-xl space-y-2.5" novalidate @submit.prevent="submitOrder">
          <div>
            <label for="buy-name" class="sr-only">Your name</label>
            <input
              id="buy-name"
              v-model="form.name"
              type="text"
              name="name"
              autocomplete="name"
              placeholder="Your name"
              class="field"
              :class="{ 'field-error': errors.name }"
              :aria-invalid="Boolean(errors.name)"
              aria-describedby="buy-name-error"
              @input="errors.name = ''; submitError = ''"
            />
            <p v-if="errors.name" id="buy-name-error" class="mt-1.5 text-sm text-red-300">
              {{ errors.name }}
            </p>
          </div>

          <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
              <label for="buy-phone" class="sr-only">Phone number</label>
              <input
                id="buy-phone"
                v-model="form.phone"
                type="tel"
                inputmode="tel"
               
                name="phone"
                autocomplete="tel"
                placeholder="0XXXXXXXXX"
                class="field num"
                :class="{ 'field-error': errors.phone }"
                :aria-invalid="Boolean(errors.phone)"
                aria-describedby="buy-phone-error"
                @input="form.phone = limitPhone(form.phone); errors.phone = ''; submitError = ''"
              />
              <p v-if="errors.phone" id="buy-phone-error" class="mt-1.5 text-sm text-red-300">
                {{ errors.phone }}
              </p>
            </div>
            <button
              type="submit"
              class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500 disabled:opacity-60 sm:text-base"
              :disabled="submitting"
            >
              <svg
                v-if="submitting"
                class="size-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M12 3a9 9 0 1 0 9 9" />
              </svg>
              {{ submitting ? 'Placing…' : `Buy ${formatCedis(selectedBundle.price)}` }}
            </button>
          </div>

          <p class="text-center text-xs text-mist-400">
            Data will be sent to this number. No account needed.
            A {{ PAYSTACK_FEE_PERCENT }}% Paystack fee is added at payment.
          </p>
        </form>
      </section>
      </template>
    </div>

    <p class="text-sm text-mist-400">
      Tap the arrow on a bundle card to open the order form.
    </p>
    </template>
    </template>

    <Teleport to="body">
      <div
        v-if="pending"
        class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="cancelConfirm"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          class="w-full max-w-md overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 shadow-2xl"
        >
          <div class="bg-sun-400 px-6 pt-5 pb-5 text-center text-ink-950">
            <span class="mx-auto grid size-12 place-items-center rounded-full bg-ink-950/10">
              <svg
                viewBox="0 0 24 24"
                class="size-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6l7-3z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </span>
            <h2 id="confirm-title" class="mt-3 font-display text-lg font-bold">Confirm Purchase</h2>
          </div>

          <div class="px-5 py-4 sm:px-6">
            <p class="text-center text-sm text-mist-400">Sending data to:</p>

            <div class="mt-2.5 rounded-2xl bg-ink-850 px-4 py-4 text-center">
              <p class="num font-display text-2xl font-bold tracking-wide text-mist-50">
                {{ formatPhone(pending.phone) }}
              </p>
              <span
                class="mt-2 inline-flex rounded-full px-3 py-1 font-display text-xs font-bold"
                :class="pending.chipClass"
              >
                {{ pending.bundle.size }} {{ pending.networkName }}
              </span>
              <p class="mt-2 text-sm text-mist-400">Name: {{ pending.name }}</p>
            </div>

            <ul class="mt-5 space-y-3 text-sm leading-snug text-mist-300">
              <li class="flex gap-2.5">
                <svg
                  viewBox="0 0 24 24"
                  class="mt-0.5 size-4 shrink-0 text-sun-400"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                <span>
                  Check the number first. Data cannot be moved to another number after it is sent.
                </span>
              </li>
              <li class="flex gap-2.5">
                <svg
                  viewBox="0 0 24 24"
                  class="mt-0.5 size-4 shrink-0 text-mint-400"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5" />
                  <path d="M20 4v4.5h-4.5" />
                  <path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5" />
                  <path d="M4 20v-4.5h4.5" />
                </svg>
                <span>
                  If the payment fails, your money is refunded to your Mobile Money wallet.
                </span>
              </li>
            </ul>

            <p
              v-if="submitError"
              class="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200"
              role="alert"
            >
              {{ submitError }}
            </p>

            <dl class="mt-5 space-y-2 border-t border-ink-700 pt-4 text-sm">
              <div class="flex justify-between gap-4">
                <dt class="text-mist-400">Bundle price</dt>
                <dd class="num font-medium text-mist-100">{{ formatCedis(pending.bundle.price) }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-mist-400">Paystack fee ({{ PAYSTACK_FEE_PERCENT }}%)</dt>
                <dd class="num font-medium text-mist-100">{{ formatCedis(paymentTotals(pending.bundle.price).fee) }}</dd>
              </div>
              <div class="flex justify-between gap-4 border-t border-ink-700 pt-2 text-base">
                <dt class="font-medium text-mist-200">Total to pay</dt>
                <dd class="num font-display font-bold text-sun-400">{{ formatCedis(paymentTotals(pending.bundle.price).total) }}</dd>
              </div>
            </dl>

            <div class="mt-5 grid grid-cols-2 gap-3">
              <button
                ref="confirmCancelEl"
                type="button"
                class="rounded-xl bg-ink-700 px-4 py-3 text-sm font-bold text-mist-100 transition-colors duration-150 hover:bg-ink-600 disabled:opacity-60"
                :disabled="submitting"
                @click="cancelConfirm"
              >
                Cancel
              </button>
              <button
                type="button"
                class="rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500 disabled:opacity-60"
                :disabled="submitting"
                @click="confirmPay"
              >
                {{ submitting ? 'Starting…' : `Pay ${formatCedis(paymentTotals(pending.bundle.price).total)}` }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="checkout"
        class="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="closeCheckout"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
          class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-ink-700 bg-ink-900 p-5 sm:p-6"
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
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </svg>
            </span>
            <button
              ref="modalClose"
              type="button"
              class="grid size-9 place-items-center rounded-lg text-mist-400 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
              aria-label="Close"
              @click="closeCheckout"
            >
              <svg
                viewBox="0 0 24 24"
                class="size-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </svg>
            </button>
          </div>

          <h2 id="checkout-title" class="mt-4 font-display text-2xl font-bold text-mist-50">
            <template v-if="checkout.phase === 'prompt'">Approve the payment</template>
            <template v-else-if="checkout.phase === 'paid'">Payment confirmed</template>
            <template v-else-if="checkout.phase === 'delayed'">Still waiting for payment</template>
            <template v-else>Payment not completed</template>
          </h2>

          <div aria-live="polite" class="mt-1.5 space-y-2 text-sm text-mist-300">
            <template v-if="checkout.phase === 'prompt'">
              <p>
                {{
                  checkout.payment?.displayText ||
                  'Complete your payment in the Paystack window.'
                }}
              </p>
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
              <p>
                We did not get a confirmation in time. If you approved the prompt on your phone,
                check again below.
              </p>
              <p class="text-xs text-mist-400">
                Refresh checks the order again. Verify transaction asks Paystack directly.
              </p>
            </template>
            <template v-else>
              <p>
                The payment did not go through. Send a new prompt and try again.
              </p>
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
            <span
              class="num inline-flex rounded-lg border border-ink-600 bg-ink-950 px-3 py-1.5 font-display text-lg font-bold tracking-wide text-sun-400"
            >
              {{ checkout.order.ref }}
            </span>
            <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="statusInfo(checkout.order.status).pillClass">
              {{ statusInfo(checkout.order.status).label }}
            </span>
          </div>

          <dl class="mt-5 space-y-2.5 border-t border-ink-700 pt-4 text-sm">
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Bundle</dt>
              <dd class="text-right font-medium text-mist-100">
                {{ networkName(checkout.order.network) }} {{ checkout.order.bundleSize }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Phone</dt>
              <dd class="num text-right font-medium text-mist-100">
                {{ formatPhone(checkout.order.phone) }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Name</dt>
              <dd class="text-right font-medium text-mist-100">{{ checkout.order.name }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-mist-400">Bundle price</dt>
              <dd class="num text-right font-medium text-mist-100">
                {{ formatCedis(checkout.order.amount) }}
              </dd>
            </div>
            <div v-if="checkout.order.paymentMethod !== 'wallet'" class="flex justify-between gap-4">
              <dt class="text-mist-400">Paystack fee ({{ PAYSTACK_FEE_PERCENT }}%)</dt>
              <dd class="num text-right font-medium text-mist-100">
                {{ formatCedis(paymentTotals(checkout.order.amount).fee) }}
              </dd>
            </div>
            <div class="flex justify-between gap-4 border-t border-ink-700 pt-3 text-base">
              <dt class="font-medium text-mist-200">Total</dt>
              <dd class="num text-right font-display font-bold text-sun-400">
                {{ formatCedis(paymentTotals(checkout.order.amount, checkout.order.paymentMethod).total) }}
              </dd>
            </div>
          </dl>

          <div class="mt-5 flex flex-col gap-3 sm:flex-row">
            <template v-if="checkout.phase === 'delayed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
                :disabled="Boolean(checkout.busy)"
                @click="verifyTransaction"
              >
                {{ checkout.busy === 'verify' ? 'Verifying…' : 'Verify transaction' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800 disabled:opacity-60"
                :disabled="Boolean(checkout.busy)"
                @click="refreshStatus"
              >
                {{ checkout.busy === 'refresh' ? 'Refreshing…' : 'Refresh' }}
              </button>
            </template>
            <template v-else-if="checkout.phase === 'failed'">
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
                :disabled="Boolean(checkout.busy)"
                @click="retryPayment"
              >
                {{ checkout.busy === 'retry' ? 'Sending prompt…' : 'Try again' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
                @click="trackOrder"
              >
                Track this order
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
                @click="trackOrder"
              >
                Track this order
              </button>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
                @click="buyAnother"
              >
                Buy another bundle
              </button>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
    </div>
    </section>

    <footer class="border-t border-ink-800 bg-ink-900/60">
      <div class="page-wrap grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div class="sm:col-span-2">
          <div class="flex items-center gap-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-sun-400 font-display text-lg font-black text-ink-950">
              {{ storeInitial }}
            </span>
            <p class="font-display text-lg font-bold text-mist-50">{{ store?.name || 'Agent store' }}</p>
          </div>
          <p class="mt-3 max-w-sm text-sm text-mist-400">
            {{ store?.description || 'Data bundles for every network, paid with Mobile Money.' }}
          </p>
          <p v-if="store?.agentName" class="mt-2 text-xs text-mist-500">Sold by {{ store.agentName }}</p>
        </div>

        <div>
          <h3 class="font-display text-sm font-bold text-mist-100">Shop bundles</h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <button type="button" class="text-mist-400 transition-colors duration-150 hover:text-sun-300" @click="scrollToBundles">
                All bundles
              </button>
            </li>
            <li v-for="network in availableNetworks" :key="network.id">
              <button
                type="button"
                class="text-mist-400 transition-colors duration-150 hover:text-sun-300"
                @click="jumpToNetwork(network.id)"
              >
                {{ network.name }} bundles
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="font-display text-sm font-bold text-mist-100">Contact the agent</h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li v-if="whatsappUrl">
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="text-mist-400 transition-colors duration-150 hover:text-sun-300"
              >
                Chat on WhatsApp
              </a>
            </li>
            <li v-if="callUrl">
              <a :href="callUrl" class="num text-mist-400 transition-colors duration-150 hover:text-sun-300">
                Call {{ formatPhone(agentPhone) }}
              </a>
            </li>
            <li v-if="!whatsappUrl && !callUrl" class="text-mist-500">Contact details not added yet.</li>
          </ul>
        </div>
      </div>

      <div class="border-t border-ink-800">
        <div class="page-wrap flex flex-col gap-1 py-5 text-xs text-mist-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {{ year }} {{ store?.name || 'Agent store' }}. All prices in Ghana cedis.</p>
          <p>Guest checkout · Mobile Money</p>
        </div>
      </div>
    </footer>

    <WhatsAppButton
      :phone="store?.agentPhone || supportPhone"
      :message="`Hello ${store?.name || 'there'}, I want to buy data.`"
      label="Chat with us"
      hint="We reply fast on WhatsApp"
    />
  </div>
</template>
