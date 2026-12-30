<script setup>
import { onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { clearSession, getSession, updateSessionUser } from '@/lib/auth'
import { formatCedis } from '@/lib/format'
import { formatPhone, isValidPhone } from '@/lib/orders'
import { useAgentUpgrade } from '@/lib/useAgentUpgrade'

const router = useRouter()
const profile = reactive({ name: '', email: '', phone: '' })
const profileErrors = reactive({ name: '', email: '', phone: '' })
const profileSaving = ref(false)
const profileError = ref('')
const profileSuccess = ref('')

const password = reactive({ current: '', next: '', confirm: '' })
const passwordErrors = reactive({ current: '', next: '', confirm: '' })
const passwordSaving = ref(false)
const passwordError = ref('')
const passwordSuccess = ref('')

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const myRole = ref(getSession()?.user?.role ?? 'user')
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
} = useAgentUpgrade(async (user) => {
  myRole.value = user.role
  await router.push({ name: 'dashboard-agent-store' })
})

function fillProfile(user) {
  profile.name = user?.name ?? ''
  profile.email = user?.email ?? ''
  profile.phone = user?.phone ?? ''
  if (user?.role) myRole.value = user.role
}

onMounted(async () => {
  const session = getSession()
  if (!session) {
    await router.replace('/login')
    return
  }
  fillProfile(session.user)
  try {
    const result = await api.me(session.token)
    if (result.user) {
      updateSessionUser(result.user)
      fillProfile(result.user)
    }
  } catch {
    // Keep the session copy if the refresh fails.
  }
})

async function saveProfile() {
  if (profileSaving.value) return
  profileErrors.name = profile.name.trim().length >= 2 ? '' : 'Enter your full name.'
  profileErrors.email = emailPattern.test(profile.email.trim()) ? '' : 'Enter a valid email address.'
  profileErrors.phone = isValidPhone(profile.phone) ? '' : 'Enter a valid 10-digit number, for example 024 000 0000.'
  profileError.value = ''
  profileSuccess.value = ''
  if (profileErrors.name || profileErrors.email || profileErrors.phone) return

  profileSaving.value = true
  try {
    const result = await api.accountUpdateProfile(getSession().token, {
      name: profile.name.trim(),
      email: profile.email.trim().toLowerCase(),
      phone: profile.phone.replace(/\D/g, ''),
    })
    updateSessionUser(result.user)
    fillProfile(result.user)
    profileSuccess.value = 'Profile updated.'
  } catch (err) {
    if (err.status === 401) {
      clearSession()
      await router.replace('/login')
      return
    }
    profileError.value = err.message
  } finally {
    profileSaving.value = false
  }
}

