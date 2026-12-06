/**
 * Link helpers.
 *
 * whatsappLink — builds a working https://wa.me/<digits> URL. Stored data may
 * hold a malformed legacy value (e.g. `api.whatsapp.com/send?phone=+91-98…`,
 * which WhatsApp rejects), so the number is re-derived from whatever digits the
 * stored link / phone contain.
 *
 * safeHref — admin-entered URLs only: http(s), mailto, tel or a site path.
 * Bare domains get https://. Anything else (javascript:, data:, …) → ''.
 */
export function whatsappLink(contact = {}) {
  const href = contact.whatsappHref || ''
  let digits = ''
  try {
    const u = new URL(href)
    digits = (u.searchParams.get('phone') || (u.hostname === 'wa.me' ? u.pathname : '')).replace(/\D/g, '')
  } catch { /* fall through */ }
  if (!digits) digits = String(contact.phone || '').replace(/\D/g, '')
  if (digits.length === 10) digits = `91${digits}` // bare Indian mobile number
  return digits ? `https://wa.me/${digits}` : href
}

export function safeHref(raw) {
  const v = String(raw || '').trim()
  if (!v) return ''
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v
  if (v.startsWith('/') && !v.startsWith('//')) return v
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return ''      // any other scheme
  if (/^[^\s/]+\.[^\s/]{2,}/.test(v)) return `https://${v}` // www.example.com/x
  return ''
}

export const isExternalHref = (h) => /^https?:\/\//i.test(h)
