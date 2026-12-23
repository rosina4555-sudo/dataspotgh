<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import TrackOrder from '@/components/TrackOrder.vue'
import WhatsAppButton from '@/components/WhatsAppButton.vue'
import { fetchSupportPhone } from '@/lib/contact'

const route = useRoute()
const appLayout = computed(() => Boolean(route.meta.appLayout))
const bareLayout = computed(() => Boolean(route.meta.bareLayout))
const supportPhone = ref('')

onMounted(async () => {
  supportPhone.value = await fetchSupportPhone()
})
</script>

<template>
  <div class="flex min-h-screen flex-col bg-ink-950 text-mist-100">
    <SiteHeader v-if="!appLayout && !bareLayout" />
    <main class="flex-1">
      <RouterView />
    </main>
    <SiteFooter v-if="!appLayout && !bareLayout" />
    <TrackOrder v-if="!appLayout" />
    <WhatsAppButton
      v-if="!appLayout && !bareLayout"
      :phone="supportPhone"
      message="Hello DataSpot GH, I need help with a data order."
      label="Chat with us"
      hint="We reply fast on WhatsApp"
    />
  </div>
</template>
