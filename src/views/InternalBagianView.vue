<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BarisAksi from '../components/internal/BarisAksi.vue'
import { loadContent, saveSection } from '../content'
import { BANK_LOGOS, BATAS, PANJANG, bagianDari, bersih, editable, kosong } from '../contentModel'

const route = useRoute()
const router = useRouter()
const form = ref(null)
const loading = ref(true)
const pending = ref(false)
const error = ref('')
const notice = ref('')
const field = 'mt-1 w-full rounded-md border border-gray-300 bg-surface px-3 py-2 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
let kunciLokal = 0
let muatId = 0

const section = computed(() => bagianDari(route.params.bagian))

onMounted(muat)
watch(() => route.params.bagian, (next, prev) => {
  if (next !== prev) muat()
})

async function muat() {
  if (!section.value) {
    await router.replace({ name: 'internal-admin', params: { internalKey: route.params.internalKey } })
    return
  }
  const id = ++muatId
  loading.value = true
  error.value = ''
  notice.value = ''
  form.value = null
  const konten = await loadContent({ force: true })
  if (id !== muatId) return
  form.value = siapkanForm(section.value.slug, editable(section.value.slug, konten))
  loading.value = false
}

async function simpan() {
  if (!form.value || !section.value) return
  error.value = ''
  notice.value = ''
  const hasil = bersih(section.value.slug, untukBersih(section.value.slug, form.value))
  if (!hasil.ok) {
    error.value = hasil.pesan
    return
  }
  pending.value = true
  try {
    const isi = await saveSection(section.value.slug, hasil.isi)
    form.value = siapkanForm(section.value.slug, isi)
    notice.value = 'Tersimpan. Halaman publik memakai isi ini saat dibuka.'
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Konten belum tersimpan.'
  } finally {
    pending.value = false
  }
}

function siapkanForm(slug, isi) {
  if (slug === 'visi') {
    return {
      vision: isi.vision,
      missions: isi.missions.map((teks) => ({ _k: ++kunciLokal, teks })),
    }
  }
  if (slug === 'syahadat') {
    return {
      WNI: isi.WNI.map((teks) => ({ _k: ++kunciLokal, teks })),
      WNA: isi.WNA.map((teks) => ({ _k: ++kunciLokal, teks })),
    }
  }
  return tandai(isi)
}

function untukBersih(slug, nilai) {
  if (slug === 'visi') return { vision: nilai.vision, missions: nilai.missions.map((item) => item.teks) }
  if (slug === 'syahadat') {
    return {
      WNI: nilai.WNI.map((item) => item.teks),
      WNA: nilai.WNA.map((item) => item.teks),
    }
  }
  return buangKunci(nilai)
}

function tandai(nilai) {
  if (Array.isArray(nilai)) return nilai.map(tandai)
  if (nilai && typeof nilai === 'object') {
    const copy = { _k: ++kunciLokal }
    for (const [key, item] of Object.entries(nilai)) copy[key] = tandai(item)
    return copy
  }
  return nilai
}

function buangKunci(nilai) {
  if (Array.isArray(nilai)) return nilai.map(buangKunci)
  if (nilai && typeof nilai === 'object') {
    const copy = {}
    for (const [key, item] of Object.entries(nilai)) {
      if (key !== '_k') copy[key] = buangKunci(item)
    }
    return copy
  }
  return nilai
}

function pindah(list, index, arah) {
  const next = index + arah
  if (next < 0 || next >= list.length) return
  const [row] = list.splice(index, 1)
  list.splice(next, 0, row)
}

function hapus(list, index) {
  if (list.length <= 1) return
  list.splice(index, 1)
}

function tambah(list, jenis, max) {
  if (list.length >= max) return
  if (jenis === 'misi' || jenis === 'dokumen') {
    list.push({ _k: ++kunciLokal, teks: '' })
    return
  }
  list.push(tandai(kosong(jenis)))
}

function isiBank(account) {
  const names = BANK_LOGOS.map((item) => item.name)
  const next = BANK_LOGOS.find((item) => item.file === account.logo)
  if (next && (!account.bank || names.includes(account.bank))) account.bank = next.name
}
</script>

