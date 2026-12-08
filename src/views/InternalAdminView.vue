<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { currentSession, logout } from '../internal'

const route = useRoute()
const router = useRouter()
const user = ref(currentSession())
const pending = ref(false)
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

async function keluar() {
  pending.value = true
  await logout()
  await router.replace({ name: 'internal-login', params: { internalKey: route.params.internalKey } })
}
</script>

<template>
  <main v-if="user" class="mx-auto max-w-6xl px-4 pt-40 pb-24 xl:px-0">
    <p class="text-lg font-semibold tracking-tight text-gold">{{ peranLabel }}</p>
    <h1 class="mt-2 text-4xl font-semibold tracking-tighter text-gray-900 md:text-5xl">Ruang Internal</h1>
    <p class="mt-4 max-w-2xl text-lg text-gray-700">Halo, {{ user.nama || user.email }}. Halaman ini hanya untuk pengurus dan relawan.</p>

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
      <p class="mt-6 text-sm text-gray-600">Akun diatur di spreadsheet internal. Kata sandi tidak disimpan di situs, dan sesi tab ini hilang saat tab ditutup.</p>
      <button
        type="button"
        class="mt-6 inline-flex items-center justify-center rounded-md border border-gray-300 bg-surface px-5 py-3 font-medium text-gray-900 hover:bg-gray-50 disabled:cursor-wait disabled:opacity-60"
        :disabled="pending"
        @click="keluar"
      >
        Keluar
      </button>
    </section>
  </main>
</template>
