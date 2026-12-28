<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { WHATSAPP_CHANNEL_URL } from '@/lib/whatsapp'
import {
  activeCodesOf,
  loadPromoStatus,
  minutesLeft,
  openPromoRedeem,
  pickActiveCode,
  progressPct,
  promoState,
  remainingText,
  roundLabel,
  roundWindowLabel,
  utcMinutesNow,
} from '@/lib/promo'

const showHow = ref(false)
const dismissed = ref(false)
const now = ref(new Date())
let timer = null

const data = computed(() => promoState.data)
const activeCode = computed(() => pickActiveCode(data.value))
const isLive = computed(() => Boolean(activeCode.value))

const view = computed(() => {
  const code = activeCode.value
  if (code) {
    const mins = minutesLeft(code.expiresAt, now.value)
    const remaining = Math.max(0, code.minOrders - code.orders)
    const reward = code.rewardLabel || 'free data'
    const text = code.qualified
      ? `You qualify for ${reward}. Redeem the code before it expires.`
      : `You have ${code.orders}/${code.minOrders} paid orders in this round. ${remaining} more paid ${remaining === 1 ? 'order' : 'orders'} to qualify for ${reward}.`
    return {
      live: true,
      title: `${roundLabel(code.round)} promo code is live`,
      text,
      windowLabel: roundWindowLabel(code.round),
      orders: code.orders,
      minOrders: code.minOrders,
      pct: progressPct(code.orders, code.minOrders),
      expiryText: mins > 0 ? `Ends in ${remainingText(mins)}` : 'Ending now',
    }
  }

  const rounds = data.value?.rounds
  if (!rounds?.morning || !rounds?.afternoon) return null
  const minutes = utcMinutesNow(now.value)

  if (minutes < 720) {
    const round = rounds.morning
    return {
      live: false,
      title: 'Morning promo code drops soon',
      text: round.qualified
        ? `You have ${round.orders}/${round.minOrders} paid orders. You qualify for the morning code. Wait for it to drop.`
        : `You have ${round.orders}/${round.minOrders} paid orders. ${round.remainingOrders} more paid ${round.remainingOrders === 1 ? 'order' : 'orders'} before 12:00 PM to qualify.`,
      windowLabel: roundWindowLabel('morning'),
      orders: round.orders,
      minOrders: round.minOrders,
      pct: progressPct(round.orders, round.minOrders),
      expiryText: '',
    }
  }

  if (minutes < 1080) {
    const round = rounds.afternoon
    return {
      live: false,
      title: 'Afternoon promo code drops soon',
      text: round.qualified
        ? `You have ${round.orders}/${round.minOrders} paid orders. You qualify for the afternoon code. Wait for it to drop.`
        : `You have ${round.orders}/${round.minOrders} paid orders. ${round.remainingOrders} more paid ${round.remainingOrders === 1 ? 'order' : 'orders'} before 6:00 PM to qualify. Morning orders do not count.`,
      windowLabel: roundWindowLabel('afternoon'),
      orders: round.orders,
      minOrders: round.minOrders,
      pct: progressPct(round.orders, round.minOrders),
      expiryText: '',
    }
  }

  const round = rounds.afternoon
  return {
    live: false,
    title: 'Next promo code drops tomorrow',
    text: round.qualified
      ? `Counting closed at 6:00 PM: you have ${round.orders}/${round.minOrders} paid orders and you qualified for today's afternoon code. Order from midnight for tomorrow's morning code (3 orders before 12:00 PM).`
      : `Counting closed at 6:00 PM: you have ${round.orders}/${round.minOrders}, not enough for today's afternoon code. Order from midnight for tomorrow's morning code (3 orders before 12:00 PM).`,
    windowLabel: roundWindowLabel('afternoon'),
    orders: round.orders,
    minOrders: round.minOrders,
    pct: progressPct(round.orders, round.minOrders),
    expiryText: '',
  }
})

