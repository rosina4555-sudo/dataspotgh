<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { getSession } from '@/lib/auth'
import {
  activeCodesOf,
  closePromoRedeem,
  loadPromoStatus,
  openPromoRedeem,
  promoState,
  roundLabel,
} from '@/lib/promo'

const code = ref('')
const phone = ref('')
const submitting = ref(false)
const error = ref('')
const result = ref(null)
const codeInput = ref(null)
const blockedPaste = ref(false)

const qualifiedCodes = computed(() => activeCodesOf(promoState.data).filter((item) => item.qualified))
const hasQualifiedCode = computed(() => qualifiedCodes.value.length > 0)
const bestCode = computed(() => qualifiedCodes.value[0] ?? null)
const showDialog = computed(() => promoState.redeemOpen && hasQualifiedCode.value)

function normalizeCode(value) {
  return String(value ?? '')
    .toUpperCase()
    .replace(/\s+/g, '')
}

function onCodeInput(event) {
  blockedPaste.value = false
  code.value = normalizeCode(event.target.value)
}

function onPasteBlocked() {
  blockedPaste.value = true
}

function onCodeKeydown(event) {
  const key = String(event.key ?? '').toLowerCase()
  if ((event.ctrlKey || event.metaKey) && key === 'v') {
    event.preventDefault()
    onPasteBlocked()
    return
  }
  if (event.shiftKey && key === 'insert') {
    event.preventDefault()
    onPasteBlocked()
  }
}

function close() {
  closePromoRedeem()
}

async function submit() {
  if (submitting.value) return
  const cleanCode = normalizeCode(code.value)
  const cleanPhone = String(phone.value ?? '').trim()
  if (!cleanCode) {
    error.value = 'Enter the promo code.'
    return
  }
  if (!cleanPhone) {
    error.value = 'Enter the number that will get the free data.'
    return
  }
  const token = getSession()?.token
  if (!token) {
    error.value = 'Your session ended. Sign in again.'
    return
  }

  submitting.value = true
  error.value = ''
  try {
    result.value = await api.promoRedeem(token, { code: cleanCode, phone: cleanPhone })
    await loadPromoStatus({ force: true })
  } catch (err) {
    error.value = err.message || 'Could not redeem the code. Check the code and try again.'
  } finally {
    submitting.value = false
  }
}

function onKeydown(event) {
  if (event.key === 'Escape' && promoState.redeemOpen) close()
}

watch(
  () => promoState.redeemOpen,
  async (open) => {
    if (!open) return
    error.value = ''
    result.value = null
    code.value = ''
    blockedPaste.value = false
    phone.value = String(getSession()?.user?.phone ?? '')
    await loadPromoStatus({ force: true })
    await nextTick()
    codeInput.value?.focus()
  },
)

