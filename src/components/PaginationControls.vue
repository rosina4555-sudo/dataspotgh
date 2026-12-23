<script setup>
import { computed } from 'vue'

const props = defineProps({
  meta: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['change'])

const current = computed(() => Number(props.meta?.page ?? 1))
const totalPages = computed(() => Math.max(1, Number(props.meta?.total_pages ?? 1)))
const total = computed(() => Number(props.meta?.total ?? 0))

const items = computed(() => {
  const tp = totalPages.value
  const cur = current.value
  if (tp <= 7) return Array.from({ length: tp }, (_, index) => index + 1)
  const pages = [1]
  const start = Math.max(2, cur - 1)
  const end = Math.min(tp - 1, cur + 1)
  if (start > 2) pages.push('...')
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < tp - 1) pages.push('...')
  pages.push(tp)
  return pages
})

function go(page) {
  const next = Math.min(totalPages.value, Math.max(1, page))
  if (next === current.value) return
  emit('change', next)
}
</script>

<template>
  <nav
    v-if="total > 0"
    class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dash-700/60 pt-4"
    aria-label="Pagination"
  >
    <p class="text-xs text-mist-400">
      Page <span class="num font-semibold text-mist-200">{{ current }}</span>
      of <span class="num font-semibold text-mist-200">{{ totalPages }}</span>
      · <span class="num">{{ total }}</span> total
    </p>

    <div class="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition-colors duration-150 hover:bg-dash-800 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="current <= 1"
        aria-label="Previous page"
        @click="go(current - 1)"
      >
        Previous
      </button>

      <template v-for="(item, index) in items" :key="`${item}-${index}`">
        <span v-if="item === '...'" class="px-1.5 text-xs text-mist-500" aria-hidden="true">…</span>
        <button
          v-else
          type="button"
          class="num min-w-8 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150"
          :class="item === current ? 'bg-sun-400 text-ink-950' : 'border border-dash-600 text-mist-200 hover:bg-dash-800'"
          :aria-current="item === current ? 'page' : undefined"
          :aria-label="`Page ${item}`"
          @click="go(item)"
        >
          {{ item }}
        </button>
      </template>

      <button
        type="button"
        class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition-colors duration-150 hover:bg-dash-800 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="current >= totalPages"
        aria-label="Next page"
        @click="go(current + 1)"
      >
        Next
      </button>
    </div>
  </nav>
</template>
