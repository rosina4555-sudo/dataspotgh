<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import BundleShop from '@/components/BundleShop.vue'
import { api } from '@/lib/api'
import { networks } from '@/data/bundles'
import { ui } from '@/lib/ui'

const REFRESH_MS = 120000

const delivery = ref(null)
const deliveryLoading = ref(true)
const deliveryError = ref(false)
const now = ref(Date.now())
let refreshTimer = null

const recentDeliveries = computed(() => delivery.value?.recent ?? [])
const averageMinutes = computed(() => delivery.value?.summary?.averageMinutes ?? null)

async function loadDelivery() {
  try {
    const data = await api.deliveryStats()
    delivery.value = data
    deliveryError.value = false
  } catch {
    if (!delivery.value) deliveryError.value = true
  } finally {
    deliveryLoading.value = false
    now.value = Date.now()
  }
}

function networkName(id) {
  return networks.find((network) => network.id === id)?.name ?? String(id ?? '').toUpperCase()
}

function networkDotClass(id) {
  if (id === 'mtn') return 'bg-sun-400'
  if (id === 'airtel') return 'bg-net-airtel'
  if (id === 'telecel') return 'bg-net-telecel'
  if (id === 'mashup') return 'bg-net-mashup'
  return 'bg-mist-400'
}

