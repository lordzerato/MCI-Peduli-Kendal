/**
 * Login pengurus & relawan. Tempel di Apps Script yang terikat ke spreadsheet.
 * Spreadsheet jangan dibagikan "siapa saja yang punya tautan".
 *
 * 1. Buat Google Spreadsheet. Extensions > Apps Script. Tempel file ini, simpan.
 * 2. Pilih fungsi siapkan, Run, izinkan akses.
 * 3. Di lembar Pengguna isi email, nama, peran (pengurus atau relawan), aktif = YA.
 * 4. Di lembar Bantuan: email yang sama di A2, kata sandi (min. 8) di B2. Jalankan buatHash.
 *    Hash ditulis ke baris pengguna, B2 dikosongkan. Hapus sisa kata sandi jika masih ada.
 * 5. Deploy > New deployment > Web app.
 *    Execute as: Me. Who has access: Anyone. Salin URL yang berakhiran /exec.
 * 6. URL itu jadi VITE_AUTH_ENDPOINT. Path login jadi INTERNAL_PATH (bukan variabel VITE_).
 *    Simpan keduanya di .env lokal dan di GitHub Actions secrets. Jangan di-commit.
 * 7. Setiap ubah skrip: Deploy > Manage deployments > Edit > Version: New version.
 * 8. Kelola konten memakai lembar Konten. Setelah menempel skrip ini, jalankan siapkan lagi,
 *    lalu deploy versi baru. Baca konten bersifat publik. Simpan untuk pengurus dan relawan yang sedang masuk.
 */
var PUTARAN_HASH = 1000
var BATAS_GAGAL = 5
var KUNCI_MS = 15 * 60 * 1000
var SESI_MS = 8 * 60 * 60 * 1000

function doGet() {
  return json_({ ok: false })
}

function doPost(e) {
  try {
    var raw = e && e.parameter && e.parameter.data ? String(e.parameter.data) : ''
    if (!raw || raw.length > 24000) return json_({ ok: false, pesan: 'Permintaan tidak valid.' })
    var body = JSON.parse(raw)
    if (!body || typeof body !== 'object') return json_({ ok: false, pesan: 'Permintaan tidak valid.' })
    var aksi = String(body.aksi || '')
    if (aksi === 'masuk') return json_(masuk_(body))
    if (aksi === 'sesi') return json_(sesi_(body))
    if (aksi === 'keluar') return json_(keluar_(body))
    if (aksi === 'baca') return json_(baca_())
    if (aksi === 'simpan') return json_(simpan_(body))
    return json_({ ok: false, pesan: 'Permintaan tidak valid.' })
  } catch (err) {
    return json_({ ok: false, pesan: 'Layanan masuk sedang tidak tersedia.' })
  }
}

function siapkan() {
  var ss = SpreadsheetApp.getActive()
  if (!ss) throw new Error('Buka skrip dari dalam spreadsheet.')
  var props = PropertiesService.getScriptProperties()
  if (!props.getProperty('SALT')) props.setProperty('SALT', Utilities.getUuid() + Utilities.getUuid())
  if (!props.getProperty('PEPPER')) props.setProperty('PEPPER', Utilities.getUuid() + Utilities.getUuid())
  var pengguna = pastikanSheet_(ss, 'Pengguna', ['email', 'nama', 'peran', 'hash', 'aktif', 'gagal', 'kunci_sampai'])
  var sesi = pastikanSheet_(ss, 'Sesi', ['token_hash', 'email', 'kedaluwarsa'])
  var bantuan = pastikanSheet_(ss, 'Bantuan', ['email', 'kata_sandi_sementara'])
  var konten = pastikanSheet_(ss, 'Konten', ['kunci', 'json', 'diperbarui'])
  pengguna.getRange('A:D').setNumberFormat('@')
  pengguna.getRange('G:G').setNumberFormat('0')
  sesi.getRange('A:B').setNumberFormat('@')
  sesi.getRange('C:C').setNumberFormat('0')
  bantuan.getRange('A:B').setNumberFormat('@')
  konten.getRange('A:B').setNumberFormat('@')
  konten.getRange('C:C').setNumberFormat('0')
}

