export function gateMaterial(key) {
  const segment = String(key || '').trim().toLowerCase().replace(/^\/+/, '').replace(/\/+$/, '')
  if (!segment || segment.includes('/')) return ''
  if (!/^(?=.*[a-z])(?=.*\d)[a-z0-9](?:[a-z0-9-]{14,62})[a-z0-9]$/.test(segment)) return ''
  return `/${segment}`
}