async function savePassword() {
  if (passwordSaving.value) return
  passwordErrors.current = password.current ? '' : 'Enter your current password.'
  passwordErrors.next = password.next.length >= 6 ? '' : 'Use at least 6 characters.'
  passwordErrors.confirm = password.confirm === password.next ? '' : 'Passwords do not match.'
  passwordError.value = ''
  passwordSuccess.value = ''
  if (passwordErrors.current || passwordErrors.next || passwordErrors.confirm) return

  passwordSaving.value = true
  try {
    await api.accountChangePassword(getSession().token, {
      current_password: password.current,
      new_password: password.next,
    })
    password.current = ''
    password.next = ''
    password.confirm = ''
    passwordSuccess.value = 'Password updated.'
  } catch (err) {
    if (err.status === 401) {
      clearSession()
      await router.replace('/login')
      return
    }
    passwordError.value = err.message
  } finally {
    passwordSaving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <section v-if="myRole === 'agent'" class="dash-card dash-card-bar flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div>
        <p class="text-[11px] font-semibold tracking-[0.16em] text-mint-400 uppercase">Agent account</p>
        <h2 class="mt-1 font-display text-lg font-bold text-white">Your store is ready</h2>
        <p class="mt-1 text-sm text-mist-400">Set your bundle prices and manage your earnings.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink
          :to="{ name: 'dashboard-agent-store' }"
          class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300"
        >
          Open my store
        </RouterLink>
        <RouterLink
          :to="{ name: 'dashboard-agent-earnings' }"
          class="rounded-xl border border-dash-600 px-4 py-2.5 text-sm font-semibold text-mist-200 transition hover:bg-dash-800"
        >
          Earnings
        </RouterLink>
      </div>
    </section>

    <section v-else-if="myRole === 'user'" class="dash-card dash-card-bar p-5 sm:p-6">
      <p class="text-[11px] font-semibold tracking-[0.16em] text-sun-400 uppercase">Become an agent</p>
      <h2 class="mt-1 font-display text-lg font-bold text-white">Sell data with your own storefront</h2>
      <p class="mt-1 text-sm text-mist-400">
        Create a store, set your prices above the base price and earn the profit on every sale. No approval needed.
      </p>
      <p v-if="agentError" class="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
        {{ agentError }}
      </p>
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
      <button
        v-if="!agentPayment"
        type="button"
        class="mt-4 rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
        :disabled="agentUpgrading"
        @click="becomeAgent"
      >
        {{ agentUpgrading ? (agentIsPaid ? 'Starting payment…' : 'Activating…') : agentIsPaid ? `Pay ${agentPriceLabel} and become an agent` : 'Become an agent' }}
      </button>
    </section>

    <section class="dash-card dash-card-bar p-5 sm:p-6">
      <h2 class="font-display text-lg font-bold text-white">Profile details</h2>
      <p class="mt-1 text-sm text-mist-400">Used for your account and prefilled when you buy data.</p>

      <form class="mt-5 grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="saveProfile">
        <div class="sm:col-span-2">
          <label for="profile-name" class="block text-sm font-medium text-mist-200">Full name</label>
          <input
            id="profile-name"
            v-model="profile.name"
            type="text"
            name="name"
            autocomplete="name"
            class="field mt-1.5"
            :class="{ 'field-error': profileErrors.name }"
            :aria-invalid="Boolean(profileErrors.name)"
            @input="profileErrors.name = ''; profileSuccess = ''"
          />
          <p v-if="profileErrors.name" class="mt-1.5 text-sm text-red-300">{{ profileErrors.name }}</p>
        </div>

        <div>
          <label for="profile-email" class="block text-sm font-medium text-mist-200">Email</label>
          <input
            id="profile-email"
            v-model="profile.email"
            type="email"
            name="email"
            autocomplete="email"
            class="field mt-1.5"
            :class="{ 'field-error': profileErrors.email }"
            :aria-invalid="Boolean(profileErrors.email)"
            @input="profileErrors.email = ''; profileSuccess = ''"
          />
          <p v-if="profileErrors.email" class="mt-1.5 text-sm text-red-300">{{ profileErrors.email }}</p>
        </div>

        <div>
          <label for="profile-phone" class="block text-sm font-medium text-mist-200">Phone number</label>
          <input
            id="profile-phone"
            v-model="profile.phone"
            type="tel"
            inputmode="tel"
            name="phone"
            autocomplete="tel"
            class="field num mt-1.5"
            :class="{ 'field-error': profileErrors.phone }"
            :aria-invalid="Boolean(profileErrors.phone)"
            @input="profileErrors.phone = ''; profileSuccess = ''"
          />
          <p v-if="profileErrors.phone" class="mt-1.5 text-sm text-red-300">{{ profileErrors.phone }}</p>
          <p v-if="profile.phone && isValidPhone(profile.phone)" class="mt-1.5 text-xs text-mist-400">
            {{ formatPhone(profile.phone) }}
          </p>
        </div>

        <p v-if="profileError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200 sm:col-span-2" role="alert">
          {{ profileError }}
        </p>
        <p v-if="profileSuccess" class="rounded-xl border border-mint-400/40 bg-mint-400/10 px-3.5 py-3 text-sm text-mint-400 sm:col-span-2" role="status">
          {{ profileSuccess }}
        </p>

        <div class="sm:col-span-2">
          <button
            type="submit"
            class="rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
            :disabled="profileSaving"
          >
            {{ profileSaving ? 'Saving…' : 'Save profile' }}
          </button>
        </div>
      </form>
    </section>

    <section class="dash-card dash-card-bar p-5 sm:p-6">
      <h2 class="font-display text-lg font-bold text-white">Change password</h2>
      <p class="mt-1 text-sm text-mist-400">Use at least 6 characters for your new password.</p>

      <form class="mt-5 grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="savePassword">
        <div class="sm:col-span-2">
          <label for="current-password" class="block text-sm font-medium text-mist-200">Current password</label>
          <input
            id="current-password"
            v-model="password.current"
            type="password"
            name="current-password"
            autocomplete="current-password"
            class="field mt-1.5"
            :class="{ 'field-error': passwordErrors.current }"
            :aria-invalid="Boolean(passwordErrors.current)"
            @input="passwordErrors.current = ''; passwordSuccess = ''"
          />
          <p v-if="passwordErrors.current" class="mt-1.5 text-sm text-red-300">{{ passwordErrors.current }}</p>
        </div>

        <div>
          <label for="new-password" class="block text-sm font-medium text-mist-200">New password</label>
          <input
            id="new-password"
            v-model="password.next"
            type="password"
            name="new-password"
            autocomplete="new-password"
            class="field mt-1.5"
            :class="{ 'field-error': passwordErrors.next }"
            :aria-invalid="Boolean(passwordErrors.next)"
            @input="passwordErrors.next = ''; passwordSuccess = ''"
          />
          <p v-if="passwordErrors.next" class="mt-1.5 text-sm text-red-300">{{ passwordErrors.next }}</p>
        </div>

        <div>
          <label for="confirm-password" class="block text-sm font-medium text-mist-200">Confirm new password</label>
          <input
            id="confirm-password"
            v-model="password.confirm"
            type="password"
            name="confirm-password"
            autocomplete="new-password"
            class="field mt-1.5"
            :class="{ 'field-error': passwordErrors.confirm }"
            :aria-invalid="Boolean(passwordErrors.confirm)"
            @input="passwordErrors.confirm = ''; passwordSuccess = ''"
          />
          <p v-if="passwordErrors.confirm" class="mt-1.5 text-sm text-red-300">{{ passwordErrors.confirm }}</p>
        </div>

        <p v-if="passwordError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200 sm:col-span-2" role="alert">
          {{ passwordError }}
        </p>
        <p v-if="passwordSuccess" class="rounded-xl border border-mint-400/40 bg-mint-400/10 px-3.5 py-3 text-sm text-mint-400 sm:col-span-2" role="status">
          {{ passwordSuccess }}
        </p>

        <div class="sm:col-span-2">
          <button
            type="submit"
            class="rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
            :disabled="passwordSaving"
          >
            {{ passwordSaving ? 'Updating…' : 'Update password' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>
