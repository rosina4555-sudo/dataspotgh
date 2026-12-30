<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { isValidPhone } from '@/lib/orders'
import { api } from '@/lib/api'
import { saveSession } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { openPaystackPopup } from '@/lib/paystack'

const route = useRoute()
const router = useRouter()
const form = reactive({
  name: '',
  email: '',
  phone: '',
  password: '',
  accountType: route.query.type === 'agent' ? 'agent' : 'user',
})

watch(
  () => route.query.type,
  (value) => {
    if (value === 'agent') form.accountType = 'agent'
  },
)
const errors = reactive({ name: '', email: '', phone: '', password: '' })
const submitting = ref(false)
const submitError = ref('')
const done = ref(false)
const payment = ref(null)
const registration = ref({ free: true, price_pesewas: 0, price: 0 })
const registrationLoaded = ref(false)
let popupHandle = null

const agentIsPaid = computed(
  () => registrationLoaded.value && !registration.value.free && Number(registration.value.price_pesewas) > 0,
)
const agentPriceLabel = computed(() => formatCedis(registration.value.price))
const submitLabel = computed(() => {
  if (submitting.value) {
    if (form.accountType !== 'agent') return 'Creating account…'
    return agentIsPaid.value ? 'Starting payment…' : 'Creating agent account…'
  }
  if (form.accountType !== 'agent') return 'Create account'
  if (!registrationLoaded.value) return 'Continue'
  return agentIsPaid.value
    ? `Continue to pay ${agentPriceLabel.value} and register`
    : 'Create free agent account'
})

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate() {
  errors.name = form.name.trim().length >= 2 ? '' : 'Enter your full name.'
  errors.email = emailPattern.test(form.email.trim()) ? '' : 'Enter a valid email address.'
  errors.phone = isValidPhone(form.phone)
    ? ''
    : 'Enter a valid 10-digit number, for example 024 000 0000.'
  errors.password = form.password.length >= 6 ? '' : 'Use at least 6 characters.'
  return !errors.name && !errors.email && !errors.phone && !errors.password
}

async function submit() {
  if (submitting.value || payment.value) return
  if (!validate()) return
  submitting.value = true
  submitError.value = ''
  try {
    const session = await api.signup({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone,
      password: form.password,
      account_type: form.accountType,
    })
    if (session.requires_payment && session.registration) {
      startAgentPayment(session.registration)
      return
    }
    saveSession(session)
    form.password = ''
    await router.push('/dashboard')
  } catch (error) {
    submitError.value = error.message
  } finally {
    submitting.value = false
  }
}

function closePopup() {
  popupHandle?.cancel()
  popupHandle = null
}

function startAgentPayment(registration) {
  closePopup()
  payment.value = {
    data: registration,
    phase: registration.status === 'success' ? 'success' : registration.accessCode ? 'prompt' : 'failed',
    busy: '',
    notice: '',
    error: '',
  }
  if (payment.value.phase === 'prompt') openAgentPrompt()
}

function openAgentPrompt() {
  const current = payment.value
  if (!current?.data?.accessCode) return
  closePopup()
  try {
    popupHandle = openPaystackPopup(current.data.accessCode, {
      onSuccess() {
        handleAgentPaymentSuccess()
      },
      onCancel() {
        handleAgentPaymentCancel()
      },
      onError(err) {
        handleAgentPaymentError(err)
      },
    })
  } catch {
    current.phase = 'failed'
    current.error = 'Could not open the payment window. Please try again.'
  }
}

async function handleAgentPaymentSuccess() {
  const current = payment.value
  if (!current) return
  popupHandle = null
  current.busy = 'verify'
  current.error = ''
  current.notice = 'Payment received. Confirming your agent account…'
  try {
    const result = await api.verifyAgentSignup(current.data.reference)
    if (payment.value !== current) return
    saveSession(result)
    form.password = ''
    payment.value = null
    await router.push('/dashboard')
  } catch (err) {
    if (payment.value !== current) return
    current.phase = 'delayed'
    if (err.status === 409) {
      current.notice = 'Payment received. Waiting for Paystack to confirm…'
    } else {
      current.notice = ''
      current.error = err.message
    }
  } finally {
    if (payment.value === current) current.busy = ''
  }
}

function handleAgentPaymentCancel() {
  const current = payment.value
  if (!current) return
  popupHandle = null
  current.phase = 'failed'
  current.notice = ''
  current.error = 'Payment was cancelled. No agent account was created.'
}

function handleAgentPaymentError(err) {
  const current = payment.value
  if (!current) return
  popupHandle = null
  current.phase = 'failed'
  current.notice = ''
  current.error = err?.message || 'Could not complete the payment. Please try again.'
}

async function verifyAgentPayment() {
  const current = payment.value
  if (!current || current.busy) return
  current.busy = 'verify'
  current.error = ''
  try {
    const result = await api.verifyAgentSignup(current.data.reference)
    if (payment.value !== current) return
    saveSession(result)
    form.password = ''
    payment.value = null
    await router.push('/dashboard')
  } catch (err) {
    if (payment.value !== current) return
    if (err.status === 409) {
      current.phase = 'delayed'
      current.notice = 'Paystack has not confirmed this payment yet. Check your phone and try again.'
      current.error = ''
    } else {
      current.error = err.message
    }
  } finally {
    if (payment.value === current) current.busy = ''
  }
}

