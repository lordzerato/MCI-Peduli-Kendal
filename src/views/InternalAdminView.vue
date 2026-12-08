<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { sections } from '../contentModel'
import { currentSession } from '../internal'

const route = useRoute()
const user = ref(currentSession())
const peranLabel = computed(() => (user.value?.peran === 'relawan' ? 'Relawan' : 'Pengurus'))
const berlaku = computed(() => {
  const ms = user.value?.kedaluwarsa
  if (!ms) return ''
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(ms))
})
</script>

<template>
  <main v-if="user" class="mx-auto max-w-6xl px-4 pt-40 pb-24 xl:px-0">
    <p class="text-lg font-semibold tracking-tight text-gold">{{ peranLabel }}</p>
    <h1 class="mt-2 text-4xl font-semibold tracking-tighter text-gray-900 md:text-5xl">Ruang Internal</h1>
    <p class="mt-4 max-w-2xl text-lg text-gray-700">Halo, {{ user.nama || user.email }}. Pilih bagian untuk mengubah isi halaman publik.</p>

    <ul class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="item in sections" :key="item.slug">
        <RouterLink
          :to="{ name: 'internal-bagian', params: { internalKey: route.params.internalKey, bagian: item.slug } }"
          class="block h-full rounded-2xl border border-gray-200 bg-surface p-5 shadow-sm hover:border-primary/50"
        >
          <p class="font-medium text-gray-900">{{ item.judul }}</p>
          <p class="mt-1 text-sm text-gray-600">{{ item.ringkas }}</p>
        </RouterLink>
      </li>
    </ul>

    <section class="mt-8 max-w-2xl rounded-2xl border border-gray-200 bg-surface p-6 shadow-sm">
      <dl class="space-y-4 text-sm">
        <div class="flex items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <dt class="text-gray-700">Peran</dt>
          <dd class="font-medium text-gray-900">{{ peranLabel }}</dd>
        </div>
        <div class="flex items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <dt class="text-gray-700">Email</dt>
          <dd class="font-medium text-gray-900">{{ user.email }}</dd>
        </div>
        <div class="flex items-center justify-between gap-4">
          <dt class="text-gray-700">Sesi berlaku sampai</dt>
          <dd class="text-right font-medium text-gray-900">{{ berlaku }} WIB</dd>
        </div>
      </dl>
      <p class="mt-6 text-sm text-gray-600">Pengurus dan relawan dapat menyimpan perubahan. Kata sandi tidak disimpan di situs, dan sesi tab ini hilang saat tab ditutup.</p>
    </section>
  </main>
</template>
