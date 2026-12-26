<script setup>
defineProps({
  modelValue: {
    type: String,
    default: 'normal',
  },
})

const emit = defineEmits(['update:modelValue'])

const tabs = [
  { id: 'normal', label: 'Normal' },
  { id: 'express', label: 'Express' },
]
</script>

<template>
  <div
    class="inline-flex w-full rounded-2xl border border-ink-700 bg-ink-900/60 p-1 sm:w-auto"
    role="tablist"
    aria-label="Package type"
  >
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.id"
      class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-150 sm:flex-none"
      :class="
        modelValue === tab.id
          ? tab.id === 'express'
            ? 'bg-[#ff7a00] font-bold text-ink-950'
            : 'bg-sun-400 font-bold text-ink-950'
          : 'text-mist-300 hover:bg-ink-800 hover:text-mist-50'
      "
      @click="emit('update:modelValue', tab.id)"
    >
      <span
        v-if="tab.id === 'express'"
        class="size-2 rounded-full"
        :class="modelValue === tab.id ? 'bg-ink-950' : 'bg-[#ff7a00]'"
        aria-hidden="true"
      ></span>
      {{ tab.label }}
    </button>
  </div>
</template>
