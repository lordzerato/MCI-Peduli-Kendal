import { computed, shallowRef } from 'vue'
import { authEndpoint, currentSession, request } from './internal'
import { present } from './contentModel'

const CACHE_KEY = 'mci-peduli.konten'
const TTL = 5 * 60 * 1000

const remote = shallowRef(null)
let loadedAt = 0
let generation = 0
let inflight = null

const stored = readCache()
if (stored) {
  remote.value = stored.konten
  loadedAt = stored.at
}

export function useSiteContent() {
  ensureLoaded()
  return computed(() => present(remote.value))
}

export function loadContent({ force = false } = {}) {
  if (!force && fresh()) return Promise.resolve(remote.value)
  if (!force && inflight) return inflight
  const job = pull().finally(() => {
    if (inflight === job) inflight = null
  })
  inflight = job
  return job
}

export async function saveSection(kunci, isi) {
  const session = currentSession()
  if (!session?.token) throw new Error('Sesi berakhir. Masuk lagi.')
  const data = await request({ aksi: 'simpan', token: session.token, kunci, isi })
  if (!data.ok) {
    const text = typeof data.pesan === 'string' ? data.pesan.trim() : ''
    if (text === 'Permintaan tidak valid.') {
      throw new Error('Layanan konten belum diperbarui. Deploy ulang Apps Script, lalu jalankan siapkan.')
    }
    throw new Error(text && text.length <= 180 ? text : 'Konten belum tersimpan.')
  }
  generation += 1
  const konten = { ...(remote.value || {}), [kunci]: data.isi }
  remote.value = konten
  loadedAt = Date.now()
  writeCache(konten, loadedAt)
  return data.isi
}

function ensureLoaded() {
  if (fresh()) return
  loadContent()
}

function fresh() {
  return loadedAt > 0 && Date.now() - loadedAt < TTL
}

async function pull() {
  const gen = ++generation
  const konten = await fetchBaca()
  if (gen !== generation) return remote.value
  if (konten) {
    remote.value = konten
    writeCache(konten, Date.now())
  }
  loadedAt = Date.now()
  return remote.value
}

async function fetchBaca() {
  if (!authEndpoint()) return null
  try {
    const data = await request({ aksi: 'baca' })
    if (!data.ok || !data.konten || typeof data.konten !== 'object' || Array.isArray(data.konten)) return null
    return data.konten
  } catch {
    return null
  }
}

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    const at = Number(data?.at)
    if (!data || typeof data.konten !== 'object' || Array.isArray(data.konten) || !Number.isFinite(at)) return null
    return { at, konten: data.konten }
  } catch {
    return null
  }
}

function writeCache(konten, at) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at, konten }))
  } catch {
    // Cache tab penuh atau diblokir. Isi tetap dipakai di memori.
  }
}
