<script setup>
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import BecomeSellerSheet from '@/components/BecomeSellerSheet.vue'
import NotificationBanner from '@/components/NotificationBanner.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import TrackOrder from '@/components/TrackOrder.vue'
import WhatsAppButton from '@/components/WhatsAppButton.vue'
import { WHATSAPP_CHANNEL_URL } from '@/lib/whatsapp'

const route = useRoute()
const initialStorePath = window.location.pathname.startsWith('/store/')
const appLayout = computed(() => Boolean(route.meta.appLayout))
const showSellerSheet = computed(() => ['home', 'login', 'signup'].includes(String(route.name)))
const bareLayout = computed(
  () => Boolean(route.meta.bareLayout) || route.path.startsWith('/store/') || initialStorePath,
)
</script>

<template>
  <div class="flex min-h-screen flex-col bg-ink-950 text-mist-100">
    <SiteHeader v-if="!appLayout && !bareLayout" />
    <main class="flex-1">
      <NotificationBanner v-if="!appLayout && !bareLayout" />
      <RouterView />
    </main>
    <SiteFooter v-if="!appLayout && !bareLayout" />
    <TrackOrder />
    <BecomeSellerSheet v-if="showSellerSheet" />
    <WhatsAppButton
      v-if="!appLayout && !bareLayout"
      :url="WHATSAPP_CHANNEL_URL"
      label="WhatsApp channel"
      hint="Updates and offers"
    />
  </div>
</template>
