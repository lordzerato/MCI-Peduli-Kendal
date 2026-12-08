import { gateMaterial } from './internalPath'

const GATE = __INTERNAL_GATE__
const SESSION_KEY = 'mci-peduli.sesi'

let session = null
let checked = false
let inflight = null

export function internalEnabled() {
  return Boolean(GATE && authEndpoint())
}

export function authEndpoint() {
  const url = String(import.meta.env.VITE_AUTH_ENDPOINT || '').trim().replace(/\/+$/, '')
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(url)) return ''
  return url
}

export async function pathMatches(key) {
  if (!GATE || !crypto.subtle) return false
  const material = gateMaterial(key)
  if (!material) return false
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(material))
    const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
    return sama(hex, GATE)
  } catch {
    return false
  }
}

export function currentSession() {
  return session
}

export async function ensureSession() {
  if (checked) return session
  if (!inflight) inflight = refresh().finally(() => { inflight = null })
  return inflight
}

export async function login(email, kataSandi) {
  const data = await post({ aksi: 'masuk', email: String(email || '').trim(), kataSandi })
  if (!data.ok || typeof data.token !== 'string') {
    throw new Error(pesan(data, 'Email atau kata sandi salah.'))
  }
  session = normalize(data, data.token)
  checked = true
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export async function logout() {
  const token = session?.token || readStored()?.token
  session = null
  checked = true
  sessionStorage.removeItem(SESSION_KEY)
  if (!token) return
  try {
    await post({ aksi: 'keluar', token })
  } catch {
    // Sesi di tab ini sudah dihapus.
  }
}

async function refresh() {
  const stored = readStored()
  if (!stored) {
    clearStored()
    checked = true
    return null
  }
  let data
  try {
    data = await post({ aksi: 'sesi', token: stored.token })
  } catch {
    session = null
    return null
  }
  if (!data.ok) {
    clearStored()
    checked = true
    return null
  }
  try {
    session = normalize(data, stored.token)
  } catch {
    clearStored()
    checked = true
    return null
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  checked = true
  return session
}

function readStored() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data.token !== 'string' || !Number(data.kedaluwarsa)) return null
    if (Number(data.kedaluwarsa) <= Date.now()) return null
    return data
  } catch {
    return null
  }
}

function clearStored() {
  session = null
  sessionStorage.removeItem(SESSION_KEY)
}

function normalize(data, token) {
  const peran = data.peran === 'relawan' || data.peran === 'pengurus' ? data.peran : ''
  const kedaluwarsa = Number(data.kedaluwarsa)
  if (!peran || !Number.isFinite(kedaluwarsa) || !token) {
    throw new Error('Layanan masuk tidak menjawab dengan benar.')
  }
  return {
    token,
    nama: String(data.nama || '').slice(0, 80),
    email: String(data.email || '').slice(0, 120),
    peran,
    kedaluwarsa,
  }
}

export async function request(body) {
  return post(body)
}

async function post(body) {
  const endpoint = authEndpoint()
  if (!endpoint) throw new Error('Layanan internal belum dihubungkan.')
  let response
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: new URLSearchParams({ data: JSON.stringify(body) }),
      signal: AbortSignal.timeout(20000),
    })
  } catch {
    throw new Error('Tidak terhubung ke layanan internal.')
  }
  let data = null
  try {
    data = JSON.parse(await response.text())
  } catch {
    data = null
  }
  if (!data || typeof data.ok !== 'boolean') {
    throw new Error('Layanan internal tidak menjawab dengan benar.')
  }
  return data
}

function pesan(data, fallback) {
  const text = data && typeof data.pesan === 'string' ? data.pesan.trim() : ''
  if (!text || text.length > 180) return fallback
  return text
}

function sama(a, b) {
  const left = String(a)
  const right = String(b)
  const length = Math.max(left.length, right.length)
  let beda = left.length === right.length ? 0 : 1
  for (let i = 0; i < length; i += 1) {
    beda |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0)
  }
  return beda === 0
}

if (import.meta.env.DEV && (GATE || import.meta.env.VITE_AUTH_ENDPOINT) && !internalEnabled()) {
  console.warn('[internal] Ruang internal tidak aktif. Periksa INTERNAL_PATH dan VITE_AUTH_ENDPOINT.')
}
