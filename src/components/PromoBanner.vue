<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { WHATSAPP_CHANNEL_URL } from '@/lib/whatsapp'
import {
  activeCodesOf,
  dropDaysPhrase,
  dropDaysShort,
  loadPromoStatus,
  minutesLeft,
  openPromoRedeem,
  pickActiveCode,
  progressPct,
  promoState,
  qualificationOf,
  remainingText,
  utcMinutesNow,
} from '@/lib/promo'

const showHow = ref(false)
const dismissed = ref(false)
const now = ref(new Date())
let timer = null

const data = computed(() => promoState.data)
const activeCode = computed(() => pickActiveCode(data.value))
const qualification = computed(() => qualificationOf(data.value))
const hasQualifiedCode = computed(() => activeCodesOf(data.value).some((code) => code.qualified))
const days = computed(() => data.value?.schedule?.days)
const daysPhrase = computed(() => dropDaysPhrase(days.value))
const daysChip = computed(() => dropDaysShort(days.value))

const view = computed(() => {
  const code = activeCode.value
  if (code) {
    const mins = minutesLeft(code.expiresAt, now.value)
    const remaining = Math.max(0, code.minOrders - code.orders)
    const reward = code.rewardLabel || 'free data'
    return {
      live: true,
      qualified: code.qualified,
      title: 'Promo code is live tonight!',
      text: code.qualified
        ? `You qualify for ${reward}. Redeem the code now before it expires.`
        : `You have ${code.orders}/${code.minOrders} paid orders today. ${remaining} more paid ${remaining === 1 ? 'order' : 'orders'} today to qualify for ${reward}.`,
      reward,
      orders: code.orders,
      minOrders: code.minOrders,
      pct: progressPct(code.orders, code.minOrders),
      expiryText: mins > 0 ? `Ends in ${remainingText(mins)}` : 'Ending now',
    }
  }

  const q = qualification.value
  if (!q) return null
  const remaining = Math.max(0, q.remainingOrders)
  const afterDrop = utcMinutesNow(now.value) >= 19 * 60
  return {
    live: false,
    qualified: q.qualified,
    title: afterDrop
      ? `Next promo code drops ${daysPhrase.value} at 7:00 PM`
      : `Promo codes drop ${daysPhrase.value} at 7:00 PM`,
    text: q.qualified
      ? `You are ready with ${q.orders}/${q.minOrders} paid orders today. Watch the channel at 7:00 PM and redeem fast.`
      : `You have ${q.orders}/${q.minOrders} paid orders today. ${remaining} more paid ${remaining === 1 ? 'order' : 'orders'} to qualify.`,
    reward: '',
    orders: q.orders,
    minOrders: q.minOrders,
    pct: progressPct(q.orders, q.minOrders),
    expiryText: '',
  }
})

const visible = computed(() => Boolean(view.value) && !dismissed.value)

function dismiss() {
  dismissed.value = true
}

