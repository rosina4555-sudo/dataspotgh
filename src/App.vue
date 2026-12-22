<script setup>
import { RouterView } from 'vue-router'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import TrackOrder from '@/components/TrackOrder.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-ink-950 text-mist-100">
    <SiteHeader />
    <main class="flex-1">
      <RouterView />
    </main>
    <SiteFooter />
    <TrackOrder />
  </div>
</template>
