import {
  address,
  contact,
  donationGroups,
  leaders,
  legal,
  missions,
  news,
  programGroups,
  programs,
  socials,
  syahadatDocs,
  vision,
  pillars,
  stats,
} from './data'

export const FOTO_PENGURUS = 'muslim-man-avatar-anonim.png'

export const BANK_LOGOS = [
  { file: 'bsi.svg', name: 'Bank Syariah Indonesia' },
  { file: 'bca.svg', name: 'BCA Syariah' },
  { file: 'btn.svg', name: 'Bank Tabungan Negara' },
]

const SOSIAL = ['Facebook', 'Instagram', 'TikTok']

export const BATAS = {
  pengurus: 12,
  utama: 6,
  unggulan: 6,
  item: 8,
  misi: 8,
  legal: 12,
  donasi: 4,
  rekening: 6,
  dokumen: 12,
  jam: 7,
}

export const PANJANG = {
  nama: 80,
  jabatan: 80,
  judul: 80,
  isi: 400,
  tombol: 40,
  teksWa: 80,
  grup: 80,
  isiGrup: 300,
  isiItem: 240,
  href: 300,
  telepon: 30,
  email: 120,
  hari: 40,
  jam: 40,
  alamat: 200,
  peta: 400,
  visi: 500,
  misi: 300,
  legalLabel: 60,
  legalNilai: 160,
  bank: 80,
  rekening: 20,
  dokumen: 200,
  berita: 140,
}

export const sections = [
  { slug: 'pengurus', label: 'Pengurus', judul: 'Pengurus', ringkas: 'Nama dan jabatan di halaman tentang.', publicTo: '/tentang' },
  { slug: 'program', label: 'Program', judul: 'Program', ringkas: 'Program utama dan program unggulan di beranda.', publicTo: { path: '/', hash: '#program' } },
  { slug: 'sosial', label: 'Sosial', judul: 'Media sosial', ringkas: 'Tautan Facebook, Instagram, dan TikTok.', publicTo: '/' },
  { slug: 'kontak', label: 'Kontak', judul: 'Kontak', ringkas: 'Telepon, email, jam, dan alamat.', publicTo: '/kontak' },
  { slug: 'visi', label: 'Visi', judul: 'Visi dan misi', ringkas: 'Kalimat visi dan daftar misi.', publicTo: '/tentang' },
  { slug: 'legal', label: 'Legal', judul: 'Legalitas', ringkas: 'Nama yayasan, nomor akta, dan tahun.', publicTo: '/tentang' },
  { slug: 'donasi', label: 'Donasi', judul: 'Rekening donasi', ringkas: 'Nama bank, logo, dan nomor rekening.', publicTo: '/rekening' },
  { slug: 'syahadat', label: 'Syahadat', judul: 'Dokumen syahadat', ringkas: 'Persyaratan dokumen untuk WNI dan WNA.', publicTo: '/syahadat' },
  { slug: 'berita', label: 'Berita', judul: 'Berita', ringkas: 'Judul dan tautan berita di beranda.', publicTo: '/' },
]

export function bagianDari(slug) {
  return sections.find((item) => item.slug === slug) || null
}

export function kosong(jenis) {
  if (jenis === 'pengurus') return { nama: '', jabatan: '' }
  if (jenis === 'utama') return { title: '', body: '', button: '', textSent: '', ikon: null }
  if (jenis === 'unggulan') return { title: '', body: '', items: [{ title: '', body: '' }] }
  if (jenis === 'item') return { title: '', body: '' }
  if (jenis === 'jam') return { day: '', time: '' }
  if (jenis === 'legal') return { label: '', value: '' }
  if (jenis === 'grup') return { title: '', accounts: [{ bank: 'Bank Syariah Indonesia', logo: 'bsi.svg', number: '' }] }
  if (jenis === 'rekening') return { bank: 'Bank Syariah Indonesia', logo: 'bsi.svg', number: '' }
  return ''
}