function buatHash() {
  var bantuan = sheet_('Bantuan')
  var email = String(bantuan.getRange('A2').getValue() || '').trim().toLowerCase()
  var sandi = String(bantuan.getRange('B2').getValue() || '')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || sandi.length < 8 || sandi.length > 72) {
    throw new Error('Isi email di Bantuan!A2 dan kata sandi 8–72 karakter di B2.')
  }
  var pengguna = cariPengguna_(email)
  if (!pengguna) throw new Error('Email belum ada di lembar Pengguna.')
  pengguna.sheet.getRange(pengguna.row, 4).setNumberFormat('@')
  pengguna.sheet.getRange(pengguna.row, 4).setValue(hashPassword_(sandi))
  bantuan.getRange('B2').clearContent()
}

function masuk_(body) {
  var email = String(body.email || '').trim().toLowerCase()
  var sandi = String(body.kataSandi || '')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || sandi.length < 8 || sandi.length > 72) return salah_()
  var hash = hashPassword_(sandi)
  return denganKunci_(function () {
    var pengguna = cariPengguna_(email)
    if (!pengguna) return salah_()
    if (terkunci_(pengguna)) return { ok: false, pesan: 'Terlalu banyak percobaan. Coba lagi nanti.' }
    var peran = peran_(pengguna.data[2])
    var cocok = sama_(String(pengguna.data[3]), hash)
    if (!cocok || !aktif_(pengguna.data[4]) || !peran) {
      if (!cocok) catatGagal_(pengguna)
      return salah_()
    }
    resetGagal_(pengguna)
    var token = tokenBaru_()
    var kedaluwarsa = Date.now() + SESI_MS
    simpanSesi_(email, token, kedaluwarsa)
    return {
      ok: true,
      token: token,
      nama: String(pengguna.data[1]).slice(0, 80),
      email: email,
      peran: peran,
      kedaluwarsa: kedaluwarsa,
    }
  })
}

function sesi_(body) {
  var token = String(body.token || '')
  if (!/^[a-f0-9]{64}$/.test(token)) return { ok: false }
  var tokenHash = hashToken_(token)
  var values = sheet_('Sesi').getDataRange().getValues()
  var now = Date.now()
  for (var i = 1; i < values.length; i++) {
    if (!sama_(String(values[i][0]), tokenHash)) continue
    if (keMillis_(values[i][2]) <= now) return { ok: false }
    var email = String(values[i][1]).trim().toLowerCase()
    var pengguna = cariPengguna_(email)
    if (!pengguna || !aktif_(pengguna.data[4])) return { ok: false }
    var peran = peran_(pengguna.data[2])
    if (!peran) return { ok: false }
    return {
      ok: true,
      nama: String(pengguna.data[1]).slice(0, 80),
      email: email,
      peran: peran,
      kedaluwarsa: keMillis_(values[i][2]),
    }
  }
  return { ok: false }
}

function keluar_(body) {
  var token = String(body.token || '')
  if (!/^[a-f0-9]{64}$/.test(token)) return { ok: true }
  var tokenHash = hashToken_(token)
  return denganKunci_(function () {
    var sh = sheet_('Sesi')
    var values = sh.getDataRange().getValues()
    for (var i = values.length - 1; i >= 1; i--) {
      if (sama_(String(values[i][0]), tokenHash)) sh.deleteRow(i + 1)
    }
    return { ok: true }
  })
}

function pastikanSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name)
  if (!sh) sh = ss.insertSheet(name)
  if (String(sh.getRange(1, 1).getValue()) !== headers[0]) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
    sh.setFrozenRows(1)
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold')
  }
  return sh
}

function sheet_(name) {
  var ss = SpreadsheetApp.getActive()
  if (!ss) throw new Error('buku')
  var sh = ss.getSheetByName(name)
  if (!sh) throw new Error('lembar')
  return sh
}

function cariPengguna_(email) {
  var sh = sheet_('Pengguna')
  var values = sh.getDataRange().getValues()
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === email) {
      return { row: i + 1, data: values[i], sheet: sh }
    }
  }
  return null
}

