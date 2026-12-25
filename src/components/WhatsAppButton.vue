<script setup>
import { computed } from 'vue'
import { whatsappUrl } from '@/lib/whatsapp'

const props = defineProps({
  phone: { type: String, default: '' },
  url: { type: String, default: '' },
  message: { type: String, default: 'Hello DataSpot GH, I need help with my order.' },
  label: { type: String, default: 'Chat with us' },
  hint: { type: String, default: 'We reply fast on WhatsApp' },
  positionClass: { type: String, default: 'right-4 bottom-5 sm:right-6 sm:bottom-6' },
})

const href = computed(() => props.url || whatsappUrl(props.phone, props.message))
</script>

<template>
  <a
    v-if="href"
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    :class="[positionClass, 'wa-keep-white group fixed z-40 inline-flex items-center rounded-full']"
    :aria-label="label"
  >
    <span class="wa-halo pointer-events-none absolute inset-0 rounded-full bg-[#25D366]" aria-hidden="true"></span>
    <span
      class="relative flex items-center gap-3 rounded-full border border-white/20 bg-gradient-to-br from-[#25D366] to-[#128C7E] p-1.5 text-white shadow-[0_18px_38px_-10px_rgba(37,211,102,0.65)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_22px_44px_-8px_rgba(37,211,102,0.8)] group-active:scale-95 sm:pr-5"
    >
      <span
        class="grid size-12 shrink-0 place-items-center rounded-full bg-white/20 shadow-inner transition-transform duration-300 group-hover:rotate-6 sm:size-[52px]"
      >
        <svg viewBox="0 0 24 24" class="size-7 shrink-0 text-white" fill="currentColor" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.695.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      </span>
      <span class="hidden min-w-0 flex-col pr-0.5 text-left leading-tight sm:flex">
        <span class="font-display text-sm font-bold tracking-tight">{{ label }}</span>
        <span class="text-[11px] font-medium text-white/85">{{ hint }}</span>
      </span>
      <span class="sr-only sm:hidden">{{ label }}</span>
    </span>
  </a>
</template>

<style scoped>
.wa-halo {
  animation: wa-halo 2.6s ease-out infinite;
}

@keyframes wa-halo {
  0% {
    transform: scale(1);
    opacity: 0.45;
  }
  70%,
  100% {
    transform: scale(1.35);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wa-halo {
    animation: none;
    opacity: 0;
  }
}
</style>