export function present(konten) {
  const program = ambil('program', konten)
  const visi = ambil('visi', konten)
  const kontak = ambil('kontak', konten)
  const sosial = ambil('sosial', konten)
  const jalur = Object.fromEntries(socials.map((item) => [item.label, item.path]))
  const utama = program.utama.map((item) => ({
    ...item,
    icon: Number.isInteger(item.ikon) && programs[item.ikon] ? programs[item.ikon].icon : null,
  }))
  const jumlahUnggulan = program.unggulan.reduce((total, group) => total + group.items.length, 0)
  const nilai = ['1', String(visi.missions.length), String(utama.length), String(jumlahUnggulan)]
  return {
    news: ambil('berita', konten),
    programs: utama,
    programGroups: program.unggulan,
    pillars,
    stats: stats.map((item, index) => ({ ...item, value: nilai[index] })),
    socials: sosial.map((item) => ({ label: item.label, href: item.href, path: jalur[item.label] })),
    address: kontak.address,
    contact: { phone: kontak.phone, email: kontak.email, hours: kontak.hours },
    vision: visi.vision,
    missions: visi.missions,
    legal: ambil('legal', konten),
    leaders: ambil('pengurus', konten).map((item) => ({ ...item, foto: FOTO_PENGURUS })),
    donationGroups: ambil('donasi', konten),
    syahadatDocs: ambil('syahadat', konten),
  }
}

export function editable(slug, konten) {
  return JSON.parse(JSON.stringify(ambil(slug, konten)))
}

export function bersih(slug, isi) {
  if (slug === 'pengurus') return bersihPengurus(isi)
  if (slug === 'program') return bersihProgram(isi)
  if (slug === 'sosial') return bersihSosial(isi)
  if (slug === 'kontak') return bersihKontak(isi)
  if (slug === 'visi') return bersihVisi(isi)
  if (slug === 'legal') return bersihLegal(isi)
  if (slug === 'donasi') return bersihDonasi(isi)
  if (slug === 'syahadat') return bersihSyahadat(isi)
  if (slug === 'berita') return bersihBerita(isi)
  return gagal('Bagian tidak dikenal.')
}

function ambil(slug, konten) {
  const sumber = konten && typeof konten === 'object' ? konten[slug] : undefined
  const hasil = bersih(slug, sumber)
  return hasil.ok ? hasil.isi : bawaan(slug)
}

function bawaan(slug) {
  if (slug === 'pengurus') return leaders.map(([nama, jabatan]) => ({ nama, jabatan }))
  if (slug === 'program') {
    return {
      utama: programs.map((item, index) => ({
        title: item.title,
        body: item.body,
        button: item.button,
        textSent: item.textSent,
        ikon: index,
      })),
      unggulan: programGroups.map((group) => ({
        title: group.title,
        body: group.body,
        items: group.items.map((item) => ({ title: item.title, body: item.body })),
      })),
    }
  }
  if (slug === 'sosial') return socials.map(({ label, href }) => ({ label, href }))
  if (slug === 'kontak') {
    return {
      phone: contact.phone,
      email: contact.email,
      hours: contact.hours.map((row) => ({ day: row.day, time: row.time })),
      address: { text: address.text, href: address.href },
    }
  }
  if (slug === 'visi') return { vision, missions: [...missions] }
  if (slug === 'legal') return legal.map(([label, value]) => ({ label, value }))
  if (slug === 'donasi') {
    return donationGroups.map((group) => ({
      title: group.title,
      accounts: group.accounts.map(([bank, logo, number]) => ({ bank, logo, number })),
    }))
  }
  if (slug === 'syahadat') return { WNI: [...syahadatDocs.WNI], WNA: [...syahadatDocs.WNA] }
  if (slug === 'berita') return { title: news.title, href: news.href }
  return null
}

function ok(isi) {
  return { ok: true, isi }
}

function gagal(pesan) {
  return { ok: false, pesan }
}

