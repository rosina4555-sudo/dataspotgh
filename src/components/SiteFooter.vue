<script setup>
import { RouterLink } from 'vue-router'

const shopLinks = [
  { label: 'Bundles', href: '/#bundles' },
  { label: 'How it works', href: '/#how' },
  { label: 'Track order', href: '/#track' },
]

const year = new Date().getFullYear()
</script>

<template>
  <footer class="mt-auto border-t border-ink-800 bg-ink-950">
    <div class="page-wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
      <div>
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
        <p class="mt-4 max-w-xs text-sm leading-relaxed text-mist-400">
          Data bundles for MTN, AirtelTigo, Telecel, and MashUp. Guest checkout first, accounts
          when you want them.
        </p>
      </div>

      <div>
        <h3 class="text-sm font-semibold text-mist-100">Shop</h3>
        <ul class="mt-4 space-y-2.5">
          <li v-for="link in shopLinks" :key="link.href">
            <a
              :href="link.href"
              class="text-sm text-mist-400 transition-colors duration-150 hover:text-sun-300"
            >
              {{ link.label }}
            </a>
          </li>
        </ul>
      </div>

      <div>
        <h3 class="text-sm font-semibold text-mist-100">Account</h3>
        <ul class="mt-4 space-y-2.5">
          <li>
            <RouterLink
              to="/login"
              class="text-sm text-mist-400 transition-colors duration-150 hover:text-sun-300"
            >
              Sign in
            </RouterLink>
          </li>
          <li>
            <RouterLink
              to="/signup"
              class="text-sm text-mist-400 transition-colors duration-150 hover:text-sun-300"
            >
              Create account
            </RouterLink>
          </li>
        </ul>
      </div>
    </div>

    <div class="border-t border-ink-800">
      <div
        class="page-wrap flex flex-col gap-2 py-5 text-xs text-mist-500 sm:flex-row sm:items-center sm:justify-between"
      >
        <p>© {{ year }} DataSpot GH. All prices in Ghana cedis.</p>
        <p>Frontend preview. Payments are not connected yet.</p>
      </div>
    </div>
  </footer>
</template>