onMounted(() => {
  loadPromoStatus()
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 30000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <Transition name="promo-banner">
    <section
      v-if="visible && view"
      class="promo-banner"
      :class="view.live ? 'promo-banner--live' : 'promo-banner--idle'"
      aria-label="Promo code drops"
    >
      <div class="promo-deco" aria-hidden="true">
        <span class="promo-orb promo-orb--one"></span>
        <span class="promo-orb promo-orb--two"></span>
        <span class="promo-orb promo-orb--three"></span>
        <span class="promo-dots"></span>
      </div>

      <button
        type="button"
        class="promo-close"
        aria-label="Hide promo banner"
        @click="dismiss"
      >
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div class="relative flex items-start gap-3 sm:gap-4">
        <span class="promo-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="size-5 sm:size-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
            <path d="M2.5 7.5h19V12h-19z" />
            <path d="M12 7.5V21" />
            <path d="M12 7.5C10.5 4.5 6 4.5 6 6.8 6 8.4 9 7.5 12 7.5z" />
            <path d="M12 7.5C13.5 4.5 18 4.5 18 6.8 18 8.4 15 7.5 12 7.5z" />
          </svg>
          <span class="promo-icon-spark" aria-hidden="true">✦</span>
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1.5 pr-7">
            <span class="promo-badge">
              <span v-if="view.live" class="promo-live-dot" aria-hidden="true"></span>
              <svg v-else viewBox="0 0 24 24" class="size-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {{ view.live ? 'Live now' : '7:00 PM drop' }}
            </span>
            <h2 class="promo-title">{{ view.title }}</h2>
          </div>

          <p class="promo-text">{{ view.text }}</p>

          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <span v-if="view.live && view.reward" class="promo-chip promo-chip--reward">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
                <path d="M2.5 7.5h19V12h-19z" />
                <path d="M12 7.5V21" />
              </svg>
              {{ view.reward }}
            </span>
            <span class="promo-chip">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
                <path d="M4 7.5 12 12l8-4.5" />
              </svg>
              {{ view.orders }}/{{ view.minOrders }} orders today
            </span>
            <span v-if="view.expiryText" class="promo-chip">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
              </svg>
              {{ view.expiryText }}
            </span>
            <span v-if="!view.live" class="promo-chip">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M8 3v4M16 3v4M3 10h18" />
              </svg>
              {{ daysChip }}
            </span>
          </div>

          <div
            class="promo-track mt-3"
            role="progressbar"
            :aria-valuenow="view.orders"
            aria-valuemin="0"
            :aria-valuemax="view.minOrders"
            :aria-label="`Paid orders today: ${view.orders} of ${view.minOrders}`"
          >
            <div class="promo-fill" :style="{ width: `${view.pct}%` }"></div>
          </div>

          <button
            type="button"
            class="promo-how-toggle mt-2.5"
            :aria-expanded="showHow"
            aria-controls="promo-how-it-works"
            @click="showHow = !showHow"
          >
            <span class="promo-how-arrow" :class="{ 'rotate-90': showHow }" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="size-3" fill="currentColor">
                <path d="M7 4l12 8-12 8z" />
              </svg>
            </span>
            How it works
          </button>

          <div v-show="showHow" id="promo-how-it-works" class="promo-how mt-2.5">
            <ul class="space-y-1">
              <li>Codes drop at 7:00 PM {{ daysPhrase }}.</li>
              <li>Qualify by placing at least 3 paid orders today (from 12:00 AM).</li>
              <li>Only paid, processing or delivered account orders count. Promo orders do not count.</li>
              <li>One account wins each code. First come, first served.</li>
              <li>Enter the phone number that will get the free data when you redeem.</li>
            </ul>
          </div>

          <div class="mt-3.5 flex flex-wrap gap-2 sm:hidden">
            <button
              v-if="hasQualifiedCode"
              type="button"
              class="promo-redeem-btn"
              @click="openPromoRedeem"
            >
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
                <path d="M2.5 7.5h19V12h-19z" />
                <path d="M12 7.5V21" />
              </svg>
              Redeem code
            </button>
            <a
              :href="WHATSAPP_CHANNEL_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="promo-join-btn"
            >
              Join channel
            </a>
          </div>
        </div>

        <div class="hidden shrink-0 flex-col items-end gap-2 sm:flex">
          <button
            v-if="hasQualifiedCode"
            type="button"
            class="promo-redeem-btn"
            @click="openPromoRedeem"
          >
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
              <path d="M2.5 7.5h19V12h-19z" />
              <path d="M12 7.5V21" />
            </svg>
            Redeem code
          </button>
          <a
            :href="WHATSAPP_CHANNEL_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="promo-join-btn"
          >
            Join channel
          </a>
        </div>
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.promo-banner {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  margin-bottom: 1.25rem;
  border-radius: 1.75rem;
  border: 1px solid transparent;
  padding: 1.1rem 1.15rem;
  box-shadow: 0 20px 44px rgb(2 6 23 / 0.4);
  transition: border-color 0.2s ease;
}

.promo-banner--live {
  border-color: rgb(110 231 183 / 0.4);
  background:
    radial-gradient(520px 260px at 8% -10%, rgb(16 185 129 / 0.6), transparent 65%),
    radial-gradient(420px 220px at 92% -20%, rgb(34 211 238 / 0.45), transparent 65%),
    radial-gradient(360px 220px at 70% 120%, rgb(250 204 21 / 0.32), transparent 70%),
    linear-gradient(120deg, #052e2b 0%, #064e3b 35%, #0f766e 68%, #172554 100%);
}

.promo-banner--idle {
  border-color: rgb(253 164 175 / 0.4);
  background:
    radial-gradient(520px 260px at 8% -10%, rgb(244 63 94 / 0.55), transparent 65%),
    radial-gradient(420px 220px at 92% -20%, rgb(251 146 60 / 0.5), transparent 65%),
    radial-gradient(360px 220px at 70% 120%, rgb(192 132 252 / 0.45), transparent 70%),
    linear-gradient(120deg, #3b0a1e 0%, #7c2d12 40%, #6b21a8 100%);
}

.promo-deco {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}

.promo-orb {
  position: absolute;
  border-radius: 9999px;
  opacity: 0.55;
  filter: blur(2px);
}

.promo-orb--one {
  top: -2.5rem;
  right: 16%;
  width: 7.5rem;
  height: 7.5rem;
  background: radial-gradient(circle at 35% 35%, #fde047, transparent 70%);
  animation: promo-float 7s ease-in-out infinite;
}

.promo-orb--two {
  bottom: -4.5rem;
  left: 28%;
  width: 10rem;
  height: 10rem;
  background: radial-gradient(circle at 40% 40%, #22d3ee, transparent 70%);
  animation: promo-float 9s ease-in-out infinite reverse;
}

.promo-orb--three {
  top: 32%;
  left: -2rem;
  width: 5.5rem;
  height: 5.5rem;
  background: radial-gradient(circle at 40% 40%, #f472b6, transparent 70%);
  animation: promo-float 8s ease-in-out infinite;
}

.promo-dots {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgb(255 255 255 / 0.22) 1px, transparent 1px);
  background-size: 16px 16px;
  mask-image: linear-gradient(120deg, rgb(0 0 0 / 0.85), transparent 58%);
}

.promo-icon {
  position: relative;
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 3.25rem;
  height: 3.25rem;
  border-radius: 1.15rem;
  border: 1px solid rgb(255 255 255 / 0.45);
  background: linear-gradient(135deg, #fde047 0%, #fb923c 100%);
  color: #3b1d00;
  box-shadow: 0 12px 26px rgb(251 146 60 / 0.45);
  animation: promo-bob 4.5s ease-in-out infinite;
}

.promo-icon-spark {
  position: absolute;
  top: -0.45rem;
  right: -0.4rem;
  font-size: 0.85rem;
  line-height: 1;
  color: #fef08a;
  text-shadow: 0 0 8px rgb(253 224 71 / 0.9);
  animation: promo-twinkle 2.2s ease-in-out infinite;
}

.promo-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border-radius: 9999px;
  padding: 0.2rem 0.55rem;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.18);
}

.promo-banner--live .promo-badge {
  background: linear-gradient(135deg, #bef264 0%, #34d399 100%);
  color: #052e16;
}

.promo-banner--idle .promo-badge {
  background: linear-gradient(135deg, #fda4af 0%, #fdba74 100%);
  color: #450a0a;
}

.promo-live-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 9999px;
  background: #052e16;
  animation: promo-dot-pulse 1.3s ease-in-out infinite;
}

.promo-title {
  color: #fff;
  font-family: 'Sora', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: 1.15rem;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-shadow: 0 1px 12px rgb(0 0 0 / 0.25);
}

.promo-text {
  margin-top: 0.4rem;
  max-width: 46rem;
  color: #e6eefb;
  font-size: 0.8125rem;
  line-height: 1.55;
}

.promo-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.12);
  padding: 0.22rem 0.6rem;
  color: #f1f5ff;
  font-size: 0.6875rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  backdrop-filter: blur(4px);
}

.promo-chip--reward {
  border-color: rgb(253 224 71 / 0.55);
  background: rgb(253 224 71 / 0.22);
  color: #fef9c3;
}

.promo-track {
  position: relative;
  height: 0.5rem;
  overflow: hidden;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.18);
}

.promo-fill {
  position: relative;
  height: 100%;
  overflow: hidden;
  border-radius: 9999px;
  transition: width 0.45s ease;
}

.promo-banner--live .promo-fill {
  background: linear-gradient(90deg, #fde047 0%, #4ade80 55%, #22d3ee 100%);
}

.promo-banner--idle .promo-fill {
  background: linear-gradient(90deg, #fda4af 0%, #fb923c 55%, #f0abfc 100%);
}

.promo-fill::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 20%, rgb(255 255 255 / 0.55) 50%, transparent 80%);
  transform: translateX(-100%);
  animation: promo-shine 2.6s ease-in-out infinite;
}

.promo-how-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
}

.promo-how-arrow {
  display: grid;
  place-items: center;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.18);
  color: #fff;
  transition: transform 0.15s ease;
}

.promo-how-toggle:hover .promo-how-arrow {
  background: rgb(255 255 255 / 0.3);
}

.promo-how {
  border-radius: 1rem;
  border: 1px solid rgb(255 255 255 / 0.16);
  background: rgb(2 6 23 / 0.32);
  padding: 0.7rem 0.8rem;
  color: #e2e8f0;
  font-size: 0.72rem;
  line-height: 1.55;
  backdrop-filter: blur(4px);
}

.promo-close {
  position: absolute;
  top: 0.7rem;
  right: 0.7rem;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.12);
  color: #fff;
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.promo-close:hover {
  background: rgb(255 255 255 / 0.24);
  transform: scale(1.05);
}

.promo-redeem-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border-radius: 0.85rem;
  border: 1px solid rgb(255 255 255 / 0.5);
  background: linear-gradient(135deg, #fde047 0%, #fb923c 100%);
  padding: 0.6rem 1rem;
  color: #1c1917;
  font-size: 0.8rem;
  font-weight: 800;
  box-shadow: 0 10px 24px rgb(251 146 60 / 0.4);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
}

.promo-redeem-btn:hover {
  transform: translateY(-1px);
  filter: brightness(1.05);
  box-shadow: 0 14px 28px rgb(251 146 60 / 0.5);
}

.promo-join-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.85rem;
  background: #fff;
  padding: 0.6rem 1rem;
  color: #101828;
  font-size: 0.8rem;
  font-weight: 800;
  box-shadow: 0 8px 20px rgb(0 0 0 / 0.2);
  transition: transform 0.15s ease, background-color 0.15s ease;
}