const visible = computed(() => Boolean(view.value) && !dismissed.value)
const hasQualifiedCode = computed(() => activeCodesOf(data.value).some((code) => code.qualified))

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
      aria-label="Daily promo code"
    >
      <button
        type="button"
        class="promo-close"
        aria-label="Hide promo banner"
        @click="dismiss"
      >
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div class="flex items-start gap-3 sm:gap-4">
        <span class="promo-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="size-5 sm:size-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
            <path d="M2.5 7.5h19V12h-19z" />
            <path d="M12 7.5V21" />
            <path d="M12 7.5C10.5 4.5 6 4.5 6 6.8 6 8.4 9 7.5 12 7.5z" />
            <path d="M12 7.5C13.5 4.5 18 4.5 18 6.8 18 8.4 15 7.5 12 7.5z" />
          </svg>
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 pr-6">
            <span class="promo-badge">{{ view.live ? 'Live now' : 'Coming up' }}</span>
            <h2 class="promo-title">{{ view.title }}</h2>
          </div>

          <p class="promo-text">{{ view.text }}</p>

          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <span class="promo-chip">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {{ view.windowLabel }}
            </span>
            <span class="promo-chip">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
                <path d="M4 7.5 12 12l8-4.5" />
              </svg>
              {{ view.orders }}/{{ view.minOrders }} orders
            </span>
            <span v-if="view.expiryText" class="promo-chip">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
              </svg>
              {{ view.expiryText }}
            </span>
          </div>

          <div
            class="promo-track mt-2.5"
            role="progressbar"
            :aria-valuenow="view.orders"
            aria-valuemin="0"
            :aria-valuemax="view.minOrders"
            :aria-label="`Orders counted for this promo round: ${view.orders} of ${view.minOrders}`"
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
            <svg
              viewBox="0 0 24 24"
              class="size-3 transition-transform duration-150"
              :class="{ 'rotate-90': showHow }"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M7 4l12 8-12 8z" />
            </svg>
            How it works
          </button>

          <div v-show="showHow" id="promo-how-it-works" class="promo-how mt-2">
            <ul class="space-y-1">
              <li>Morning code: at least 3 paid orders from 12:00 AM to 12:00 PM.</li>
              <li>Afternoon code: at least 5 paid orders from 12:00 PM to 6:00 PM. Morning orders do not count.</li>
              <li>Only paid, processing or delivered account orders count. Promo orders do not count.</li>
              <li>One account wins each code. First come, first served.</li>
              <li>Enter the phone number that will get the free data when you redeem.</li>
            </ul>
          </div>

          <div class="mt-3 flex flex-wrap gap-2 sm:hidden">
            <button
              v-if="hasQualifiedCode"
              type="button"
              class="promo-redeem-btn"
              @click="openPromoRedeem"
            >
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
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
  overflow: hidden;
  margin-bottom: 1.25rem;
  border-radius: 1.5rem;
  border: 1px solid transparent;
  padding: 1rem 1.1rem;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.promo-banner--live {
  border-color: rgb(34 197 94 / 0.45);
  background:
    radial-gradient(420px 180px at 100% 0%, rgb(34 197 94 / 0.22), transparent 70%),
    linear-gradient(135deg, #0c2a20 0%, #0f2a1e 45%, #11213a 100%);
}

.promo-banner--idle {
  border-color: rgb(248 113 113 / 0.35);
  background:
    radial-gradient(420px 180px at 100% 0%, rgb(248 113 113 / 0.16), transparent 70%),
    linear-gradient(135deg, #2a1418 0%, #251522 45%, #11213a 100%);
}

.promo-icon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 1rem;
  border: 1px solid rgb(255 209 46 / 0.3);
  background: rgb(255 209 46 / 0.14);
  color: #ffd12e;
}

.promo-banner--live .promo-icon {
  border-color: rgb(74 222 128 / 0.35);
  background: rgb(34 197 94 / 0.18);
  color: #6ee7a0;
}

.promo-badge {
  display: inline-flex;
  align-items: center;
  border-radius: 9999px;
  padding: 0.15rem 0.5rem;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.promo-banner--live .promo-badge {
  border: 1px solid rgb(74 222 128 / 0.4);
  background: rgb(34 197 94 / 0.2);
  color: #86efac;
}

.promo-banner--idle .promo-badge {
  border: 1px solid rgb(248 113 113 / 0.4);
  background: rgb(248 113 113 / 0.16);
  color: #fca5a5;
}

.promo-title {
  color: #fff;
  font-family: 'Sora', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.3;
}

.promo-text {
  margin-top: 0.35rem;
  color: #cfd9ea;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.promo-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.12);
  background: rgb(255 255 255 / 0.06);
  padding: 0.2rem 0.55rem;
  color: #dbe6f5;
  font-size: 0.6875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.promo-track {
  height: 0.375rem;
  overflow: hidden;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.12);
}

.promo-fill {
  height: 100%;
  border-radius: 9999px;
  transition: width 0.4s ease;
}

.promo-banner--live .promo-fill {
  background: linear-gradient(90deg, #16a34a, #4ade80);
}

.promo-banner--idle .promo-fill {
  background: linear-gradient(90deg, #dc2626, #fca5a5);
}

.promo-how-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.promo-how-toggle:hover {
  color: #ffd12e;
}

.promo-how {
  border-radius: 0.9rem;
  border: 1px solid rgb(255 255 255 / 0.1);
  background: rgb(0 0 0 / 0.18);
  padding: 0.65rem 0.75rem;
  color: #b9c7dc;
  font-size: 0.72rem;
  line-height: 1.5;
}

.promo-close {
  position: absolute;
  top: 0.65rem;
  right: 0.65rem;
  display: grid;
  place-items: center;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 0.65rem;
  color: #b9c7dc;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.promo-close:hover {
  background: rgb(255 255 255 / 0.1);
  color: #fff;
}

.promo-redeem-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border-radius: 0.75rem;
  background: #ffd12e;
  padding: 0.55rem 0.9rem;
  color: #101828;
  font-size: 0.8rem;
  font-weight: 800;
  transition: background-color 0.15s ease;
}

.promo-redeem-btn:hover {
  background: #ffe066;
}

.promo-join-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.75rem;
  background: #fff;
  padding: 0.55rem 0.9rem;
  color: #101828;
  font-size: 0.8rem;
  font-weight: 700;
  transition: background-color 0.15s ease;
}

.promo-join-btn:hover {
  background: #e8eef8;
}

.theme-light .promo-banner--live {
  border-color: #86efac;
  background: linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 45%, #ffffff 100%);
}

.theme-light .promo-banner--idle {
  border-color: #fca5a5;
  background: linear-gradient(135deg, #fff1f2 0%, #fff7f5 45%, #ffffff 100%);
}

.theme-light .promo-title {
  color: #0f172a;
}

.theme-light .promo-text {
  color: #3f4f69;
}

.theme-light .promo-chip {
  border-color: #d6dfec;
  background: rgb(16 24 40 / 0.04);
  color: #2f3f57;
}

.theme-light .promo-banner--live .promo-badge {
  border-color: #86efac;
  background: #dcfce7;
  color: #166534;
}

.theme-light .promo-banner--idle .promo-badge {
  border-color: #fca5a5;
  background: #fee2e2;
  color: #991b1b;
}

.theme-light .promo-banner--live .promo-icon {
  border-color: #86efac;
  background: #dcfce7;
  color: #15803d;
}

.theme-light .promo-icon {
  border-color: #f5d47a;
  background: #fff7e0;
  color: #9a6f00;
}

.theme-light .promo-track {
  background: rgb(16 24 40 / 0.1);
}

.theme-light .promo-how-toggle {
  color: #182232;
}

.theme-light .promo-how-toggle:hover {
  color: #9a6f00;
}

.theme-light .promo-how {
  border-color: #d6dfec;
  background: rgb(16 24 40 / 0.03);
  color: #3f4f69;
}

.theme-light .promo-close {
  color: #5d6e8a;
}

.theme-light .promo-close:hover {
  background: rgb(16 24 40 / 0.08);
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

</style>
