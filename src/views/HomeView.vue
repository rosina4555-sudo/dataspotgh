<script setup>
import BundleShop from '@/components/BundleShop.vue'
import DeliveryStatsBanner from '@/components/DeliveryStatsBanner.vue'
import { ui } from '@/lib/ui'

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
    text: 'Approve the Mobile Money prompt. Your bundle is sent to the number right after payment.',
  },
]

const faqs = [
  {
    question: 'Do I need an account to buy?',
    answer:
      'No. Guest checkout needs only a name and a phone number. An account adds order history, saved numbers, and member-only alerts.',
  },
  {
    question: 'How long does delivery take?',
    answer:
      'Delivery time varies by network and load. The live estimate above is based on the latest completed delivery. Use Track order with your reference if you need to check an order.',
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

    <section class="border-t border-ink-800/70">
      <div class="page-wrap pt-5 pb-2 sm:pt-6 sm:pb-3">
        <DeliveryStatsBanner />

        <button
          type="button"
          class="mt-3 inline-flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-900/60 px-5 py-3 text-sm font-semibold text-mist-100 transition-colors duration-150 hover:border-sun-400/60 hover:text-sun-300 sm:text-base"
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

        <details class="group mt-3 rounded-2xl border border-ink-700 bg-ink-850/70 px-4 py-3 sm:px-5">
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
              <li>The live estimate above uses the actual time from the latest completed delivery.</li>
              <li>Enter only a name and the number that gets the data. No account is needed.</li>
              <li>Check the number before you pay. Sent data cannot be moved to another number.</li>
            </ul>
          </details>
      </div>
    </section>

    <section id="bundles" class="scroll-mt-24 pt-2 pb-14 sm:pt-3 sm:pb-20">
      <div class="page-wrap">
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

    <section id="networks" class="scroll-mt-24 border-b border-ink-800/70 py-14 sm:py-20">
      <div class="page-wrap">
        <h2
          class="font-display text-3xl font-bold tracking-tight text-mist-50 sm:text-4xl"
        >
          Cheap data bundles in Ghana for every network
        </h2>
        <p class="mt-3 max-w-2xl text-sm leading-relaxed text-mist-300 sm:text-base">
          DataSpot GH is an online data shop in Ghana. Buy cheap data in Ghana and get your bundle
          sent to your number right after you pay with Mobile Money. Pay in Ghana cedis. No account
          is needed for guest checkout.
        </p>

        <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article class="rounded-2xl border border-ink-700 bg-ink-850/70 p-5">
            <h3 class="font-display text-lg font-bold text-mist-50">Cheap MTN data</h3>
            <p class="mt-2 text-sm leading-relaxed text-mist-300">
              Buy cheap MTN data bundles in Ghana for daily, weekly and monthly use. Choose MTN
              bundles or MTN Express for faster delivery. Prices show before you pay.
            </p>
          </article>
          <article class="rounded-2xl border border-ink-700 bg-ink-850/70 p-5">
            <h3 class="font-display text-lg font-bold text-mist-50">Telecel data bundles</h3>
            <p class="mt-2 text-sm leading-relaxed text-mist-300">
              Buy Telecel data bundles online in Ghana for your 020 and 050 numbers. Pick a size,
              pay with Mobile Money, and get your data sent to your phone.
            </p>
          </article>
          <article class="rounded-2xl border border-ink-700 bg-ink-850/70 p-5">
            <h3 class="font-display text-lg font-bold text-mist-50">AirtelTigo data bundles</h3>
            <p class="mt-2 text-sm leading-relaxed text-mist-300">
              Buy AirtelTigo data bundles in Ghana at clear prices. Top up your AirtelTigo number
              in minutes with MoMo payment and fast delivery.
            </p>
          </article>
          <article class="rounded-2xl border border-ink-700 bg-ink-850/70 p-5">
            <h3 class="font-display text-lg font-bold text-mist-50">MashUp data bundles</h3>
            <p class="mt-2 text-sm leading-relaxed text-mist-300">
              Buy MashUp data bundles with long validity. Good for small phones and light browsing
              in Ghana. Pay with Mobile Money and get it sent to your number.
            </p>
          </article>
          <article class="rounded-2xl border border-ink-700 bg-ink-850/70 p-5">
            <h3 class="font-display text-lg font-bold text-mist-50">MTN AFA registration</h3>
            <p class="mt-2 text-sm leading-relaxed text-mist-300">
              Register MTN AFA online in Ghana from your phone. Bring your name, phone number and
              Ghana Card details. Track the status of your AFA order in your account.
            </p>
          </article>
          <article class="rounded-2xl border border-ink-700 bg-ink-850/70 p-5">
            <h3 class="font-display text-lg font-bold text-mist-50">
              Become a data agent in Ghana
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-mist-300">
              Start your own data business on DataSpot GH. Open your own data store, set your own
              prices, share your store link, and withdraw your earnings to Mobile Money.
            </p>
          </article>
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
              <p class="mt-3 max-w-lg text-lg text-[#182232]/80">
                Create a free account and keep your numbers, orders, and offers in one place.
              </p>
              <ul class="mt-6 space-y-3">
                <li
                  v-for="perk in memberPerks"
                  :key="perk"
                  class="flex items-center gap-3 text-base font-medium"
                >
                  <span
                    class="grid size-6 shrink-0 place-items-center rounded-full bg-[#101828] text-[#ffd12e]"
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
                class="rounded-xl bg-[#101828] px-6 py-3.5 text-center text-base font-bold text-[#ffd12e] transition-colors duration-150 hover:bg-[#182232]"
              >
                Create a free account
              </RouterLink>
              <RouterLink
                to="/login"
                class="rounded-xl border-2 border-[#101828]/25 px-6 py-3.5 text-center text-base font-bold text-ink-950 transition-colors duration-150 hover:bg-[#101828]/10"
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