watch(showDialog, (open) => {
  if (!open && promoState.redeemOpen) close()
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <button
    v-if="hasQualifiedCode && !promoState.redeemOpen"
    type="button"
    class="promo-fab"
    aria-haspopup="dialog"
    aria-label="Redeem promo code"
    @click="openPromoRedeem"
  >
    <span class="promo-fab-dot" aria-hidden="true"></span>
    <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
      <path d="M2.5 7.5h19V12h-19z" />
      <path d="M12 7.5V21" />
      <path d="M12 7.5C10.5 4.5 6 4.5 6 6.8 6 8.4 9 7.5 12 7.5z" />
      <path d="M12 7.5C13.5 4.5 18 4.5 18 6.8 18 8.4 15 7.5 12 7.5z" />
    </svg>
    <span>Redeem code</span>
  </button>

  <Teleport to="body">
    <Transition name="promo-dialog">
      <div
        v-if="showDialog"
        class="dash-scope fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink-950/80 p-4 backdrop-blur-sm"
        @click.self="close"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="promo-redeem-title"
          class="w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 sm:p-7"
        >
          <div class="flex items-start justify-between gap-4">
            <span
              class="grid size-11 place-items-center rounded-xl"
              :class="result ? 'bg-grass-500/15 text-grass-400' : 'bg-sun-400/15 text-sun-400'"
              aria-hidden="true"
            >
              <svg v-if="result" viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              <svg v-else viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
                <path d="M2.5 7.5h19V12h-19z" />
                <path d="M12 7.5V21" />
                <path d="M12 7.5C10.5 4.5 6 4.5 6 6.8 6 8.4 9 7.5 12 7.5z" />
                <path d="M12 7.5C13.5 4.5 18 4.5 18 6.8 18 8.4 15 7.5 12 7.5z" />
              </svg>
            </span>
            <button
              type="button"
              class="grid size-9 place-items-center rounded-lg text-mist-400 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
              aria-label="Close"
              @click="close"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <template v-if="result">
            <div class="promo-success mt-4 px-4 py-5 text-center">
              <span class="promo-success-ring" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <p class="promo-success-kicker">Congratulations</p>
              <h2 id="promo-redeem-title" class="promo-success-title">Promo code redeemed!</h2>
              <p class="promo-success-reward">{{ result.promo?.rewardLabel }}</p>
              <p class="promo-success-text">
                {{ result.message || 'Your free data is on the way.' }}
              </p>
            </div>

            <dl class="promo-receipt mt-4 text-sm">
              <div class="flex items-center justify-between gap-4">
                <dt>Recipient number</dt>
                <dd class="num">{{ result.promo?.recipientPhone }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4 border-t promo-receipt-line pt-2.5">
                <dt>Order reference</dt>
                <dd class="num">{{ result.order?.ref }}</dd>
              </div>
            </dl>

            <div class="mt-5 flex flex-col gap-3 sm:flex-row">
              <RouterLink
                :to="{ name: 'dashboard-orders' }"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-center text-sm font-bold text-ink-950 hover:bg-sun-300"
                @click="close"
              >
                View orders
              </RouterLink>
              <button
                type="button"
                class="rounded-xl border border-ink-600 px-4 py-3 text-sm font-semibold text-mist-200 hover:bg-ink-800"
                @click="close"
              >
                Done
              </button>
            </div>
          </template>

          <template v-else>
            <h2 id="promo-redeem-title" class="mt-4 font-display text-2xl font-bold text-mist-50">
              Redeem promo code
            </h2>
            <p class="mt-1.5 text-sm text-mist-300">
              Enter the code from the channel and the number that will get the free data.
            </p>

            <div v-if="bestCode" class="mt-4 rounded-xl border border-ink-700 bg-ink-850 p-3.5">
              <p class="text-[10px] font-bold tracking-[0.14em] text-sun-400 uppercase">
                {{ roundLabel(bestCode.round) }} code is live
              </p>
              <p class="mt-1 text-sm font-bold text-mist-50">{{ bestCode.rewardLabel }}</p>
              <p class="mt-1 text-xs text-mist-300">
                You qualify with {{ bestCode.orders }}/{{ bestCode.minOrders }} paid orders. First come, first served.
              </p>
            </div>

            <form class="mt-5 space-y-4" @submit.prevent="submit">
              <label class="block">
                <span class="mb-1.5 block text-xs font-semibold text-mist-300">Promo code</span>
                <input
                  ref="codeInput"
                  :value="code"
                  type="text"
                  inputmode="text"
                  autocomplete="off"
                  autocorrect="off"
                  autocapitalize="characters"
                  spellcheck="false"
                  maxlength="16"
                  placeholder="DS-XXXXXXXX"
                  class="field num tracking-wider uppercase"
                  @input="onCodeInput"
                  @paste.prevent="onPasteBlocked"
                  @drop.prevent="onPasteBlocked"
                  @keydown="onCodeKeydown"
                />
                <span
                  class="mt-1.5 block text-[11px]"
                  :class="blockedPaste ? 'promo-paste-warn' : 'text-mist-400'"
                >
                  {{ blockedPaste ? 'Pasting is disabled. Type the code manually.' : 'Type the code manually.' }}
                </span>
              </label>

              <label class="block">
                <span class="mb-1.5 block text-xs font-semibold text-mist-300">Recipient number</span>
                <input
                  :value="phone"
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  placeholder="0241234567"
                  class="field num"
                  @input="phone = $event.target.value"
                />
                <span class="mt-1.5 block text-[11px] text-mist-400">
                  The free data goes to this number. It can be any number.
                </span>
              </label>

              <p
                v-if="error"
                class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200"
                role="alert"
              >
                {{ error }}
              </p>

              <button
                type="submit"
                class="w-full rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60"
                :disabled="submitting"
              >
                {{ submitting ? 'Redeeming…' : 'Redeem code' }}
              </button>
            </form>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.promo-fab {
  position: fixed;
  left: 1rem;
  bottom: 6.25rem;
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.25);
  background: linear-gradient(135deg, #ffd12e 0%, #ffb020 100%);
  padding: 0.75rem 1.05rem;
  color: #101828;
  font-size: 0.8125rem;
  font-weight: 800;
  box-shadow: 0 14px 32px rgb(255 176 32 / 0.35), 0 2px 8px rgb(0 0 0 / 0.3);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  animation: promo-fab-pulse 2.4s ease-in-out infinite;
}

.promo-fab:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 38px rgb(255 176 32 / 0.45), 0 4px 10px rgb(0 0 0 / 0.32);
}

.promo-fab:hover .promo-fab-dot {
  background: #fff;
}

.promo-fab-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: #b42318;
  box-shadow: 0 0 0 3px rgb(180 35 24 / 0.18);
  animation: promo-dot-blink 1.2s ease-in-out infinite;
}

@media (min-width: 1024px) {
  .promo-fab {
    left: 1.5rem;
    bottom: 1.5rem;
  }
}

@keyframes promo-fab-pulse {
  0%,
  100% {
    box-shadow: 0 14px 32px rgb(255 176 32 / 0.35), 0 2px 8px rgb(0 0 0 / 0.3);
  }
  50% {
    box-shadow: 0 14px 40px rgb(255 176 32 / 0.6), 0 2px 8px rgb(0 0 0 / 0.3);
  }
}

@keyframes promo-dot-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

/* Redesigned success message */
.promo-success {
  position: relative;
  overflow: hidden;
  border-radius: 1.25rem;
  border: 1px solid rgb(34 197 94 / 0.4);
  background:
    radial-gradient(240px 130px at 50% 0%, rgb(34 197 94 / 0.28), transparent 70%),
    linear-gradient(160deg, #0c2a20 0%, #10261f 60%, #0e2038 100%);
}

.promo-success::before,
.promo-success::after {
  content: "";
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgb(74 222 128 / 0.16);
  pointer-events: none;
}

.promo-success::before {
  width: 14rem;
  height: 14rem;
  top: -6rem;
  right: -5rem;
}

.promo-success::after {
  width: 10rem;
  height: 10rem;
  bottom: -5.5rem;
  left: -4rem;
}

.promo-success-ring {
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  margin: 0 auto;
  border-radius: 9999px;
  border: 1px solid rgb(74 222 128 / 0.45);
  background: rgb(34 197 94 / 0.18);
  color: #86efac;
  box-shadow: 0 0 0 6px rgb(34 197 94 / 0.1);
  animation: promo-check-pop 0.4s ease-out both;
}

.promo-success-kicker {
  margin-top: 0.75rem;
  color: #86efac;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.promo-success-title {
  margin-top: 0.15rem;
  color: #fff;
  font-family: 'Sora', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: 1.35rem;
  font-weight: 700;
}

.promo-success-reward {
  margin-top: 0.55rem;
  color: #ffd12e;
  font-family: 'Sora', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.2;
}

.promo-success-text {
  margin-top: 0.3rem;
  color: #cfd9ea;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.promo-receipt {
  border-radius: 1rem;
  border: 1px solid var(--color-ink-700);
  background: var(--color-ink-850);
  padding: 0.9rem 1rem;
  color: var(--color-mist-100);
}

.promo-receipt dt {
  color: var(--color-mist-400);
}

.promo-receipt-line {
  border-color: var(--color-ink-700);
  margin-top: 0.625rem;
}

.promo-paste-warn {
  color: #fda4af;
  font-weight: 600;
}

.theme-light .promo-success {
  border-color: #86efac;
  background:
    radial-gradient(240px 130px at 50% 0%, rgb(34 197 94 / 0.16), transparent 70%),
    linear-gradient(160deg, #ecfdf5 0%, #f0fdf4 60%, #ffffff 100%);
}

.theme-light .promo-success-ring {
  border-color: #86efac;
  background: #dcfce7;
  color: #15803d;
}

.theme-light .promo-success-kicker {
  color: #15803d;
}

.theme-light .promo-success-title {
  color: #0f172a;
}

.theme-light .promo-success-reward {
  color: #9a6f00;
}

.theme-light .promo-success-text {
  color: #3f4f69;
}

.theme-light .promo-paste-warn {
  color: #b42318;
}

@keyframes promo-check-pop {
  0% {
    opacity: 0;
    transform: scale(0.7);
  }
  60% {
    transform: scale(1.06);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

.promo-dialog-enter-active,
.promo-dialog-leave-active {
  transition: opacity 0.18s ease;
}

.promo-dialog-enter-active > div,
.promo-dialog-leave-active > div {
  transition: transform 0.18s ease;
}

.promo-dialog-enter-from,
.promo-dialog-leave-to {
  opacity: 0;
}

.promo-dialog-enter-from > div,
.promo-dialog-leave-to > div {
  transform: translateY(8px) scale(0.98);
}
</style>
