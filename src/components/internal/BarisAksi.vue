<script setup>
defineProps({
  awal: Boolean,
  akhir: Boolean,
  satu: Boolean,
})
defineEmits(['naik', 'turun', 'hapus'])
</script>

<template>
  <div class="flex gap-2">
    <button type="button" class="rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40" :disabled="awal" @click="$emit('naik')">Naik</button>
    <button type="button" class="rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40" :disabled="akhir" @click="$emit('turun')">Turun</button>
    <button type="button" class="rounded-md border border-gray-300 bg-surface px-2.5 py-1.5 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40" :disabled="satu" @click="$emit('hapus')">Hapus</button>
  </div>
</template>