function clockOf(iso) {
  if (!iso) return '--:--'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '--:--'
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function minutesLabel(minutes) {
  const value = Math.max(0, Number(minutes) || 0)
  return value < 1 ? 'under 1 min' : `${value} min`
}

const lastDeliveryLabel = computed(() => {
  const iso = delivery.value?.summary?.lastDeliveredAt
  if (!iso) return ''
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const mins = Math.max(0, Math.floor((now.value - then) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
})

const updatedLabel = computed(() => {
  if (!delivery.value?.generatedAt) return ''
  return clockOf(delivery.value.generatedAt)
})

const headline = computed(() => {
  if (averageMinutes.value === null) {
    return 'Delivery times update here as orders complete.'
  }
  if (averageMinutes.value <= 15) {
    return `Deliveries are fast right now — average ${minutesLabel(averageMinutes.value)}.`
  }
  return `Average delivery time right now is ${minutesLabel(averageMinutes.value)}.`
})

function handleVisibility() {
  if (document.visibilityState === 'visible') loadDelivery()
}

onMounted(() => {
  loadDelivery()
  refreshTimer = window.setInterval(loadDelivery, REFRESH_MS)
  document.addEventListener('visibilitychange', handleVisibility)
})

onUnmounted(() => {
  if (refreshTimer) window.clearInterval(refreshTimer)
  document.removeEventListener('visibilitychange', handleVisibility)
})

const steps = [
  {
    number: '01',
    title: 'Pick a bundle',
    text: 'Choose your network and tap the size you need. The price is shown before you start.',
  },
  {
    number: '02',
    title: 'Enter the number',
    text: 'Add your name and the number that should get the data. No account needed.',
  },
  {
    number: '03',
    title: 'Pay and receive',
    text: 'Approve the Mobile Money prompt. Your bundle lands on the number in minutes.',
  },
]

const faqs = [
  {
    question: 'Do I need an account to buy?',
    answer:
      'No. Guest checkout needs only a name and a phone number. An account adds order history, saved numbers, and member-only alerts.',
  },
  {
    question: 'How fast does data arrive?',
    answer:
      'Most bundles land in minutes. If yours takes longer than 15 minutes, use Track order with your reference.',
  },
  {
    question: 'Which networks can I buy for?',
    answer:
      'MTN, AirtelTigo, Telecel, and MashUp. Pick a network tab above to see its bundles and prices.',
  },
  {
    question: 'What if I enter the wrong number?',
    answer:
      'Check the number twice before you confirm. Once data is delivered, it cannot be moved to another number.',
  },
]

const memberPerks = [
  'Save your numbers for faster checkout',
  'See every order and reorder in one tap',
  'Get alerts for new offers',
]
</script>

<template>
  <div>
    <section class="border-b border-ink-800/70">
      <div class="page-wrap pt-6 pb-4 sm:pt-8 sm:pb-5">
        <h1
          class="font-display text-2xl leading-tight font-bold tracking-tight text-mist-50 sm:text-4xl"
        >
          Buy Data Bundles
        </h1>

        <p class="mt-1.5 text-sm text-mist-300 sm:text-base">
          No account needed • Pay via MoMo • 24/7 Service
        </p>
      </div>
    </section>

    <section id="bundles" class="scroll-mt-24 pt-5 pb-10 sm:pt-8 sm:pb-20">
      <div class="page-wrap space-y-5 sm:space-y-8">
        <div>
          <h2 class="font-display text-2xl font-bold tracking-tight text-mist-50 sm:text-4xl">
            Pick your bundle
          </h2>
          <p class="mt-1.5 max-w-lg text-sm text-mist-300 sm:text-base">
            Choose a network, tap a bundle, and enter the number. That is the whole checkout.
          </p>
        </div>

        <BundleShop />
      </div>
    </section>

    <section class="border-t border-ink-800/70">
      <div class="page-wrap py-8 sm:py-10">
        <div class="rounded-2xl border border-ink-700 bg-ink-900/50 px-4 py-5 sm:px-6 sm:py-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="flex items-center gap-2 text-xs font-semibold tracking-widest text-mist-400 uppercase">
              <span class="live-dot size-2 rounded-full bg-mint-400" aria-hidden="true"></span>
              Live deliveries
            </p>
            <p class="text-[11px] font-medium text-mist-500">
              {{ updatedLabel ? `Updated ${updatedLabel} · refreshes every 2 min` : 'Refreshes every 2 min' }}
            </p>
          </div>

          <p
            class="mt-3 flex items-center gap-2 font-display text-sm leading-snug font-bold text-mint-400 sm:text-base"
          >
            <svg
              viewBox="0 0 24 24"
              class="size-4 shrink-0 text-sun-400"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
            </svg>
            {{ headline }}
          </p>

          <div
            v-if="recentDeliveries.length > 0"
            class="mt-4 divide-y divide-ink-700 overflow-hidden rounded-xl border border-ink-700 bg-ink-850/60"
            aria-live="polite"
          >
            <div
              v-for="item in recentDeliveries"
              :key="item.deliveredAt + item.network"
              class="flex items-center gap-2.5 px-3.5 py-2.5 text-sm"
            >
              <span
                class="size-2.5 shrink-0 rounded-full"
                :class="networkDotClass(item.network)"
                aria-hidden="true"
              ></span>
              <div class="min-w-0 flex-1">
                <p class="truncate font-semibold text-mist-100">
                  {{ networkName(item.network) }}
                  <span v-if="item.bundleSize" class="font-normal text-mist-400">
                    · {{ item.bundleSize }}
                  </span>
                </p>
                <p class="num mt-0.5 text-xs text-mist-400">
                  placed {{ clockOf(item.placedAt) }} → delivered {{ clockOf(item.deliveredAt) }}
                </p>
              </div>
              <span
                class="num shrink-0 rounded-md bg-mint-400/15 px-2 py-1 text-xs font-semibold text-mint-400 ring-1 ring-mint-400/30"
              >
                {{ minutesLabel(item.minutes) }}
              </span>
            </div>
          </div>

          <div
            v-else-if="deliveryLoading"
            class="mt-4 rounded-xl border border-ink-700 bg-ink-850/60 px-3.5 py-4 text-center text-sm text-mist-400"
          >
            Loading the latest deliveries…
          </div>

          <div
            v-else-if="deliveryError"
            class="mt-4 rounded-xl border border-ink-700 bg-ink-850/60 px-3.5 py-4 text-center text-sm text-mist-400"
          >
            Delivery updates are not available right now. Please check again soon.
          </div>

          <div
            v-else
            class="mt-4 rounded-xl border border-ink-700 bg-ink-850/60 px-3.5 py-4 text-center text-sm text-mist-400"
          >
            No deliveries yet. The latest completed orders will show here.
          </div>

          <p
            v-if="lastDeliveryLabel && recentDeliveries.length > 0"
            class="mt-3 text-xs text-mist-400"
          >
            Last delivery completed <span class="font-semibold text-mist-200">{{ lastDeliveryLabel }}</span>.
          </p>
        </div>

        <button
          type="button"
          class="mt-5 inline-flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-900/60 px-6 py-3.5 text-base font-semibold text-mist-100 transition-colors duration-150 hover:border-sun-400/60 hover:text-sun-300"
          @click="ui.trackOpen = true"
        >
          <svg
            viewBox="0 0 24 24"
            class="size-4"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          Track Order
        </button>

        <details class="group mt-5 rounded-2xl border border-ink-700 bg-ink-850/70 px-4 py-3.5 sm:px-5">
            <summary
              class="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-mist-100 sm:text-base"
            >
              <span class="flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  class="size-4 shrink-0 text-net-airtel"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6l7-3z" />
                </svg>
                Good to know before you buy
              </span>
              <svg
                viewBox="0 0 24 24"
                class="size-4 shrink-0 text-mist-400 transition-transform duration-150 group-open:rotate-180"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <ul class="mt-3 space-y-1.5 text-sm leading-relaxed text-mist-300">
              <li>Data lands in minutes. Most orders take less than 15 minutes.</li>
              <li>Enter only a name and the number that gets the data. No account is needed.</li>
              <li>Check the number before you pay. Sent data cannot be moved to another number.</li>
            </ul>
          </details>
      </div>
    </section>

    <section id="how" class="scroll-mt-24 border-y border-ink-800/70 bg-ink-900/40 py-14 sm:py-20">
      <div class="page-wrap grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 class="font-display text-3xl font-bold tracking-tight text-mist-50 sm:text-4xl">
            Three steps to data
          </h2>
          <ol class="mt-8 space-y-6">
            <li v-for="step in steps" :key="step.number" class="flex gap-4">
              <span
                class="num grid size-10 shrink-0 place-items-center rounded-xl bg-sun-400/15 font-display text-base font-bold text-sun-400"
              >
                {{ step.number }}
              </span>
              <div>
                <h3 class="font-display text-lg font-bold text-mist-50">{{ step.title }}</h3>
                <p class="mt-1 text-sm leading-relaxed text-mist-300">{{ step.text }}</p>
              </div>
            </li>
          </ol>
        </div>

        <div>
          <h2 class="font-display text-3xl font-bold tracking-tight text-mist-50 sm:text-4xl">
            Good to know
          </h2>
          <div class="mt-8 space-y-3">
            <details
              v-for="faq in faqs"
              :key="faq.question"
              class="group rounded-2xl border border-ink-700 bg-ink-850/70 px-5 py-4"
            >
              <summary
                class="flex cursor-pointer items-center justify-between gap-3 text-base font-semibold text-mist-100"
              >
                {{ faq.question }}
                <svg
                  viewBox="0 0 24 24"
                  class="size-4 shrink-0 text-mist-400 transition-transform duration-150 group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p class="mt-3 text-sm leading-relaxed text-mist-300">{{ faq.answer }}</p>
            </details>
          </div>
        </div>
      </div>
    </section>

    <section class="pb-16 sm:pb-24">
      <div class="page-wrap">
        <div
          class="relative overflow-hidden rounded-3xl bg-sun-400 px-6 py-10 text-ink-950 sm:px-12 sm:py-14"
        >
          <div
            class="pointer-events-none absolute -top-24 -right-20 size-80 rounded-full bg-sun-200/60 blur-2xl"
            aria-hidden="true"
          ></div>

          <div class="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <h2 class="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Want more than a quick top-up?
              </h2>
              <p class="mt-3 max-w-lg text-lg text-ink-900/80">
                Create a free account and keep your numbers, orders, and offers in one place.
              </p>
              <ul class="mt-6 space-y-3">
                <li
                  v-for="perk in memberPerks"
                  :key="perk"
                  class="flex items-center gap-3 text-base font-medium"
                >
                  <span
                    class="grid size-6 shrink-0 place-items-center rounded-full bg-ink-950 text-sun-400"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      class="size-3.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  {{ perk }}
                </li>
              </ul>
            </div>

            <div class="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <RouterLink
                to="/signup"
                class="rounded-xl bg-ink-950 px-6 py-3.5 text-center text-base font-bold text-sun-400 transition-colors duration-150 hover:bg-ink-900"
              >
                Create a free account
              </RouterLink>
              <RouterLink
                to="/login"
                class="rounded-xl border-2 border-ink-950/25 px-6 py-3.5 text-center text-base font-bold text-ink-950 transition-colors duration-150 hover:bg-ink-950/10"
              >
                Sign in
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
