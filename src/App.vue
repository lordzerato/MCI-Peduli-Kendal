<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import WhatsAppFloat from './components/WhatsAppFloat.vue'

const route = useRoute()
const publik = computed(() => !route.meta.internalArea)
</script>

<template>
  <SiteHeader />
  <RouterView />
  <SiteFooter v-if="publik" />
  <WhatsAppFloat v-if="publik" />
</template>