function terkunci_(pengguna) {
  var sampai = keMillis_(pengguna.data[6])
  if (!sampai) return false
  if (sampai <= Date.now()) {
    resetGagal_(pengguna)
    pengguna.data[5] = 0
    pengguna.data[6] = ''
    return false
  }
  return true
}

function catatGagal_(pengguna) {
  var gagal = (Number(pengguna.data[5]) || 0) + 1
  if (gagal >= BATAS_GAGAL) {
    pengguna.sheet.getRange(pengguna.row, 6).setValue(0)
    pengguna.sheet.getRange(pengguna.row, 7).setValue(Date.now() + KUNCI_MS)
    return
  }
  pengguna.sheet.getRange(pengguna.row, 6).setValue(gagal)
}

function resetGagal_(pengguna) {
  pengguna.sheet.getRange(pengguna.row, 6).setValue(0)
  pengguna.sheet.getRange(pengguna.row, 7).setValue('')
}

function simpanSesi_(email, token, kedaluwarsa) {
  var sh = sheet_('Sesi')
  var values = sh.getDataRange().getValues()
  var now = Date.now()
  for (var i = values.length - 1; i >= 1; i--) {
    if (keMillis_(values[i][2]) <= now) sh.deleteRow(i + 1)
  }
  sh.appendRow([hashToken_(token), email, kedaluwarsa])
}

function hashPassword_(password) {
  var salt = PropertiesService.getScriptProperties().getProperty('SALT')
  if (!salt) throw new Error('belum-siap')
  var material = salt + '\n' + String(password)
  for (var i = 0; i < PUTARAN_HASH; i++) {
    material = keHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, material, Utilities.Charset.UTF_8))
  }
  return material
}

function hashToken_(token) {
  var pepper = PropertiesService.getScriptProperties().getProperty('PEPPER')
  if (!pepper) throw new Error('belum-siap')
  return keHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pepper + '\n' + token, Utilities.Charset.UTF_8))
}

function tokenBaru_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '')
}

function peran_(value) {
  var peran = String(value || '').trim().toLowerCase()
  if (peran === 'pengurus' || peran === 'relawan') return peran
  return ''
}

function aktif_(value) {
  var v = String(value || '').trim().toLowerCase()
  return v === 'ya' || v === 'y' || v === '1' || v === 'true' || v === 'aktif'
}

function keMillis_(value) {
  if (value instanceof Date) return value.getTime()
  var n = Number(value)
  return n || 0
}

function keHex_(bytes) {
  return bytes.map(function (b) {
    var n = (b + 256) % 256
    return ('0' + n.toString(16)).slice(-2)
  }).join('')
}

function sama_(a, b) {
  a = String(a)
  b = String(b)
  var n = Math.max(a.length, b.length)
  var beda = a.length === b.length ? 0 : 1
  for (var i = 0; i < n; i++) {
    var x = i < a.length ? a.charCodeAt(i) : 0
    var y = i < b.length ? b.charCodeAt(i) : 0
    beda |= x ^ y
  }
  return beda === 0
}

function salah_() {
  return { ok: false, pesan: 'Email atau kata sandi salah.' }
}

function denganKunci_(fn) {
  var lock = LockService.getScriptLock()
  lock.waitLock(8000)
  try {
    return fn()
  } finally {
    lock.releaseLock()
  }
}

var KUNCI_KONTEN_ = ['pengurus', 'program', 'sosial', 'kontak', 'visi', 'legal', 'donasi', 'syahadat', 'berita']
var LOGO_BANK_ = { 'bsi.svg': true, 'bca.svg': true, 'btn.svg': true }
var LABEL_SOSIAL_ = ['Facebook', 'Instagram', 'TikTok']

