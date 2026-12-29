<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
import NotificationBanner from '@/components/NotificationBanner.vue'
import PromoBanner from '@/components/PromoBanner.vue'
import PromoRedeemWidget from '@/components/PromoRedeemWidget.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import WhatsAppButton from '@/components/WhatsAppButton.vue'
import { WHATSAPP_CHANNEL_URL } from '@/lib/whatsapp'
import { clearSession, getSession, session } from '@/lib/auth'
import { loadPromoStatus } from '@/lib/promo'

const route = useRoute()
const router = useRouter()
const drawerOpen = ref(false)

const user = computed(() => getSession()?.user ?? session.value?.user ?? {})
const pageTitle = computed(() => route.meta.title ?? 'Overview')
const initials = computed(() => {
  const name = String(user.value.name ?? '').trim()
  if (!name) return 'U'
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
})

const isAgent = computed(() => user.value.role === 'agent')

const agentNav = [
  {
    name: 'dashboard-agent-store',
    label: 'My store',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M4 9.5 5.5 5h13L20 9.5', 'M4 9.5h16V20H4z', 'M9 20v-5h6v5'],
  },
  {
    name: 'dashboard-agent-orders',
    label: 'Store orders',
    tile: 'bg-[#17345c] text-[#4da3ff]',
    paths: ['M6 4h12v16H6z', 'M9 9h6', 'M9 13h6', 'M9 17h4'],
  },
  {
    name: 'dashboard-agent-afa-orders',
    label: 'AFA orders',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', 'M9 12l2 2 4-4'],
  },
  {
    name: 'dashboard-agent-earnings',
    label: 'Earnings',
    tile: 'bg-[#103a2c] text-[#34d399]',
    paths: ['M3 7h18v12H3z', 'M3 10.5h18', 'M16 14.5h2.5'],
  },
]

const nav = [
  {
    name: 'dashboard',
    label: 'Overview',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z'],
  },
  {
    name: 'dashboard-buy',
    label: 'Buy data',
    tile: 'bg-[#ffcb05] text-ink-950',
    paths: ['M13 2 4 14h6l-1 8 9-12h-6z'],
  },
  {
    name: 'dashboard-orders',
    label: 'Orders',
    tile: 'bg-[#17345c] text-[#4da3ff]',
    paths: ['M12 3 4 7.5v9L12 21l8-4.5v-9z', 'M4 7.5 12 12l8-4.5', 'M12 12v9'],
  },
  {
    name: 'dashboard-afa-orders',
    label: 'AFA orders',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', 'M9 12l2 2 4-4'],
  },
  {
    name: 'dashboard-transactions',
    label: 'Transactions',
    tile: 'bg-[#2c1f5c] text-[#a78bfa]',
    paths: ['M4 8h14l-3-3', 'M20 16H6l3 3'],
  },
  {
    name: 'dashboard-wallet',
    label: 'Wallet',
    tile: 'bg-[#103a2c] text-[#34d399]',
    paths: ['M3 7h18v12H3z', 'M3 10.5h18', 'M16 14.5h2.5'],
  },
  {
    name: 'dashboard-profile',
    label: 'Profile',
    tile: 'bg-[#17345c] text-[#60a5fa]',
    paths: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  },
]

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
  },
)

