<script setup>
import { ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()
const menuOpen = ref(false)

const links = [
  { label: 'Bundles', href: '/#bundles' },
  { label: 'How it works', href: '/#how' },
  { label: 'Track order', href: '/#track' },
]

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

</script>

<template>
  <header class="sticky top-0 z-40 border-b border-ink-700/60 bg-ink-950/85 backdrop-blur-md">
    <div class="page-wrap flex h-16 items-center justify-between gap-4 md:h-20">
      <RouterLink to="/" class="flex items-center gap-2.5" aria-label="DataSpot GH home">
        <span class="grid size-9 place-items-center rounded-xl bg-sun-400 text-ink-950">
          <svg
            viewBox="0 0 24 24"
            class="size-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M5 19v-3" />
            <path d="M10 19V9" />
            <path d="M15 19v-5" />
            <path d="M20 19V5" />
          </svg>
        </span>
        <span class="font-display text-lg font-bold tracking-tight text-mist-50">
          DataSpot<span class="text-sun-400">GH</span>
        </span>
      </RouterLink>

      <nav class="hidden items-center gap-7 md:flex" aria-label="Primary">
        <a
          v-for="link in links"
          :key="link.href"
          :href="link.href"
          class="text-sm font-medium text-mist-300 transition-colors duration-150 hover:text-mist-50"
        >
          {{ link.label }}
        </a>
      </nav>

      <div class="hidden items-center gap-2 md:flex">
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
      </div>

      <button
        type="button"
        class="grid size-10 place-items-center rounded-xl border border-ink-700 text-mist-100 transition-colors duration-150 hover:border-sun-400/60 md:hidden"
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

    <div
      v-if="menuOpen"
      id="mobile-menu"
      class="border-t border-ink-700/60 bg-ink-950/95 md:hidden"
    >
      <div class="page-wrap flex flex-col gap-1 py-4">
        <a
          v-for="link in links"
          :key="link.href"
          :href="link.href"
          class="rounded-xl px-3 py-3 text-base font-medium text-mist-200 transition-colors duration-150 hover:bg-ink-800 hover:text-mist-50"
          @click="menuOpen = false"
        >
          {{ link.label }}
        </a>
        <div class="mt-3 grid grid-cols-2 gap-3">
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
