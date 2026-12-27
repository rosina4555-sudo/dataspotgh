<script setup>
defineProps({
  title: { type: String, default: 'Filters' },
  description: { type: String, default: '' },
  activeCount: { type: Number, default: 0 },
})
defineEmits(['apply', 'reset'])
</script>

<template>
  <form class="dash-card p-4 sm:p-5" @submit.prevent="$emit('apply')">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="font-display text-base font-bold text-white">{{ title }}</h2>
        <p v-if="description" class="mt-1 text-xs text-mist-400">{{ description }}</p>
      </div>
      <span
        v-if="activeCount > 0"
        class="rounded-full bg-sun-400/15 px-2.5 py-1 text-xs font-semibold text-sun-300 ring-1 ring-sun-400/40"
      >
        {{ activeCount }} active
      </span>
    </div>

    <div class="mt-4">
      <slot />
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <button
        type="submit"
        class="rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 transition hover:bg-sun-300"
      >
        Apply filters
      </button>
      <button
        type="button"
        class="rounded-xl border border-dash-600 px-4 py-2 text-sm font-semibold text-mist-200 transition hover:bg-dash-800"
        @click="$emit('reset')"
      >
        Reset
      </button>
      <slot name="actions" />
    </div>
  </form>
</template>
