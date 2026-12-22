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
          <p
            class="inline-flex items-center gap-2 rounded-full border border-sun-400/35 bg-sun-400/10 px-3.5 py-1.5 text-sm font-medium text-sun-300"
          >
            <svg
              viewBox="0 0 24 24"
              class="size-4"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z" />
            </svg>
            No account needed
          </p>

          <h1
            class="mt-5 font-display text-4xl leading-[1.05] font-bold tracking-tight text-mist-50 sm:text-5xl lg:text-6xl"
          >
            Buy data.<br />
            <span class="text-sun-400">Skip the sign-up.</span>
          </h1>

          <p class="mt-5 max-w-xl text-lg leading-relaxed text-mist-300">
            Pick a bundle, pay with Mobile Money, and get data on your number in minutes. All four
            networks, one checkout.
          </p>

          <div class="mt-8 flex flex-wrap items-center gap-3">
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
              class="inline-flex items-center rounded-xl border border-ink-600 bg-ink-900/60 px-6 py-3.5 text-base font-semibold text-mist-100 transition-colors duration-150 hover:border-sun-400/60 hover:text-sun-300"
            >
              Track an order
            </a>
          </div>

          <ul class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-mist-400">
            <li class="flex items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                class="size-4 text-sun-400"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              Checkout in under a minute
            </li>
            <li class="flex items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                class="size-4 text-sun-400"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              Mobile Money and card
            </li>
            <li class="flex items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                class="size-4 text-sun-400"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              Track every order by reference
            </li>
          </ul>
        </div>

        <div class="relative mx-auto h-80 w-full max-w-sm sm:h-96" aria-hidden="true">
          <div
            class="absolute top-0 right-0 hidden w-56 rotate-6 rounded-2xl bg-net-telecel p-4 opacity-85 shadow-xl sm:block"
          >
            <span
              class="inline-flex items-center rounded-full border-2 border-white/80 px-2.5 py-0.5 font-display text-xs font-bold text-white"
            >
              Telecel
            </span>
            <p class="mt-3 font-display text-2xl font-bold text-white">2GB</p>
            <p class="num mt-1 text-sm text-white/75">GH₵ 8.20</p>
          </div>

          <div
            class="absolute bottom-4 left-0 hidden w-56 -rotate-6 rounded-2xl bg-net-airtel p-4 opacity-85 shadow-xl sm:block"
          >
            <span
              class="inline-flex items-center rounded-full border-2 border-white/80 px-2.5 py-0.5 font-display text-xs font-bold text-white"
            >
              AirtelTigo
            </span>
            <p class="mt-3 font-display text-2xl font-bold text-white">10GB</p>
            <p class="num mt-1 text-sm text-white/75">GH₵ 36.00</p>
          </div>

          <div
            class="absolute top-1/2 left-1/2 w-64 -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-sun-400 p-5 text-ink-950 shadow-2xl shadow-sun-400/20 sm:w-72"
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