.promo-join-btn:hover {
  transform: translateY(-1px);
  background: #f1f5f9;
}

/* Light theme: bright pastel gradients, strong ink text, saturated accents. */
.theme-light .promo-banner {
  box-shadow: 0 18px 38px rgb(15 23 42 / 0.14);
}

.theme-light .promo-banner--live {
  border-color: #34d399;
  background:
    radial-gradient(520px 260px at 8% -10%, rgb(52 211 153 / 0.55), transparent 65%),
    radial-gradient(420px 220px at 92% -20%, rgb(56 189 248 / 0.5), transparent 65%),
    radial-gradient(360px 220px at 70% 120%, rgb(250 204 21 / 0.5), transparent 70%),
    linear-gradient(120deg, #ecfdf5 0%, #d1fae5 35%, #ccfbf1 68%, #dbeafe 100%);
}

.theme-light .promo-banner--idle {
  border-color: #fb7185;
  background:
    radial-gradient(520px 260px at 8% -10%, rgb(251 113 133 / 0.5), transparent 65%),
    radial-gradient(420px 220px at 92% -20%, rgb(251 146 60 / 0.5), transparent 65%),
    radial-gradient(360px 220px at 70% 120%, rgb(192 132 252 / 0.45), transparent 70%),
    linear-gradient(120deg, #fff1f2 0%, #ffedd5 40%, #f3e8ff 100%);
}

.theme-light .promo-dots {
  background-image: radial-gradient(rgb(15 23 42 / 0.12) 1px, transparent 1px);
}

.theme-light .promo-orb {
  opacity: 0.45;
}

.theme-light .promo-banner--live .promo-badge {
  background: linear-gradient(135deg, #16a34a 0%, #0d9488 100%);
  color: #fff;
}

.theme-light .promo-banner--idle .promo-badge {
  background: linear-gradient(135deg, #e11d48 0%, #ea580c 100%);
  color: #fff;
}

.theme-light .promo-live-dot {
  background: #fff;
}

.theme-light .promo-title {
  color: #0f172a;
  text-shadow: none;
}

.theme-light .promo-text {
  color: #334155;
}

.theme-light .promo-chip {
  border-color: rgb(15 23 42 / 0.12);
  background: rgb(255 255 255 / 0.7);
  color: #1e293b;
}

.theme-light .promo-chip--reward {
  border-color: rgb(234 88 12 / 0.35);
  background: rgb(255 255 255 / 0.85);
  color: #9a3412;
}

.theme-light .promo-track {
  background: rgb(15 23 42 / 0.12);
}

.theme-light .promo-banner--live .promo-fill {
  background: linear-gradient(90deg, #16a34a 0%, #0d9488 55%, #0284c7 100%);
}

.theme-light .promo-banner--idle .promo-fill {
  background: linear-gradient(90deg, #e11d48 0%, #ea580c 55%, #9333ea 100%);
}

.theme-light .promo-how-toggle {
  color: #0f172a;
}

.theme-light .promo-how-arrow {
  background: rgb(15 23 42 / 0.1);
  color: #0f172a;
}

.theme-light .promo-how-toggle:hover .promo-how-arrow {
  background: rgb(15 23 42 / 0.18);
}

.theme-light .promo-how {
  border-color: rgb(15 23 42 / 0.1);
  background: rgb(255 255 255 / 0.65);
  color: #334155;
}

.theme-light .promo-close {
  background: rgb(15 23 42 / 0.08);
  color: #334155;
}

.theme-light .promo-close:hover {
  background: rgb(15 23 42 / 0.16);
  color: #0f172a;
}

.theme-light .promo-join-btn {
  background: #101828;
  color: #fff;
}

.theme-light .promo-join-btn:hover {
  background: #1e2939;
}

.promo-banner-enter-active,
.promo-banner-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.promo-banner-enter-from,
.promo-banner-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes promo-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  50% {
    transform: translate3d(0, -10px, 0) scale(1.08);
  }
}

@keyframes promo-bob {
  0%,
  100% {
    transform: translateY(0) rotate(-3deg);
  }
  50% {
    transform: translateY(-3px) rotate(3deg);
  }
}

@keyframes promo-twinkle {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.75);
  }
}

@keyframes promo-dot-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}

@keyframes promo-shine {
  0% {
    transform: translateX(-100%);
  }
  60%,
  100% {
    transform: translateX(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .promo-orb,
  .promo-icon,
  .promo-icon-spark,
  .promo-live-dot,
  .promo-fill::after {
    animation: none;
  }
}
</style>
