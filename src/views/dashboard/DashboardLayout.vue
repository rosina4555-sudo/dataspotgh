<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
import { clearSession, getSession, session } from '@/lib/auth'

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

const nav = [
  { name: 'dashboard', label: 'Overview', icon: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z' },
  { name: 'dashboard-buy', label: 'Buy data', icon: 'M13 2L4 14h6l-1 8 9-12h-6l1-8z' },
  { name: 'dashboard-orders', label: 'Orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6' },
  { name: 'dashboard-transactions', label: 'Transactions', icon: 'M4 8h14l-3-3M20 16H6l3 3' },
  { name: 'dashboard-wallet', label: 'Wallet', icon: 'M3 7h18v12H3zM3 10h18M16 14h2' },
  { name: 'dashboard-profile', label: 'Profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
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

onUnmounted(() => {
  document.body.style.overflow = ''
})

function signOut() {
  clearSession()
  drawerOpen.value = false
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen bg-ink-950 text-mist-100">
    <header class="sticky top-0 z-30 border-b border-ink-700/60 bg-ink-950/90 backdrop-blur-md lg:hidden">
      <div class="page-wrap flex h-16 items-center justify-between gap-3">
        <RouterLink to="/dashboard" class="flex items-center gap-2" aria-label="Dashboard home">
          <BrandLogo />
        </RouterLink>
        <div class="flex items-center gap-2">
          <span class="hidden text-xs text-mist-400 sm:inline">{{ user.name }}</span>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-900 px-4 py-2.5 text-sm font-semibold text-mist-100 transition-colors duration-150 hover:bg-ink-800"
            aria-controls="dashboard-sidebar"
            :aria-expanded="drawerOpen"
            aria-label="Open dashboard menu"
            @click="drawerOpen = true"
          >
            <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            Menu
          </button>
        </div>
      </div>
    </header>

    <div class="page-wrap py-6 md:py-10">
      <div class="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <aside
          class="sticky top-6 hidden rounded-2xl border border-ink-700 bg-ink-900/70 p-4 lg:block"
          aria-label="Dashboard navigation"
        >
          <RouterLink to="/dashboard" class="mb-4 flex items-center gap-2" aria-label="Dashboard home">
            <BrandLogo />
          </RouterLink>

          <div class="flex items-center gap-3 rounded-xl bg-ink-850 px-3 py-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-sun-400 font-display text-sm font-bold text-ink-950">
              {{ initials }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-mist-50">{{ user.name }}</p>
              <p class="truncate text-xs text-mist-400">{{ user.email }}</p>
            </div>
          </div>

          <nav class="mt-4 space-y-1">
            <RouterLink
              v-for="item in nav"
              :key="item.name"
              :to="{ name: item.name }"
              class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150"
              :class="route.name === item.name ? 'bg-sun-400 text-ink-950 font-bold' : 'text-mist-300 hover:bg-ink-800 hover:text-mist-50'"
            >
              <svg viewBox="0 0 24 24" class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path :d="item.icon" />
              </svg>
              {{ item.label }}
            </RouterLink>
          </nav>

          <button
            type="button"
            class="mt-4 w-full rounded-xl border border-ink-600 px-3 py-2.5 text-left text-sm font-semibold text-mist-300 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
            @click="signOut"
          >
            Sign out
          </button>
        </aside>

        <div class="min-w-0">
          <div class="mb-5">
            <p class="text-xs font-semibold tracking-widest text-mist-400 uppercase lg:hidden">My account</p>
            <h1 class="mt-1 font-display text-2xl font-bold tracking-tight text-mist-50 lg:text-3xl">{{ pageTitle }}</h1>
            <p class="mt-1 text-sm text-mist-400">Manage your data bundles, wallet and account.</p>
          </div>
          <RouterView />
        </div>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="drawerOpen" class="fixed inset-0 z-50 lg:hidden">
          <div class="absolute inset-0 bg-ink-950/75 backdrop-blur-sm" @click="drawerOpen = false"></div>
          <aside
            id="dashboard-sidebar"
            class="absolute top-0 right-0 flex h-full w-72 max-w-[85vw] flex-col border-l border-ink-700 bg-ink-900 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
          >
            <div class="flex items-center justify-between gap-3 border-b border-ink-700 px-4 py-4">
              <RouterLink to="/dashboard" class="flex items-center gap-2" aria-label="Dashboard home">
                <BrandLogo />
              </RouterLink>
              <button
                type="button"
                class="grid size-9 shrink-0 place-items-center rounded-lg text-mist-300 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
                aria-label="Close dashboard menu"
                @click="drawerOpen = false"
              >
                <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div class="flex items-center gap-3 border-b border-ink-700 px-4 py-4">
              <span class="grid size-10 shrink-0 place-items-center rounded-full bg-sun-400 font-display text-sm font-bold text-ink-950">
                {{ initials }}
              </span>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-mist-50">{{ user.name }}</p>
                <p class="truncate text-xs text-mist-400">{{ user.email }}</p>
              </div>
            </div>

            <nav class="flex-1 space-y-1 overflow-y-auto p-3">
              <RouterLink
                v-for="item in nav"
                :key="item.name"
                :to="{ name: item.name }"
                class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors duration-150"
                :class="route.name === item.name ? 'bg-sun-400 text-ink-950 font-bold' : 'text-mist-200 hover:bg-ink-800 hover:text-mist-50'"
              >
                <svg viewBox="0 0 24 24" class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path :d="item.icon" />
                </svg>
                {{ item.label }}
              </RouterLink>
            </nav>

            <div class="border-t border-ink-700 p-3">
              <button
                type="button"
                class="w-full rounded-xl border border-ink-600 px-3 py-3 text-left text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
                @click="signOut"
              >
                Sign out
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
  transition: transform 0.2s ease;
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