function teks(value, min, max) {
  if (typeof value !== 'string') return ''
  const bersihTeks = value.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  if (bersihTeks.length < min || bersihTeks.length > max) return ''
  return bersihTeks
}

function urlHttps(value, max) {
  const tautan = teks(value, 8, max)
  if (!tautan || !/^https:\/\/[^\s<>"']+$/.test(tautan)) return ''
  return tautan
}

function daftarTeks(list, maxItem, maxLen) {
  if (!Array.isArray(list) || list.length < 1 || list.length > maxItem) return null
  const rows = []
  for (const item of list) {
    const baris = teks(item, 1, maxLen)
    if (!baris) return null
    rows.push(baris)
  }
  return rows
}

function bersihPengurus(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > BATAS.pengurus) return gagal('Pengurus perlu 1 sampai 12 orang.')
  const rows = []
  for (const row of isi) {
    const nama = teks(row?.nama, 1, PANJANG.nama)
    const jabatan = teks(row?.jabatan, 1, PANJANG.jabatan)
    if (!nama || !jabatan) return gagal('Nama dan jabatan pengurus wajib diisi.')
    rows.push({ nama, jabatan })
  }
  return ok(rows)
}

function bersihProgram(isi) {
  const utama = isi && Array.isArray(isi.utama) ? isi.utama : null
  const unggulan = isi && Array.isArray(isi.unggulan) ? isi.unggulan : null
  if (!utama || utama.length < 1 || utama.length > BATAS.utama) return gagal('Program utama perlu 1 sampai 6 entri.')
  if (!unggulan || unggulan.length < 1 || unggulan.length > BATAS.unggulan) return gagal('Program unggulan perlu 1 sampai 6 kelompok.')
  const utamaBersih = []
  for (const row of utama) {
    const title = teks(row?.title, 1, PANJANG.judul)
    const body = teks(row?.body, 1, PANJANG.isi)
    const button = teks(row?.button, 1, PANJANG.tombol)
    const textSent = teks(row?.textSent, 1, PANJANG.teksWa)
    const ikon = bersihIkon(row?.ikon)
    if (!title || !body || !button || !textSent || ikon === undefined) return gagal('Lengkapi judul, isi, tombol, dan teks WhatsApp pada program utama.')
    utamaBersih.push({ title, body, button, textSent, ikon })
  }
  const unggulanBersih = []
  for (const group of unggulan) {
    const title = teks(group?.title, 1, PANJANG.grup)
    const body = teks(group?.body, 1, PANJANG.isiGrup)
    const items = group && Array.isArray(group.items) ? group.items : null
    if (!title || !body || !items || items.length < 1 || items.length > BATAS.item) return gagal('Lengkapi kelompok program unggulan dan kegiatannya.')
    const anak = []
    for (const item of items) {
      const judul = teks(item?.title, 1, PANJANG.judul)
      const isiItem = teks(item?.body, 1, PANJANG.isiItem)
      if (!judul || !isiItem) return gagal('Judul dan isi kegiatan unggulan wajib diisi.')
      anak.push({ title: judul, body: isiItem })
    }
    unggulanBersih.push({ title, body, items: anak })
  }
  return ok({ utama: utamaBersih, unggulan: unggulanBersih })
}

function bersihIkon(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0 || n > 5) return undefined
  return n
}

function bersihSosial(isi) {
  if (!Array.isArray(isi)) return gagal('Tautan sosial belum lengkap.')
  const byLabel = new Map()
  for (const row of isi) {
    const label = SOSIAL.includes(row?.label) ? row.label : ''
    const href = urlHttps(row?.href, PANJANG.href)
    if (!label || !href || byLabel.has(label)) return gagal('Tautan sosial harus https dan ketiga platform wajib diisi.')
    byLabel.set(label, { label, href })
  }
  if (byLabel.size !== SOSIAL.length) return gagal('Facebook, Instagram, dan TikTok wajib diisi.')
  return ok(SOSIAL.map((label) => byLabel.get(label)))
}

