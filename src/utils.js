export function asset(path) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${String(path).replace(/^\//, '')}`
}

export function whatsappLink(phone, text = 'Assalamualaikum Wr. Wb.') {
  const digits = String(phone || '087710555510').replace(/\D/g, '')
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  return `https://api.whatsapp.com/send?phone=+${intl}&text=${encodeURIComponent(text)}`
}

export const WHATSAPP = whatsappLink('087710555510')

export function openWhatsapp(text, phone) {
  window.open(whatsappLink(phone, text), '_blank', 'noopener')
}

export function waMe(phone) {
  const digits = String(phone).replace(/\D/g, '')
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  return `https://wa.me/${intl}`
}