function baca_() {
  var ss = SpreadsheetApp.getActive()
  var sh = ss ? ss.getSheetByName('Konten') : null
  var konten = {}
  if (!sh) return { ok: true, konten: konten }
  var values = sh.getDataRange().getValues()
  for (var i = 1; i < values.length; i++) {
    var kunci = kunciKonten_(values[i][0])
    if (!kunci) continue
    var isi = null
    try {
      isi = JSON.parse(String(values[i][1] || ''))
    } catch (err) {
      isi = null
    }
    var hasil = validasiKonten_(kunci, isi)
    if (hasil.ok) konten[kunci] = hasil.isi
  }
  return { ok: true, konten: konten }
}

function simpan_(body) {
  var sesi = sesi_(body)
  if (!sesi.ok) return { ok: false, pesan: 'Sesi berakhir. Masuk lagi.' }
  var kunci = kunciKonten_(body.kunci)
  if (!kunci) return { ok: false, pesan: 'Bagian tidak dikenal.' }
  var ss = SpreadsheetApp.getActive()
  if (!ss || !ss.getSheetByName('Konten')) {
    return { ok: false, pesan: 'Lembar Konten belum ada. Jalankan fungsi siapkan, lalu deploy ulang.' }
  }
  var hasil = validasiKonten_(kunci, body.isi)
  if (!hasil.ok) return hasil
  var json = JSON.stringify(hasil.isi)
  if (json.length > 20000) return { ok: false, pesan: 'Isi terlalu panjang.' }
  return denganKunci_(function () {
    tulisKonten_(kunci, json)
    return { ok: true, kunci: kunci, isi: hasil.isi }
  })
}

function tulisKonten_(kunci, json) {
  var sh = sheet_('Konten')
  var values = sh.getDataRange().getValues()
  var row = 0
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === kunci) {
      row = i + 1
      break
    }
  }
  if (!row) row = Math.max(sh.getLastRow(), 1) + 1
  sh.getRange(row, 1, 1, 2).setNumberFormat('@')
  sh.getRange(row, 3).setNumberFormat('0')
  sh.getRange(row, 1, 1, 3).setValues([[kunci, json, Date.now()]])
}

function kunciKonten_(value) {
  var kunci = String(value || '')
  for (var i = 0; i < KUNCI_KONTEN_.length; i++) {
    if (KUNCI_KONTEN_[i] === kunci) return kunci
  }
  return ''
}

function validasiKonten_(kunci, isi) {
  if (kunci === 'pengurus') return validasiPengurus_(isi)
  if (kunci === 'program') return validasiProgram_(isi)
  if (kunci === 'sosial') return validasiSosial_(isi)
  if (kunci === 'kontak') return validasiKontak_(isi)
  if (kunci === 'visi') return validasiVisi_(isi)
  if (kunci === 'legal') return validasiLegal_(isi)
  if (kunci === 'donasi') return validasiDonasi_(isi)
  if (kunci === 'syahadat') return validasiSyahadat_(isi)
  if (kunci === 'berita') return validasiBerita_(isi)
  return gagalKonten_('Bagian tidak dikenal.')
}

function validasiPengurus_(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > 12) return gagalKonten_('Pengurus perlu 1 sampai 12 orang.')
  var rows = []
  for (var i = 0; i < isi.length; i++) {
    var nama = teks_(isi[i] && isi[i].nama, 1, 80)
    var jabatan = teks_(isi[i] && isi[i].jabatan, 1, 80)
    if (!nama || !jabatan) return gagalKonten_('Nama dan jabatan pengurus wajib diisi.')
    rows.push({ nama: nama, jabatan: jabatan })
  }
  return { ok: true, isi: rows }
}