function bersihKontak(isi) {
  const phone = telepon(isi?.phone)
  const email = surel(isi?.email)
  const hours = isi && Array.isArray(isi.hours) ? isi.hours : null
  const text = teks(isi?.address?.text, 1, PANJANG.alamat)
  const href = urlHttps(isi?.address?.href, PANJANG.peta)
  if (!phone || !email || !hours || hours.length < 1 || hours.length > BATAS.jam || !text || !href) {
    return gagal('Lengkapi telepon, email, jam, dan alamat. Tautan peta harus https.')
  }
  const jadwal = []
  for (const row of hours) {
    const day = teks(row?.day, 1, PANJANG.hari)
    const time = teks(row?.time, 1, PANJANG.jam)
    if (!day || !time) return gagal('Hari dan jam operasional wajib diisi.')
    jadwal.push({ day, time })
  }
  return ok({ phone, email, hours: jadwal, address: { text, href } })
}

function telepon(value) {
  const phone = teks(value, 8, PANJANG.telepon)
  if (!phone || !/^[0-9+\-\s().]+$/.test(phone)) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 8 || digits.length > 15) return ''
  return phone
}

function surel(value) {
  const email = teks(value, 6, PANJANG.email).toLowerCase()
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return ''
  return email
}

function bersihVisi(isi) {
  const kalimat = teks(isi?.vision, 1, PANJANG.visi)
  const daftar = daftarTeks(isi?.missions, BATAS.misi, PANJANG.misi)
  if (!kalimat || !daftar) return gagal('Visi dan misi wajib diisi, paling banyak 8 misi.')
  return ok({ vision: kalimat, missions: daftar })
}

function bersihLegal(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > BATAS.legal) return gagal('Legalitas perlu 1 sampai 12 baris.')
  const rows = []
  for (const row of isi) {
    const label = teks(row?.label, 1, PANJANG.legalLabel)
    const value = teks(row?.value, 1, PANJANG.legalNilai)
    if (!label || !value) return gagal('Label dan isi legalitas wajib diisi.')
    rows.push({ label, value })
  }
  return ok(rows)
}

function bersihDonasi(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > BATAS.donasi) return gagal('Donasi perlu 1 sampai 4 kelompok.')
  const logo = new Set(BANK_LOGOS.map((item) => item.file))
  const groups = []
  for (const group of isi) {
    const title = teks(group?.title, 1, PANJANG.grup)
    const accounts = group && Array.isArray(group.accounts) ? group.accounts : null
    if (!title || !accounts || accounts.length < 1 || accounts.length > BATAS.rekening) return gagal('Lengkapi kelompok donasi dan rekeningnya.')
    const rows = []
    for (const account of accounts) {
      const bank = teks(account?.bank, 1, PANJANG.bank)
      const file = logo.has(account?.logo) ? account.logo : ''
      const number = rekening(account?.number)
      if (!bank || !file || !number) return gagal('Nama bank, logo, dan nomor rekening wajib valid.')
      rows.push({ bank, logo: file, number })
    }
    groups.push({ title, accounts: rows })
  }
  return ok(groups)
}

function rekening(value) {
  const number = teks(typeof value === 'string' ? value : '', 6, PANJANG.rekening).replace(/\s/g, '')
  if (!/^\d{6,20}$/.test(number)) return ''
  return number
}

function bersihSyahadat(isi) {
  const WNI = daftarTeks(isi?.WNI, BATAS.dokumen, PANJANG.dokumen)
  const WNA = daftarTeks(isi?.WNA, BATAS.dokumen, PANJANG.dokumen)
  if (!WNI || !WNA) return gagal('Dokumen WNI dan WNA wajib diisi, paling banyak 12 butir.')
  return ok({ WNI, WNA })
}

function bersihBerita(isi) {
  const title = teks(isi?.title, 1, PANJANG.berita)
  const href = urlHttps(isi?.href, PANJANG.href)
  if (!title || !href) return gagal('Judul berita dan tautan https wajib diisi.')
  return ok({ title, href })
}
