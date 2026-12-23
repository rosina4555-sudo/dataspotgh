<script setup>
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import TrackOrder from '@/components/TrackOrder.vue'

const route = useRoute()
const appLayout = computed(() => Boolean(route.meta.appLayout))
const bareLayout = computed(() => Boolean(route.meta.bareLayout))
</script>

<template>
  <div class="flex min-h-screen flex-col bg-ink-950 text-mist-100">
    <SiteHeader v-if="!appLayout && !bareLayout" />
    <main class="flex-1">
      <RouterView />
    </main>
    <SiteFooter v-if="!appLayout && !bareLayout" />
    <TrackOrder v-if="!appLayout" />
  </div>
</template>
