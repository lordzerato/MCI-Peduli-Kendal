<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '../internal'

const route = useRoute()
const router = useRouter()
const email = ref('')
const kataSandi = ref('')
const error = ref('')
const pending = ref(false)

async function submit() {
  error.value = ''
  pending.value = true
  try {
    await login(email.value, kataSandi.value)
    kataSandi.value = ''
    await router.replace({ name: 'internal-admin', params: { internalKey: route.params.internalKey } })
  } catch (err) {
    kataSandi.value = ''
    error.value = err instanceof Error ? err.message : 'Email atau kata sandi salah.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="mx-auto flex max-w-6xl px-4 pt-40 pb-24 xl:px-0">
    <form class="w-full max-w-md space-y-4 rounded-2xl border border-gray-200 bg-surface p-6 shadow-sm" @submit.prevent="submit">
      <div>
        <p class="text-lg font-semibold tracking-tight text-gold">Internal</p>
        <h1 class="mt-2 text-4xl font-semibold tracking-tighter text-gray-900">Masuk</h1>
        <p class="mt-3 text-sm text-gray-600">Untuk pengurus dan relawan. Minta kata sandi ke ketua jika belum punya.</p>
      </div>
      <label class="block text-sm font-medium text-gray-900">
        Email
        <input
          v-model="email"
          type="email"
          name="username"
          autocomplete="username"
          required
          maxlength="120"
          spellcheck="false"
          class="mt-1 w-full rounded-md border border-gray-300 bg-surface px-3 py-2 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <label class="block text-sm font-medium text-gray-900">
        Kata sandi
        <input
          v-model="kataSandi"
          type="password"
          name="password"
          autocomplete="current-password"
          required
          minlength="8"
          maxlength="72"
          class="mt-1 w-full rounded-md border border-gray-300 bg-surface px-3 py-2 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <p v-if="error" class="text-sm text-red-300" role="alert">{{ error }}</p>
      <button
        type="submit"
        class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-3 font-medium text-white hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
        :disabled="pending"
      >
        {{ pending ? 'Memeriksa…' : 'Masuk' }}
      </button>
    </form>
  </main>
</template>
