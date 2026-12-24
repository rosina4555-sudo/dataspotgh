export const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb7EvWxB4hdJwgLNOk3I'

import { normalizePhone } from '@/lib/orders'

// Turn a local or international phone number into a wa.me number.
export function whatsappNumber(value) {
  const phone = normalizePhone(value)
  if (phone.startsWith('0') && phone.length === 10) return `233${phone.slice(1)}`
  if (phone.startsWith('233') && phone.length === 12) return phone
  return ''
}

export function whatsappUrl(value, text = '') {
  const number = whatsappNumber(value)
  if (!number) return ''
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${number}${query}`
}