watch(drawerOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

let promoPoll = null

onMounted(() => {
  loadPromoStatus()
  promoPoll = window.setInterval(() => {
    loadPromoStatus({ force: true })
  }, 60000)
})

onUnmounted(() => {
  document.body.style.overflow = ''
  if (promoPoll) window.clearInterval(promoPoll)
})

function signOut() {
  clearSession()
  drawerOpen.value = false
  router.push('/login')
}
</script>

<template>
  <div class="dash-shell min-h-screen text-mist-100">
    <header class="sticky top-0 z-30 border-b border-dash-700/60 bg-dash-950/90 backdrop-blur-md lg:hidden">
      <div class="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <RouterLink to="/" class="flex items-center gap-2" aria-label="DataSpot GH home">
          <BrandLogo />
        </RouterLink>
        <div class="flex items-center gap-2.5">
          <ThemeToggle />
          <RouterLink
            :to="{ name: 'dashboard-wallet' }"
            class="grid size-10 place-items-center rounded-xl bg-dash-800/70 text-mist-200 transition-colors duration-150 hover:bg-dash-800 hover:text-white"
            aria-label="Wallet"
          >
            <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 7h18v12H3z" />
              <path d="M3 10.5h18" />
              <path d="M16 14.5h2.5" />
            </svg>
          </RouterLink>
          <button
            type="button"
            class="grid size-10 place-items-center rounded-xl bg-sun-400 text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            aria-controls="dashboard-sidebar"
            :aria-expanded="drawerOpen"
            aria-label="Open dashboard menu"
            @click="drawerOpen = true"
          >
            <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto w-full max-w-7xl px-4 pt-5 pb-28 sm:px-6 lg:grid lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-7 lg:pb-10">
      <aside
        class="sticky top-7 hidden max-h-[calc(100vh-3.5rem)] flex-col overflow-y-auto rounded-[28px] border border-dash-700/70 bg-dash-900 p-4 lg:flex"
        aria-label="Dashboard navigation"
      >
        <div class="flex items-center justify-between gap-2 px-1.5 py-1">
          <RouterLink to="/" class="flex items-center gap-2" aria-label="DataSpot GH home">
            <BrandLogo />
          </RouterLink>
          <ThemeToggle />
        </div>

        <RouterLink
          :to="{ name: 'dashboard-profile' }"
          class="mt-4 flex items-center gap-3 rounded-2xl border border-dash-700/70 bg-dash-850/70 p-3 transition-colors duration-150 hover:border-aqua-500/50"
        >
          <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-aqua-500/20 font-display text-sm font-bold text-aqua-200">
            {{ initials }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-white">{{ user.name }}</p>
            <p class="truncate text-xs text-mist-400">View profile</p>
          </div>
          <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-400" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </RouterLink>

        <p class="mt-5 px-2 text-[11px] font-semibold tracking-[0.18em] text-mist-500 uppercase">Account</p>
        <nav class="mt-2 space-y-1">
          <RouterLink
            v-for="item in nav"
            :key="item.name"
            :to="{ name: item.name }"
            class="flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-semibold transition-colors duration-150"
            :class="route.name === item.name ? 'bg-dash-800/80 text-white' : 'text-mist-200 hover:bg-dash-850 hover:text-white'"
            :aria-current="route.name === item.name ? 'page' : undefined"
          >
            <span class="grid size-9 shrink-0 place-items-center rounded-xl" :class="item.tile">
              <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path v-for="(d, index) in item.paths" :key="index" :d="d" />
              </svg>
            </span>
            <span class="flex-1">{{ item.label }}</span>
            <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </RouterLink>
        </nav>

        <template v-if="isAgent">
          <p class="mt-5 px-2 text-[11px] font-semibold tracking-[0.18em] text-mist-500 uppercase">Agent</p>
          <nav class="mt-2 space-y-1">
            <RouterLink
              v-for="item in agentNav"
              :key="item.name"
              :to="{ name: item.name }"
              class="flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-semibold transition-colors duration-150"
              :class="route.name === item.name ? 'bg-dash-800/80 text-white' : 'text-mist-200 hover:bg-dash-850 hover:text-white'"
              :aria-current="route.name === item.name ? 'page' : undefined"
            >
              <span class="grid size-9 shrink-0 place-items-center rounded-xl" :class="item.tile">
                <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path v-for="(d, index) in item.paths" :key="index" :d="d" />
                </svg>
              </span>
              <span class="flex-1">{{ item.label }}</span>
              <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </RouterLink>
          </nav>
        </template>

        <button
          type="button"
          class="mt-5 flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold text-mist-300 transition-colors duration-150 hover:bg-dash-850 hover:text-white"
          @click="signOut"
        >
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4a1d2c] text-[#fda4af]">
            <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
              <path d="M15 8l4 4-4 4" />
              <path d="M19 12H9" />
            </svg>
          </span>
          Sign out
        </button>
      </aside>

      <div class="min-w-0">
        <NotificationBanner embedded />
        <PromoBanner />
        <div class="mb-5">
          <p class="text-[11px] font-semibold tracking-[0.18em] text-mist-400 uppercase lg:hidden">My account</p>
          <h1 class="mt-1 font-display text-2xl font-bold tracking-tight text-white lg:text-[1.7rem]">{{ pageTitle }}</h1>
          <p class="mt-1 text-sm text-mist-400">Manage your data bundles, wallet and account.</p>
        </div>
        <RouterView />
      </div>
    </div>

    <nav
      class="fixed inset-x-0 bottom-0 z-30 border-t border-dash-700/70 bg-dash-950/95 backdrop-blur-md lg:hidden"
      aria-label="Quick navigation"
    >
      <div class="mx-auto grid h-[68px] max-w-md grid-cols-3 items-center px-6">
        <RouterLink
          :to="{ name: 'dashboard' }"
          class="flex flex-col items-center gap-1 text-[11px] font-medium transition-colors duration-150"
          :class="route.name === 'dashboard' ? 'text-white' : 'text-mist-400 hover:text-mist-100'"
        >
          <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
          </svg>
          Home
        </RouterLink>
        <RouterLink
          :to="{ name: 'dashboard-buy' }"
          class="mx-auto -mt-5 grid size-12 place-items-center rounded-2xl bg-sun-400 text-ink-950 shadow-lg shadow-sun-400/25 transition-colors duration-150 hover:bg-sun-300"
          aria-label="Buy data"
        >
          <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </RouterLink>
        <RouterLink
          :to="{ name: 'dashboard-orders' }"
          class="flex flex-col items-center gap-1 text-[11px] font-medium transition-colors duration-150"
          :class="route.name === 'dashboard-orders' ? 'text-white' : 'text-mist-400 hover:text-mist-100'"
        >
          <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
            <path d="M4 7.5 12 12l8-4.5" />
            <path d="M12 12v9" />
          </svg>
          Orders
        </RouterLink>
      </div>
    </nav>

    <WhatsAppButton
      :url="WHATSAPP_CHANNEL_URL"
      label="WhatsApp channel"
      hint="Updates and offers"
      position-class="right-4 bottom-24 lg:right-6 lg:bottom-6"
    />

    <PromoRedeemWidget />

    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="drawerOpen" class="fixed inset-0 z-50 lg:hidden">
          <div class="absolute inset-0 bg-[#0b1a30]/70 backdrop-blur-sm" @click="drawerOpen = false"></div>
          <aside
            id="dashboard-sidebar"
            class="absolute top-0 right-0 flex h-full w-[300px] max-w-[86vw] flex-col border-l border-dash-700/70 bg-dash-900 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
          >
            <div class="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
              <h2 class="font-display text-xl font-bold text-white">Menu</h2>
              <button
                type="button"
                class="grid size-9 shrink-0 place-items-center rounded-xl bg-dash-800/80 text-mist-200 transition-colors duration-150 hover:bg-dash-800 hover:text-white"
                aria-label="Close dashboard menu"
                @click="drawerOpen = false"
              >
                <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div class="flex-1 overflow-y-auto px-4 pb-4">
              <RouterLink
                :to="{ name: 'dashboard-profile' }"
                class="flex items-center gap-3 rounded-2xl border border-dash-700/70 bg-dash-850/60 p-3 transition-colors duration-150 hover:border-aqua-500/50"
              >
                <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-aqua-500/20 font-display text-sm font-bold text-aqua-200">
                  {{ initials }}
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-white">{{ user.name }}</p>
                  <p class="truncate text-xs text-mist-400">View profile</p>
                </div>
                <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-400" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </RouterLink>

              <p class="mt-5 px-1 text-[11px] font-semibold tracking-[0.18em] text-mist-500 uppercase">Account</p>
              <nav class="mt-1.5 space-y-1">
                <RouterLink
                  v-for="item in nav"
                  :key="item.name"
                  :to="{ name: item.name }"
                  class="flex items-center gap-3 rounded-2xl px-1 py-2 text-sm font-semibold transition-colors duration-150"
                  :class="route.name === item.name ? 'text-white' : 'text-mist-200 hover:text-white'"
                  :aria-current="route.name === item.name ? 'page' : undefined"
                >
                  <span class="grid size-10 shrink-0 place-items-center rounded-xl" :class="item.tile">
                    <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path v-for="(d, index) in item.paths" :key="index" :d="d" />
                    </svg>
                  </span>
                  <span class="flex-1">{{ item.label }}</span>
                  <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </RouterLink>
              </nav>

              <template v-if="isAgent">
                <p class="mt-5 px-1 text-[11px] font-semibold tracking-[0.18em] text-mist-500 uppercase">Agent</p>
                <nav class="mt-1.5 space-y-1">
                  <RouterLink
                    v-for="item in agentNav"
                    :key="item.name"
                    :to="{ name: item.name }"
                    class="flex items-center gap-3 rounded-2xl px-1 py-2 text-sm font-semibold transition-colors duration-150"
                    :class="route.name === item.name ? 'text-white' : 'text-mist-200 hover:text-white'"
                    :aria-current="route.name === item.name ? 'page' : undefined"
                  >
                    <span class="grid size-10 shrink-0 place-items-center rounded-xl" :class="item.tile">
                      <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path v-for="(d, index) in item.paths" :key="index" :d="d" />
                      </svg>
                    </span>
                    <span class="flex-1">{{ item.label }}</span>
                    <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </RouterLink>
                </nav>
              </template>

              <button
                type="button"
                class="mt-4 flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left text-sm font-semibold text-mist-200 transition-colors duration-150 hover:text-white"
                @click="signOut"
              >
                <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#4a1d2c] text-[#fda4af]">
                  <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
                    <path d="M15 8l4 4-4 4" />
                    <path d="M19 12H9" />
                  </svg>
                </span>
                Sign out
                <svg viewBox="0 0 24 24" class="ml-auto size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.2s ease;
}
.drawer-enter-active aside,
.drawer-leave-active aside {
  transition: transform 0.22s ease;
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}
.drawer-enter-from aside,
.drawer-leave-to aside {
  transform: translateX(100%);
}
</style>