function validasiProgram_(isi) {
  var utama = isi && Array.isArray(isi.utama) ? isi.utama : null
  var unggulan = isi && Array.isArray(isi.unggulan) ? isi.unggulan : null
  if (!utama || utama.length < 1 || utama.length > 6) return gagalKonten_('Program utama perlu 1 sampai 6 entri.')
  if (!unggulan || unggulan.length < 1 || unggulan.length > 6) return gagalKonten_('Program unggulan perlu 1 sampai 6 kelompok.')
  var utamaBersih = []
  for (var i = 0; i < utama.length; i++) {
    var title = teks_(utama[i] && utama[i].title, 1, 80)
    var body = teks_(utama[i] && utama[i].body, 1, 400)
    var button = teks_(utama[i] && utama[i].button, 1, 40)
    var textSent = teks_(utama[i] && utama[i].textSent, 1, 80)
    var ikon = ikon_(utama[i] ? utama[i].ikon : undefined)
    if (!title || !body || !button || !textSent || ikon === undefined) {
      return gagalKonten_('Lengkapi judul, isi, tombol, dan teks WhatsApp pada program utama.')
    }
    utamaBersih.push({ title: title, body: body, button: button, textSent: textSent, ikon: ikon })
  }
  var unggulanBersih = []
  for (var g = 0; g < unggulan.length; g++) {
    var judulGrup = teks_(unggulan[g] && unggulan[g].title, 1, 80)
    var isiGrup = teks_(unggulan[g] && unggulan[g].body, 1, 300)
    var items = unggulan[g] && Array.isArray(unggulan[g].items) ? unggulan[g].items : null
    if (!judulGrup || !isiGrup || !items || items.length < 1 || items.length > 8) {
      return gagalKonten_('Lengkapi kelompok program unggulan dan kegiatannya.')
    }
    var anak = []
    for (var j = 0; j < items.length; j++) {
      var judul = teks_(items[j] && items[j].title, 1, 80)
      var isiItem = teks_(items[j] && items[j].body, 1, 240)
      if (!judul || !isiItem) return gagalKonten_('Judul dan isi kegiatan unggulan wajib diisi.')
      anak.push({ title: judul, body: isiItem })
    }
    unggulanBersih.push({ title: judulGrup, body: isiGrup, items: anak })
  }
  return { ok: true, isi: { utama: utamaBersih, unggulan: unggulanBersih } }
}

function validasiSosial_(isi) {
  if (!Array.isArray(isi)) return gagalKonten_('Tautan sosial belum lengkap.')
  var byLabel = {}
  var jumlah = 0
  for (var i = 0; i < isi.length; i++) {
    var label = labelSosial_(isi[i] && isi[i].label)
    var href = url_(isi[i] && isi[i].href, 300)
    if (!label || !href || byLabel[label]) return gagalKonten_('Tautan sosial harus https dan ketiga platform wajib diisi.')
    byLabel[label] = { label: label, href: href }
    jumlah++
  }
  if (jumlah !== LABEL_SOSIAL_.length) return gagalKonten_('Facebook, Instagram, dan TikTok wajib diisi.')
  var rows = []
  for (var s = 0; s < LABEL_SOSIAL_.length; s++) rows.push(byLabel[LABEL_SOSIAL_[s]])
  return { ok: true, isi: rows }
}

function validasiKontak_(isi) {
  var phone = telepon_(isi && isi.phone)
  var email = surel_(isi && isi.email)
  var hours = isi && Array.isArray(isi.hours) ? isi.hours : null
  var text = teks_(isi && isi.address && isi.address.text, 1, 200)
  var href = url_(isi && isi.address && isi.address.href, 400)
  if (!phone || !email || !hours || hours.length < 1 || hours.length > 7 || !text || !href) {
    return gagalKonten_('Lengkapi telepon, email, jam, dan alamat. Tautan peta harus https.')
  }
  var jadwal = []
  for (var i = 0; i < hours.length; i++) {
    var day = teks_(hours[i] && hours[i].day, 1, 40)
    var time = teks_(hours[i] && hours[i].time, 1, 40)
    if (!day || !time) return gagalKonten_('Hari dan jam operasional wajib diisi.')
    jadwal.push({ day: day, time: time })
  }
  return { ok: true, isi: { phone: phone, email: email, hours: jadwal, address: { text: text, href: href } } }
}

function validasiVisi_(isi) {
  var kalimat = teks_(isi && isi.vision, 1, 500)
  var daftar = daftarTeks_(isi && isi.missions, 8, 300)
  if (!kalimat || !daftar) return gagalKonten_('Visi dan misi wajib diisi, paling banyak 8 misi.')
  return { ok: true, isi: { vision: kalimat, missions: daftar } }
}