function retryAgentPayment() {
  closePopup()
  payment.value = null
  submit()
}

function cancelAgentPayment() {
  closePopup()
  payment.value = null
  submitError.value = 'Payment cancelled. No agent account was created.'
}

onMounted(async () => {
  try {
    const data = await api.agentRegistration()
    const info = data?.agent_registration
    if (info) {
      registration.value = {
        free: Boolean(info.free),
        price_pesewas: Number(info.price_pesewas) || 0,
        price: Number(info.price) || 0,
      }
    }
  } catch {
    // Keep the free default if pricing cannot be loaded.
  } finally {
    registrationLoaded.value = true
  }
})

onUnmounted(closePopup)
</script>

<template>
  <section class="py-10 sm:py-16">
    <div class="page-wrap">
      <div class="mx-auto w-full max-w-md">
        <RouterLink
          to="/#bundles"
          class="flex items-center justify-between gap-3 rounded-2xl border border-mint-400/40 bg-mint-400/10 px-5 py-4 transition-colors duration-150 hover:border-mint-400/70"
        >
          <span>
            <span class="block text-sm font-bold text-mist-50">Want to buy now?</span>
            <span class="block text-sm text-mint-400">Skip sign up and buy directly</span>
          </span>
          <svg
            viewBox="0 0 24 24"
            class="size-5 shrink-0 text-mint-400"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
          </svg>
        </RouterLink>

        <div
          class="mt-5 rounded-3xl border border-ink-700 bg-ink-900 p-6 sm:p-8"
        >
          <template v-if="!done">
            <div class="flex justify-center" aria-hidden="true">
              <svg viewBox="0 0 180 120" class="h-24 w-auto">
                <rect x="48" y="10" width="70" height="100" rx="12" fill="#ffd12e" />
                <rect x="56" y="20" width="54" height="80" rx="8" fill="#182232" />
                <circle cx="83" cy="45" r="11" fill="#ffd12e" />
                <path d="M67 70a16 16 0 0 1 32 0z" fill="#ffd12e" />
                <rect x="68" y="78" width="30" height="5" rx="2.5" fill="#cfd9ea" />
                <rect x="74" y="88" width="18" height="5" rx="2.5" fill="#ffd12e" />
                <circle cx="36" cy="88" r="16" fill="#3ddc97" />
                <path
                  d="M29 88l5 5 9-10"
                  fill="none"
                  stroke="#101828"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <circle cx="140" cy="34" r="8" fill="#2f6da8" />
                <circle cx="148" cy="72" r="5" fill="#e11d2e" />
              </svg>
            </div>

            <h1 class="mt-5 font-display text-2xl font-bold text-mist-50 sm:text-3xl">
              Create account
            </h1>
            <p class="mt-1.5 text-sm text-mist-300">
              Save your numbers, see your orders, and get new offers first.
            </p>

            <div class="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-ink-700 bg-ink-950/50 p-1.5" role="group" aria-label="Account type">
              <button
                type="button"
                class="rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-150"
                :class="form.accountType === 'user' ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:text-mist-50'"
                :aria-pressed="form.accountType === 'user'"
                @click="form.accountType = 'user'"
              >
                Customer
              </button>
              <button
                type="button"
                class="rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-150"
                :class="form.accountType === 'agent' ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:text-mist-50'"
                :aria-pressed="form.accountType === 'agent'"
                @click="form.accountType = 'agent'"
              >
                Agent
              </button>
            </div>
            <p v-if="form.accountType === 'agent'" class="mt-2 text-xs text-mist-400">
              Agent accounts can create a storefront, set bundle prices and earn profit on every sale.
              <span v-if="registrationLoaded" class="font-semibold text-mist-200">
                {{ agentIsPaid ? `One-time fee: ${agentPriceLabel}.` : 'Free to join.' }}
              </span>
            </p>

            <form class="mt-6 space-y-4" novalidate @submit.prevent="submit">
              <div>
                <label for="signup-name" class="block text-sm font-medium text-mist-200">
                  Full name
                </label>
                <input
                  id="signup-name"
                  v-model="form.name"
                  type="text"
                  name="name"
                  autocomplete="name"
                  placeholder="e.g. Ama Mensah"
                  class="field mt-1.5"
                  :class="{ 'field-error': errors.name }"
                  :aria-invalid="Boolean(errors.name)"
                  aria-describedby="signup-name-error"
                  @input="errors.name = ''"
                />
                <p v-if="errors.name" id="signup-name-error" class="mt-1.5 text-sm text-red-300">
                  {{ errors.name }}
                </p>
              </div>

              <div>
                <label for="signup-email" class="block text-sm font-medium text-mist-200">
                  Email
                </label>
                <input
                  id="signup-email"
                  v-model="form.email"
                  type="email"
                  name="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  class="field mt-1.5"
                  :class="{ 'field-error': errors.email }"
                  :aria-invalid="Boolean(errors.email)"
                  aria-describedby="signup-email-error"
                  @input="errors.email = ''"
                />
                <p v-if="errors.email" id="signup-email-error" class="mt-1.5 text-sm text-red-300">
                  {{ errors.email }}
                </p>
              </div>

              <div>
                <label for="signup-phone" class="block text-sm font-medium text-mist-200">
                  Phone number
                </label>
                <input
                  id="signup-phone"
                  v-model="form.phone"
                  type="tel"
                  inputmode="tel"
                  name="phone"
                  autocomplete="tel"
                  placeholder="024 000 0000"
                  class="field num mt-1.5"
                  :class="{ 'field-error': errors.phone }"
                  :aria-invalid="Boolean(errors.phone)"
                  aria-describedby="signup-phone-error"
                  @input="errors.phone = ''"
                />
                <p v-if="errors.phone" id="signup-phone-error" class="mt-1.5 text-sm text-red-300">
                  {{ errors.phone }}
                </p>
              </div>

              <div>
                <label for="signup-password" class="block text-sm font-medium text-mist-200">
                  Password
                </label>
                <input
                  id="signup-password"
                  v-model="form.password"
                  type="password"
                  name="password"
                  autocomplete="new-password"
                  placeholder="At least 6 characters"
                  class="field mt-1.5"
                  :class="{ 'field-error': errors.password }"
                  :aria-invalid="Boolean(errors.password)"
                  aria-describedby="signup-password-error"
                  @input="errors.password = ''"
                />
                <p
                  v-if="errors.password"
                  id="signup-password-error"
                  class="mt-1.5 text-sm text-red-300"
                >
                  {{ errors.password }}
                </p>
              </div>

              <p v-if="submitError" class="text-sm text-red-300" role="alert">{{ submitError }}</p>

              <div v-if="payment" class="rounded-2xl border border-sun-400/40 bg-sun-400/10 p-4">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p class="text-sm font-bold text-mist-50">Agent registration payment</p>
                    <p class="mt-1 text-sm text-mist-300">
                      Pay {{ formatCedis(payment.data.amount) }} once to activate your agent account.
                    </p>
                  </div>
                  <span class="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold tracking-wider text-mist-200 uppercase">
                    Mobile Money
                  </span>
                </div>

                <p v-if="payment.notice" class="mt-3 text-sm text-mist-200" role="status">{{ payment.notice }}</p>
                <p v-if="payment.error" class="mt-3 text-sm text-red-300" role="alert">{{ payment.error }}</p>
                <p v-if="payment.phase === 'prompt'" class="mt-3 text-xs leading-relaxed text-mist-400">
                  Approve the prompt in the Paystack window. If the window closed, reopen it below.
                </p>

                <div class="mt-4 flex flex-col gap-2 sm:flex-row">
                  <template v-if="payment.phase === 'prompt'">
                    <button
                      type="button"
                      class="flex-1 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300"
                      @click="openAgentPrompt"
                    >
                      Reopen payment window
                    </button>
                    <button
                      type="button"
                      class="rounded-xl border border-ink-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-ink-800"
                      @click="cancelAgentPayment"
                    >
                      Cancel
                    </button>
                  </template>
                  <template v-else-if="payment.phase === 'delayed'">
                    <button
                      type="button"
                      class="flex-1 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60"
                      :disabled="Boolean(payment.busy)"
                      @click="verifyAgentPayment"
                    >
                      {{ payment.busy === 'verify' ? 'Verifying…' : 'Verify payment' }}
                    </button>
                    <button
                      type="button"
                      class="rounded-xl border border-ink-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-ink-800"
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
                      class="rounded-xl border border-ink-600 px-4 py-2.5 text-sm font-semibold text-mist-200 hover:bg-ink-800"
                      @click="cancelAgentPayment"
                    >
                      Cancel
                    </button>
                  </template>
                </div>
              </div>

              <button
                v-if="!payment"
                type="submit"
                class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sun-400 px-6 py-3.5 text-base font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500 disabled:opacity-60"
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
                {{ submitLabel }}
              </button>
            </form>

            <p class="mt-5 text-center text-sm text-mist-400">
              Already have an account?
              <RouterLink to="/login" class="font-semibold text-sun-400 hover:text-sun-300">
                Sign in
              </RouterLink>
            </p>
          </template>

          <template v-else>
            <span class="grid size-11 place-items-center rounded-xl bg-mint-400/15 text-mint-400">
              <svg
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
            </span>
            <h1 class="mt-4 font-display text-2xl font-bold text-mist-50 sm:text-3xl">
              Account created
            </h1>
            <p class="mt-2 leading-relaxed text-mist-300">
              Your account is ready. Your personal dashboard is coming soon; you can buy a bundle as a guest in the meantime.
            </p>
            <div class="mt-6 flex flex-col gap-3 sm:flex-row">
              <RouterLink
                to="/#bundles"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-center text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
              >
                Buy a bundle as guest
              </RouterLink>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800"
                @click="done = false"
              >
                Back to form
              </button>
            </div>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>
