<script setup>
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
import { clearSession, session } from '@/lib/auth'
import { ui } from '@/lib/ui'
import { theme, toggleTheme } from '@/lib/theme'

const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)

function signOut() {
  clearSession()
  menuOpen.value = false
  router.push('/')
}

const links = [
  { label: 'Bundles', href: '/#bundles' },
  { label: 'How it works', href: '/#how' },
  { label: 'Track order', track: true },
]

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

function openTrack() {
  menuOpen.value = false
  ui.trackOpen = true
}

</script>

<template>
  <header class="sticky top-0 z-40 border-b border-ink-700/60 bg-ink-950/85 backdrop-blur-md">
    <div class="page-wrap flex h-16 items-center justify-between gap-4 md:h-20">
      <RouterLink to="/" class="flex items-center gap-2.5" aria-label="DataSpot GH home">
        <BrandLogo />
      </RouterLink>

      <nav class="hidden items-center gap-7 md:flex" aria-label="Primary">
        <template v-for="link in links" :key="link.label">
          <button
            v-if="link.track"
            type="button"
            class="text-sm font-medium text-mist-300 transition-colors duration-150 hover:text-mist-50"
            @click="openTrack"
          >
            {{ link.label }}
          </button>
          <a
            v-else
            :href="link.href"
            class="text-sm font-medium text-mist-300 transition-colors duration-150 hover:text-mist-50"
          >
            {{ link.label }}
          </a>
        </template>
      </nav>

      <div class="hidden items-center gap-2 md:flex">
        <button
          type="button"
          class="grid size-10 place-items-center rounded-xl border border-ink-700 text-mist-200 transition-colors duration-150 hover:border-sun-400/60 hover:bg-ink-800 hover:text-mist-50"
          :aria-label="theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'"
          :title="theme === 'light' ? 'Dark mode' : 'Light mode'"
          @click="toggleTheme"
        >
          <svg
            v-if="theme === 'light'"
            viewBox="0 0 24 24"
            class="size-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z" />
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
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </button>
        <template v-if="session">
          <RouterLink
            :to="session.user?.role === 'admin' ? '/admin' : '/dashboard'"
            class="rounded-xl px-4 py-2.5 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
          >
            {{ session.user?.role === 'admin' ? 'Admin console' : 'Dashboard' }}
          </RouterLink>
          <button
            type="button"
            class="rounded-xl border border-ink-600 px-4 py-2.5 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
            @click="signOut"
          >
            Sign out
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/login"
            class="rounded-xl px-4 py-2.5 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
          >
            Sign in
          </RouterLink>
          <RouterLink
            to="/signup"
            class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 active:bg-sun-500"
          >
            Create account
          </RouterLink>
        </template>
      </div>

      <div class="flex items-center gap-2 md:hidden">
        <button
          type="button"
          class="grid size-10 place-items-center rounded-xl border border-ink-700 text-mist-100 transition-colors duration-150 hover:border-sun-400/60"
          :aria-label="theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'"
          :title="theme === 'light' ? 'Dark mode' : 'Light mode'"
          @click="toggleTheme"
        >
          <svg
            v-if="theme === 'light'"
            viewBox="0 0 24 24"
            class="size-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z" />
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
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </button>
        <button
          type="button"
          class="grid size-10 place-items-center rounded-xl border border-ink-700 text-mist-100 transition-colors duration-150 hover:border-sun-400/60"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          aria-label="Toggle menu"
          @click="menuOpen = !menuOpen"
        >
        <svg
          v-if="!menuOpen"
          viewBox="0 0 24 24"
          class="size-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </svg>
        <svg
          v-else
          viewBox="0 0 24 24"
          class="size-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </svg>
        </button>
      </div>
    </div>

    <div
      v-if="menuOpen"
      id="mobile-menu"
      class="border-t border-ink-700/60 bg-ink-950/95 md:hidden"
    >
      <div class="page-wrap flex flex-col gap-1 py-4">
        <template v-for="link in links" :key="link.label">
          <button
            v-if="link.track"
            type="button"
            class="rounded-xl px-3 py-3 text-left text-base font-medium text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
            @click="openTrack"
          >
            {{ link.label }}
          </button>
          <a
            v-else
            :href="link.href"
            class="rounded-xl px-3 py-3 text-base font-medium text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
            @click="menuOpen = false"
          >
            {{ link.label }}
          </a>
        </template>
        <div v-if="session" class="mt-3 grid grid-cols-2 gap-3">
          <RouterLink
            :to="session.user?.role === 'admin' ? '/admin' : '/dashboard'"
            class="rounded-xl bg-sun-400 px-4 py-3 text-center text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            @click="menuOpen = false"
          >
            {{ session.user?.role === 'admin' ? 'Admin console' : 'Dashboard' }}
          </RouterLink>
          <button
            type="button"
            class="rounded-xl border border-ink-600 px-4 py-3 text-center text-sm font-semibold text-mist-100 transition-colors duration-150 hover:bg-ink-800"
            @click="signOut"
          >
            Sign out
          </button>
        </div>
        <div v-else class="mt-3 grid grid-cols-2 gap-3">
          <RouterLink
            to="/login"
            class="rounded-xl border border-ink-600 px-4 py-3 text-center text-sm font-semibold text-mist-100 transition-colors duration-150 hover:bg-ink-800"
            @click="menuOpen = false"
          >
            Sign in
          </RouterLink>
          <RouterLink
            to="/signup"
            class="rounded-xl bg-sun-400 px-4 py-3 text-center text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            @click="menuOpen = false"
          >
            Create account
          </RouterLink>
        </div>
      </div>
    </div>
  </header>
</template>