<template>
  <main v-if="section" class="mx-auto max-w-6xl px-4 pt-40 pb-24 xl:px-0">
    <p class="text-lg font-semibold tracking-tight text-gold">Kelola</p>
    <div class="mt-2 flex flex-wrap items-end justify-between gap-4">
      <h1 class="text-4xl font-semibold tracking-tighter text-gray-900 md:text-5xl">{{ section.judul }}</h1>
      <RouterLink :to="section.publicTo" class="text-sm font-medium text-primary">Lihat di situs</RouterLink>
    </div>
    <p class="mt-4 max-w-2xl text-gray-700">{{ section.ringkas }}</p>

    <p v-if="loading" class="mt-8 text-gray-600">Memuat konten…</p>

    <form v-else-if="form" class="mt-8" @submit.prevent="simpan" @input="notice = ''">
      <fieldset class="space-y-4 disabled:opacity-60" :disabled="pending">
        <template v-if="section.slug === 'pengurus'">
          <article v-for="(item, index) in form" :key="item._k" class="rounded-2xl border border-gray-200 bg-surface p-4">
            <div class="mb-3 flex items-center justify-between gap-3">
              <p class="text-sm font-medium text-gray-500">{{ index + 1 }}</p>
              <BarisAksi :awal="index === 0" :akhir="index === form.length - 1" :satu="form.length === 1" @naik="pindah(form, index, -1)" @turun="pindah(form, index, 1)" @hapus="hapus(form, index)" />
            </div>
            <div class="grid gap-4 md:grid-cols-2">
              <label class="block text-sm font-medium text-gray-900">Nama<input v-model="item.nama" required :maxlength="PANJANG.nama" :class="field" /></label>
              <label class="block text-sm font-medium text-gray-900">Jabatan<input v-model="item.jabatan" required :maxlength="PANJANG.jabatan" :class="field" /></label>
            </div>
          </article>
          <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.length >= BATAS.pengurus" @click="tambah(form, 'pengurus', BATAS.pengurus)">Tambah pengurus</button>
        </template>

        <template v-else-if="section.slug === 'program'">
          <section class="space-y-4">
            <h2 class="text-2xl font-semibold tracking-tight text-gray-900">Program utama</h2>
            <article v-for="(item, index) in form.utama" :key="item._k" class="rounded-2xl border border-gray-200 bg-surface p-4">
              <div class="mb-3 flex items-center justify-between gap-3">
                <p class="text-sm font-medium text-gray-500">{{ index + 1 }}</p>
                <BarisAksi :awal="index === 0" :akhir="index === form.utama.length - 1" :satu="form.utama.length === 1" @naik="pindah(form.utama, index, -1)" @turun="pindah(form.utama, index, 1)" @hapus="hapus(form.utama, index)" />
              </div>
              <div class="grid gap-4">
                <label class="block text-sm font-medium text-gray-900">Judul<input v-model="item.title" required :maxlength="PANJANG.judul" :class="field" /></label>
                <label class="block text-sm font-medium text-gray-900">Isi<textarea v-model="item.body" required rows="3" :maxlength="PANJANG.isi" :class="field"></textarea></label>
                <div class="grid gap-4 md:grid-cols-2">
                  <label class="block text-sm font-medium text-gray-900">Teks tombol<input v-model="item.button" required :maxlength="PANJANG.tombol" :class="field" /></label>
                  <label class="block text-sm font-medium text-gray-900">Teks WhatsApp<input v-model="item.textSent" required :maxlength="PANJANG.teksWa" :class="field" /></label>
                </div>
              </div>
            </article>
            <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.utama.length >= BATAS.utama" @click="tambah(form.utama, 'utama', BATAS.utama)">Tambah program</button>
          </section>
          <section class="space-y-4">
            <h2 class="text-2xl font-semibold tracking-tight text-gray-900">Program unggulan</h2>
            <article v-for="(group, index) in form.unggulan" :key="group._k" class="space-y-4 rounded-2xl border border-gray-200 bg-surface p-4">
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm font-medium text-gray-500">Kelompok {{ index + 1 }}</p>
                <BarisAksi :awal="index === 0" :akhir="index === form.unggulan.length - 1" :satu="form.unggulan.length === 1" @naik="pindah(form.unggulan, index, -1)" @turun="pindah(form.unggulan, index, 1)" @hapus="hapus(form.unggulan, index)" />
              </div>
              <label class="block text-sm font-medium text-gray-900">Judul<input v-model="group.title" required :maxlength="PANJANG.grup" :class="field" /></label>
              <label class="block text-sm font-medium text-gray-900">Ringkasan<textarea v-model="group.body" required rows="2" :maxlength="PANJANG.isiGrup" :class="field"></textarea></label>
              <article v-for="(child, childIndex) in group.items" :key="child._k" class="rounded-xl border border-gray-200 p-3">
                <div class="mb-3 flex items-center justify-between gap-3">
                  <p class="text-sm text-gray-500">Kegiatan {{ childIndex + 1 }}</p>
                  <BarisAksi :awal="childIndex === 0" :akhir="childIndex === group.items.length - 1" :satu="group.items.length === 1" @naik="pindah(group.items, childIndex, -1)" @turun="pindah(group.items, childIndex, 1)" @hapus="hapus(group.items, childIndex)" />
                </div>
                <label class="block text-sm font-medium text-gray-900">Judul<input v-model="child.title" required :maxlength="PANJANG.judul" :class="field" /></label>
                <label class="mt-3 block text-sm font-medium text-gray-900">Isi<textarea v-model="child.body" required rows="2" :maxlength="PANJANG.isiItem" :class="field"></textarea></label>
              </article>
              <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="group.items.length >= BATAS.item" @click="tambah(group.items, 'item', BATAS.item)">Tambah kegiatan</button>
            </article>
            <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.unggulan.length >= BATAS.unggulan" @click="tambah(form.unggulan, 'unggulan', BATAS.unggulan)">Tambah kelompok</button>
          </section>
        </template>

        <template v-else-if="section.slug === 'sosial'">
          <label v-for="item in form" :key="item.label" class="block text-sm font-medium text-gray-900">
            {{ item.label }}
            <input v-model="item.href" required type="url" :maxlength="PANJANG.href" :class="field" />
          </label>
        </template>

        <template v-else-if="section.slug === 'kontak'">
          <div class="grid gap-4 md:grid-cols-2">
            <label class="block text-sm font-medium text-gray-900">Telepon / WhatsApp<input v-model="form.phone" required type="tel" :maxlength="PANJANG.telepon" :class="field" /></label>
            <label class="block text-sm font-medium text-gray-900">Email<input v-model="form.email" required type="email" :maxlength="PANJANG.email" :class="field" /></label>
          </div>
          <label class="block text-sm font-medium text-gray-900">Alamat<textarea v-model="form.address.text" required rows="2" :maxlength="PANJANG.alamat" :class="field"></textarea></label>
          <label class="block text-sm font-medium text-gray-900">Tautan peta<input v-model="form.address.href" required type="url" :maxlength="PANJANG.peta" :class="field" /></label>
          <article v-for="(row, index) in form.hours" :key="row._k" class="rounded-2xl border border-gray-200 bg-surface p-4">
            <div class="mb-3 flex items-center justify-between gap-3">
              <p class="text-sm font-medium text-gray-500">Jam {{ index + 1 }}</p>
              <BarisAksi :awal="index === 0" :akhir="index === form.hours.length - 1" :satu="form.hours.length === 1" @naik="pindah(form.hours, index, -1)" @turun="pindah(form.hours, index, 1)" @hapus="hapus(form.hours, index)" />
            </div>
            <div class="grid gap-4 md:grid-cols-2">
              <label class="block text-sm font-medium text-gray-900">Hari<input v-model="row.day" required :maxlength="PANJANG.hari" :class="field" /></label>
              <label class="block text-sm font-medium text-gray-900">Waktu<input v-model="row.time" required :maxlength="PANJANG.jam" :class="field" /></label>
            </div>
          </article>
          <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.hours.length >= BATAS.jam" @click="tambah(form.hours, 'jam', BATAS.jam)">Tambah jam</button>
        </template>

        <template v-else-if="section.slug === 'visi'">
          <label class="block text-sm font-medium text-gray-900">Visi<textarea v-model="form.vision" required rows="4" :maxlength="PANJANG.visi" :class="field"></textarea></label>
          <article v-for="(item, index) in form.missions" :key="item._k" class="rounded-2xl border border-gray-200 bg-surface p-4">
            <div class="mb-3 flex items-center justify-between gap-3">
              <p class="text-sm font-medium text-gray-500">Misi {{ index + 1 }}</p>
              <BarisAksi :awal="index === 0" :akhir="index === form.missions.length - 1" :satu="form.missions.length === 1" @naik="pindah(form.missions, index, -1)" @turun="pindah(form.missions, index, 1)" @hapus="hapus(form.missions, index)" />
            </div>
            <textarea v-model="item.teks" required rows="3" :maxlength="PANJANG.misi" :class="field"></textarea>
          </article>
          <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.missions.length >= BATAS.misi" @click="tambah(form.missions, 'misi', BATAS.misi)">Tambah misi</button>
        </template>

        <template v-else-if="section.slug === 'legal'">
          <article v-for="(item, index) in form" :key="item._k" class="rounded-2xl border border-gray-200 bg-surface p-4">
            <div class="mb-3 flex items-center justify-between gap-3">
              <p class="text-sm font-medium text-gray-500">{{ index + 1 }}</p>
              <BarisAksi :awal="index === 0" :akhir="index === form.length - 1" :satu="form.length === 1" @naik="pindah(form, index, -1)" @turun="pindah(form, index, 1)" @hapus="hapus(form, index)" />
            </div>
            <div class="grid gap-4 md:grid-cols-3">
              <label class="block text-sm font-medium text-gray-900">Label<input v-model="item.label" required :maxlength="PANJANG.legalLabel" :class="field" /></label>
              <label class="block text-sm font-medium text-gray-900 md:col-span-2">Isi<input v-model="item.value" required :maxlength="PANJANG.legalNilai" :class="field" /></label>
            </div>
          </article>
          <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.length >= BATAS.legal" @click="tambah(form, 'legal', BATAS.legal)">Tambah baris</button>
        </template>

        <template v-else-if="section.slug === 'donasi'">
          <article v-for="(group, index) in form" :key="group._k" class="space-y-4 rounded-2xl border border-gray-200 bg-surface p-4">
            <div class="flex items-center justify-between gap-3">
              <p class="text-sm font-medium text-gray-500">Kelompok {{ index + 1 }}</p>
              <BarisAksi :awal="index === 0" :akhir="index === form.length - 1" :satu="form.length === 1" @naik="pindah(form, index, -1)" @turun="pindah(form, index, 1)" @hapus="hapus(form, index)" />
            </div>
            <label class="block text-sm font-medium text-gray-900">Judul<input v-model="group.title" required :maxlength="PANJANG.grup" :class="field" /></label>
            <article v-for="(account, accountIndex) in group.accounts" :key="account._k" class="space-y-3 rounded-xl border border-gray-200 p-3">
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm text-gray-500">Rekening {{ accountIndex + 1 }}</p>
                <BarisAksi :awal="accountIndex === 0" :akhir="accountIndex === group.accounts.length - 1" :satu="group.accounts.length === 1" @naik="pindah(group.accounts, accountIndex, -1)" @turun="pindah(group.accounts, accountIndex, 1)" @hapus="hapus(group.accounts, accountIndex)" />
              </div>
              <label class="block text-sm font-medium text-gray-900">
                Logo
                <select v-model="account.logo" :class="field" @change="isiBank(account)">
                  <option v-for="bank in BANK_LOGOS" :key="bank.file" :value="bank.file">{{ bank.name }}</option>
                </select>
              </label>
              <div class="grid gap-4 md:grid-cols-2">
                <label class="block text-sm font-medium text-gray-900">Nama bank<input v-model="account.bank" required :maxlength="PANJANG.bank" :class="field" /></label>
                <label class="block text-sm font-medium text-gray-900">Nomor rekening<input v-model="account.number" required inputmode="numeric" :maxlength="PANJANG.rekening" :class="field" /></label>
              </div>
            </article>
            <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="group.accounts.length >= BATAS.rekening" @click="tambah(group.accounts, 'rekening', BATAS.rekening)">Tambah rekening</button>
          </article>
          <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form.length >= BATAS.donasi" @click="tambah(form, 'grup', BATAS.donasi)">Tambah kelompok</button>
        </template>

        <template v-else-if="section.slug === 'syahadat'">
          <section v-for="kode in ['WNI', 'WNA']" :key="kode" class="space-y-4">
            <h2 class="text-2xl font-semibold tracking-tight text-gray-900">{{ kode }}</h2>
            <article v-for="(item, index) in form[kode]" :key="item._k" class="rounded-2xl border border-gray-200 bg-surface p-4">
              <div class="mb-3 flex items-center justify-between gap-3">
                <p class="text-sm font-medium text-gray-500">{{ index + 1 }}</p>
                <BarisAksi :awal="index === 0" :akhir="index === form[kode].length - 1" :satu="form[kode].length === 1" @naik="pindah(form[kode], index, -1)" @turun="pindah(form[kode], index, 1)" @hapus="hapus(form[kode], index)" />
              </div>
              <textarea v-model="item.teks" required rows="2" :maxlength="PANJANG.dokumen" :class="field"></textarea>
            </article>
            <button type="button" class="rounded-md border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-40" :disabled="form[kode].length >= BATAS.dokumen" @click="tambah(form[kode], 'dokumen', BATAS.dokumen)">Tambah butir</button>
          </section>
        </template>

        <template v-else-if="section.slug === 'berita'">
          <label class="block text-sm font-medium text-gray-900">Judul<input v-model="form.title" required :maxlength="PANJANG.berita" :class="field" /></label>
          <label class="block text-sm font-medium text-gray-900">Tautan<input v-model="form.href" required type="url" :maxlength="PANJANG.href" :class="field" /></label>
        </template>
      </fieldset>

      <div class="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-3 font-medium text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60" :disabled="pending">
          {{ pending ? 'Menyimpan…' : 'Simpan' }}
        </button>
        <p v-if="error" class="text-sm text-red-300" role="alert">{{ error }}</p>
        <p v-else-if="notice" class="text-sm text-primary">{{ notice }}</p>
      </div>
    </form>
  </main>
</template>