function validasiLegal_(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > 12) return gagalKonten_('Legalitas perlu 1 sampai 12 baris.')
  var rows = []
  for (var i = 0; i < isi.length; i++) {
    var label = teks_(isi[i] && isi[i].label, 1, 60)
    var value = teks_(isi[i] && isi[i].value, 1, 160)
    if (!label || !value) return gagalKonten_('Label dan isi legalitas wajib diisi.')
    rows.push({ label: label, value: value })
  }
  return { ok: true, isi: rows }
}

function validasiDonasi_(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > 4) return gagalKonten_('Donasi perlu 1 sampai 4 kelompok.')
  var groups = []
  for (var i = 0; i < isi.length; i++) {
    var title = teks_(isi[i] && isi[i].title, 1, 80)
    var accounts = isi[i] && Array.isArray(isi[i].accounts) ? isi[i].accounts : null
    if (!title || !accounts || accounts.length < 1 || accounts.length > 6) {
      return gagalKonten_('Lengkapi kelompok donasi dan rekeningnya.')
    }
    var rows = []
    for (var j = 0; j < accounts.length; j++) {
      var bank = teks_(accounts[j] && accounts[j].bank, 1, 80)
      var file = akunLogo_(accounts[j] && accounts[j].logo)
      var number = rekening_(accounts[j] && accounts[j].number)
      if (!bank || !file || !number) return gagalKonten_('Nama bank, logo, dan nomor rekening wajib valid.')
      rows.push({ bank: bank, logo: file, number: number })
    }
    groups.push({ title: title, accounts: rows })
  }
  return { ok: true, isi: groups }
}

function validasiSyahadat_(isi) {
  var wni = daftarTeks_(isi && isi.WNI, 12, 200)
  var wna = daftarTeks_(isi && isi.WNA, 12, 200)
  if (!wni || !wna) return gagalKonten_('Dokumen WNI dan WNA wajib diisi, paling banyak 12 butir.')
  return { ok: true, isi: { WNI: wni, WNA: wna } }
}

function validasiBerita_(isi) {
  var title = teks_(isi && isi.title, 1, 140)
  var href = url_(isi && isi.href, 300)
  if (!title || !href) return gagalKonten_('Judul berita dan tautan https wajib diisi.')
  return { ok: true, isi: { title: title, href: href } }
}

function daftarTeks_(list, maxItem, maxLen) {
  if (!Array.isArray(list) || list.length < 1 || list.length > maxItem) return null
  var rows = []
  for (var i = 0; i < list.length; i++) {
    var baris = teks_(list[i], 1, maxLen)
    if (!baris) return null
    rows.push(baris)
  }
  return rows
}

function teks_(value, min, max) {
  if (typeof value !== 'string') return ''
  var s = value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/^\s+|\s+$/g, '')
  if (s.length < min || s.length > max) return ''
  return s
}

function url_(value, max) {
  var s = teks_(value, 8, max)
  if (!s || !/^https:\/\/[^\s<>"']+$/.test(s)) return ''
  return s
}

function telepon_(value) {
  var phone = teks_(value, 8, 30)
  if (!phone || !/^[0-9+\-\s().]+$/.test(phone)) return ''
  var digits = phone.replace(/\D/g, '')
  if (digits.length < 8 || digits.length > 15) return ''
  return phone
}

function surel_(value) {
  var email = teks_(value, 6, 120).toLowerCase()
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return ''
  return email
}

function rekening_(value) {
  var number = teks_(typeof value === 'string' ? value : '', 6, 20).replace(/\s/g, '')
  if (!/^\d{6,20}$/.test(number)) return ''
  return number
}

function ikon_(value) {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'number' || value !== Math.floor(value) || value < 0 || value > 5) return undefined
  return value
}

function labelSosial_(value) {
  for (var i = 0; i < LABEL_SOSIAL_.length; i++) {
    if (LABEL_SOSIAL_[i] === value) return value
  }
  return ''
}

function akunLogo_(value) {
  return LOGO_BANK_[value] ? value : ''
}

function gagalKonten_(pesan) {
  return { ok: false, pesan: pesan }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}
