import { api } from '@/lib/api'

export function normalizePhone(value) {
  let digits = String(value ?? '').replace(/\D/g, '')
  if (digits.startsWith('233') && digits.length === 12) digits = `0${digits.slice(3)}`
  return digits
}

export function isValidPhone(value) {
  return /^0\d{9}$/.test(normalizePhone(value))
}

export function formatPhone(value) {
  const phone = normalizePhone(value)
  if (phone.length !== 10) return String(value ?? '')
  return `${phone.slice(0, 3)} ${phone.slice(3, 6)} ${phone.slice(6)}`
}

export function normalizeRef(value) {
  return String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
}

// Create the order on the server and start the Mobile Money prompt.
export function createOrder({ name, phone, network, bundle }) {
  return api.createOrder({
    name: String(name).trim(),
    phone: normalizePhone(phone),
    network,
    bundleId: bundle.id,
  })
}

export function trackOrder({ ref, phone }) {
  return api.track({ ref, phone })
}

export const ORDER_STATUS = {
  pending: {
    label: 'Awaiting payment',
    pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40',
  },
  paid: {
    label: 'Paid',
    pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40',
  },
  processing: {
    label: 'Processing',
    pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40',
  },
  delivered: {
    label: 'Delivered',
    pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40',
  },
  failed: {
    label: 'Payment failed',
    pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40',
  },
  cancelled: {
    label: 'Cancelled',
    pillClass: 'bg-ink-700 text-mist-300 ring-1 ring-ink-600',
  },
}

export function statusInfo(status) {
  return ORDER_STATUS[status] ?? ORDER_STATUS.pending
}

export function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
