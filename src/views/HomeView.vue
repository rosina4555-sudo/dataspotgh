<script setup>
import BundleShop from '@/components/BundleShop.vue'
import TrackOrder from '@/components/TrackOrder.vue'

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
    <section class="relative overflow-hidden border-b border-ink-800/70">
      <div
        class="pointer-events-none absolute -top-40 right-[-10%] size-[32rem] rounded-full bg-sun-400/10 blur-3xl"
        aria-hidden="true"
      ></div>
      <div
        class="pointer-events-none absolute -bottom-56 left-[-8%] size-[28rem] rounded-full bg-net-airtel/20 blur-3xl"
        aria-hidden="true"
      ></div>

      <div
        class="page-wrap relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24"
      >
        <div>
          <h1
            class="font-display text-4xl leading-[1.05] font-bold tracking-tight text-mist-50 sm:text-5xl lg:text-6xl"
          >
            Buy Data <span class="text-sun-400">Bundles</span>
          </h1>

          <p class="mt-4 text-base font-medium text-mist-300 sm:text-lg">
            No account needed <span class="mx-1.5 text-sun-400">•</span> Pay via MoMo
            <span class="mx-1.5 text-sun-400">•</span> 24/7 service
          </p>

          <div class="mt-7 rounded-2xl border border-ink-700 bg-ink-900/70 p-4 sm:p-5">
            <p class="flex items-center gap-2 text-xs font-semibold tracking-widest text-mist-400 uppercase">
              <span class="size-2 rounded-full bg-mint-400" aria-hidden="true"></span>
              Estimated delivery
            </p>
            <p
              class="mt-2 flex items-center gap-2 font-display text-base leading-snug font-bold text-mint-400 sm:text-lg"
            >
              <svg
                viewBox="0 0 24 24"
                class="size-4 shrink-0 text-sun-400"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
              </svg>
              Deliveries are fast right now — arriving within minutes.
            </p>

            <div class="mt-4 divide-y divide-ink-700 overflow-hidden rounded-xl border border-ink-700 bg-ink-850/60">
              <div class="flex items-center gap-2 px-3.5 py-2.5 text-sm">
                <svg
                  viewBox="0 0 24 24"
                  class="size-3.5 shrink-0 text-sun-400"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
                </svg>
                <span class="font-semibold text-sun-400">Fast lane · 15 min</span>
                <span class="num ml-auto hidden text-xs text-mist-400 sm:inline">
                  #2418434 · placed 10:14 → delivered 10:29
                </span>
              </div>
              <div class="flex items-center gap-2 px-3.5 py-2.5 text-sm">
                <span class="size-3 shrink-0 rounded-full bg-net-airtel" aria-hidden="true"></span>
                <span class="font-semibold text-mist-200">Standard queue · 16 min</span>
                <span class="num ml-auto hidden text-xs text-mist-400 sm:inline">
                  #664938 · placed 10:17 → delivered 10:32
                </span>
              </div>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#bundles"
              class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-6 py-3.5 text-base font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500"
            >
              Browse bundles
              <svg
                viewBox="0 0 24 24"
                class="size-4"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5v14" />
                <path d="M6 13l6 6 6-6" />
              </svg>
            </a>
            <a
              href="#track"
              class="inline-flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-900/60 px-6 py-3.5 text-base font-semibold text-mist-100 transition-colors duration-150 hover:border-sun-400/60 hover:text-sun-300"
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
              Track order
            </a>
          </div>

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

        <div class="relative mx-auto h-80 w-full max-w-md sm:h-96" aria-hidden="true">
          <div
            class="absolute top-0 right-0 w-40 rotate-6 rounded-2xl bg-net-telecel p-3.5 shadow-xl ring-1 ring-white/10 sm:w-52 sm:p-4"
          >
            <span
              class="inline-flex items-center rounded-full border-2 border-white/80 px-2.5 py-0.5 font-display text-[11px] font-bold text-white sm:text-xs"
            >
              Telecel
            </span>
            <p class="mt-2.5 font-display text-xl font-bold text-white sm:mt-3 sm:text-2xl">
              2GB
            </p>
            <p class="num mt-0.5 text-xs text-white/75 sm:mt-1 sm:text-sm">GH₵ 8.20</p>
          </div>

          <div
            class="absolute bottom-0 left-0 w-40 -rotate-6 rounded-2xl bg-net-airtel p-3.5 shadow-xl ring-1 ring-white/10 sm:w-52 sm:p-4"
          >
            <span
              class="inline-flex items-center rounded-full border-2 border-white/80 px-2.5 py-0.5 font-display text-[11px] font-bold text-white sm:text-xs"
            >
              AirtelTigo
            </span>
            <p class="mt-2.5 font-display text-xl font-bold text-white sm:mt-3 sm:text-2xl">
              10GB
            </p>
            <p class="num mt-0.5 text-xs text-white/75 sm:mt-1 sm:text-sm">GH₵ 36.00</p>
          </div>

          <div
            class="absolute top-1/2 left-1/2 w-56 -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-sun-400 p-5 text-ink-950 shadow-2xl shadow-sun-400/20 sm:w-72"
          >
            <div class="flex items-center justify-between gap-3">
              <span
                class="inline-flex items-center rounded-full border-2 border-ink-950/70 px-2.5 py-0.5 font-display text-xs font-bold"
              >
                MTN
              </span>
              <span
                class="rounded-full bg-ink-950 px-2.5 py-1 text-xs font-semibold text-sun-400"
              >
                Delivered
              </span>
            </div>
            <p class="mt-4 font-display text-4xl font-bold">5GB</p>
            <p class="mt-1 text-sm text-ink-950/70">MTN Bundle</p>
            <div class="mt-5 flex items-end justify-between border-t border-ink-950/20 pt-4">
              <div>
                <p class="text-xs text-ink-950/70">Total</p>
                <p class="num font-display text-2xl font-bold">GH₵ 21.00</p>
              </div>
              <div class="text-right">
                <p class="text-xs text-ink-950/70">Number</p>
                <p class="num text-sm font-medium text-ink-950">024 ••• 4821</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="bundles" class="scroll-mt-24 py-14 sm:py-20">
      <div class="page-wrap space-y-8">
        <div>
          <h2 class="font-display text-3xl font-bold tracking-tight text-mist-50 sm:text-4xl">
            Pick your bundle
          </h2>
          <p class="mt-2 max-w-lg text-mist-300">
            Choose a network, tap a bundle, and enter the number. That is the whole checkout.
          </p>
        </div>

        <BundleShop />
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

    <section id="track" class="scroll-mt-24 py-14 sm:py-20">
      <div class="page-wrap">
        <TrackOrder />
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
