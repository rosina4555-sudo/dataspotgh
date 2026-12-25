<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { saveSession } from '@/lib/auth'

const route = useRoute()
const router = useRouter()
const form = reactive({ identifier: '', password: '' })
const errors = reactive({ identifier: '', password: '' })
const showPassword = ref(false)
const submitting = ref(false)
const submitError = ref('')
const done = ref(false)

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function normalizePhone(value) {
  let digits = String(value).replace(/\D/g, '')
  if (digits.startsWith('233') && digits.length === 12) digits = '0' + digits.slice(3)
  return digits
}

function validate() {
  const value = form.identifier.trim()
  if (value.includes('@')) {
    errors.identifier = emailPattern.test(value) ? '' : 'Enter a valid email address.'
  } else {
    errors.identifier = /^0\d{9}$/.test(normalizePhone(value)) ? '' : 'Enter a valid phone number, for example 0241234567.'
  }
  errors.password = form.password.length >= 6 ? '' : 'Use at least 6 characters.'
  return !errors.identifier && !errors.password
}

async function submit() {
  if (submitting.value) return
  if (!validate()) return
  submitting.value = true
  submitError.value = ''
  try {
    const session = await api.login({
      email: form.identifier.trim(),
      password: form.password,
    })
    saveSession(session)
    form.password = ''
    if (session.user?.role === 'admin') {
      await router.push(typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/admin') ? route.query.redirect : '/admin')
      return
    }
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/dashboard') ? route.query.redirect : '/dashboard'
    await router.push(redirect)
  } catch (error) {
    submitError.value = error.message
  } finally {
    submitting.value = false
  }
}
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
            <span class="block text-sm text-mint-400">Skip login and buy directly</span>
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

        <div class="mt-5 rounded-3xl border border-ink-700 bg-ink-900 p-6 sm:p-8">
          <template v-if="!done">
            <div class="flex justify-center" aria-hidden="true">
              <svg viewBox="0 0 180 120" class="h-24 w-auto">
                <circle cx="90" cy="60" r="46" fill="#1e2939" />
                <rect x="60" y="24" width="60" height="86" rx="12" fill="#ffd12e" />
                <rect x="68" y="34" width="44" height="66" rx="8" fill="#182232" />
                <rect x="78" y="48" width="24" height="20" rx="5" fill="#ffd12e" />
                <path
                  d="M82 48v-5a8 8 0 0 1 16 0v5"
                  fill="none"
                  stroke="#ffd12e"
                  stroke-width="3"
                />
                <circle cx="90" cy="58" r="3" fill="#182232" />
                <rect x="78" y="76" width="24" height="5" rx="2.5" fill="#cfd9ea" />
                <rect x="84" y="86" width="12" height="5" rx="2.5" fill="#ffd12e" />
                <circle cx="36" cy="40" r="8" fill="#2f6da8" />
                <circle cx="146" cy="84" r="6" fill="#e11d2e" />
              </svg>
            </div>

            <h1 class="mt-5 font-display text-2xl font-bold text-mist-50 sm:text-3xl">
              Welcome back
            </h1>
            <p class="mt-1.5 text-sm text-mist-300">Sign in to your account.</p>

            <form class="mt-6 space-y-4" novalidate @submit.prevent="submit">
              <div>
                <label for="login-identifier" class="block text-sm font-medium text-mist-200">
                  Email or phone number
                </label>
                <input
                  id="login-identifier"
                  v-model="form.identifier"
                  type="text"
                  name="identifier"
                  autocomplete="username"
                  placeholder="you@example.com or 0241234567"
                  class="field mt-1.5"
                  :class="{ 'field-error': errors.identifier }"
                  :aria-invalid="Boolean(errors.identifier)"
                  aria-describedby="login-identifier-error"
                  @input="errors.identifier = ''"
                />
                <p v-if="errors.identifier" id="login-identifier-error" class="mt-1.5 text-sm text-red-300">
                  {{ errors.identifier }}
                </p>
              </div>

              <div>
                <label for="login-password" class="block text-sm font-medium text-mist-200">
                  Password
                </label>
                <div class="relative mt-1.5">
                  <input
                    id="login-password"
                    v-model="form.password"
                    :type="showPassword ? 'text' : 'password'"
                    name="password"
                    autocomplete="current-password"
                    placeholder="Your password"
                    class="field pr-12"
                    :class="{ 'field-error': errors.password }"
                    :aria-invalid="Boolean(errors.password)"
                    aria-describedby="login-password-error"
                    @input="errors.password = ''"
                  />
                  <button
                    type="button"
                    class="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-mist-400 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    :aria-pressed="showPassword"
                    @click="showPassword = !showPassword"
                  >
                    <svg
                      v-if="showPassword"
                      viewBox="0 0 24 24"
                      class="size-5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 6.2A9.7 9.7 0 0 1 12 6c5 0 8.5 4 9.5 6-.5 1-1.4 2.2-2.6 3.3" />
                      <path d="M6.3 7.6C4.4 9 3.1 10.8 2.5 12c1 2 4.5 6 9.5 6 1.4 0 2.6-.3 3.7-.8" />
                    </svg>
                    <svg
                      v-else
                      viewBox="0 0 24 24"
                      class="size-5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2.5 12C3.5 10 7 6 12 6s8.5 4 9.5 6c-1 2-4.5 6-9.5 6s-8.5-4-9.5-6z" />
                      <circle cx="12" cy="12" r="2.5" />
                    </svg>
                  </button>
                </div>
                <p
                  v-if="errors.password"
                  id="login-password-error"
                  class="mt-1.5 text-sm text-red-300"
                >
                  {{ errors.password }}
                </p>
              </div>

              <p v-if="submitError" class="text-sm text-red-300" role="alert">{{ submitError }}</p>

              <button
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
                {{ submitting ? 'Signing in…' : 'Sign in' }}
              </button>
            </form>

            <p class="mt-5 text-center text-sm text-mist-400">
              New to DataSpot GH?
              <RouterLink to="/signup" class="font-semibold text-sun-400 hover:text-sun-300">
                Create account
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
              You are signed in
            </h1>
            <p class="mt-2 leading-relaxed text-mist-300">
              Your account session is ready. Your personal dashboard is coming soon; you can buy a bundle as a guest in the meantime.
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
