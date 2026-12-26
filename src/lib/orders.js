import { api } from '@/lib/api'

export function normalizePhone(value) {
  let digits = String(value ?? '').replace(/\D/g, '')
  if (digits.startsWith('233') && digits.length === 12) digits = `0${digits.slice(3)}`
  return digits
}

export function isValidPhone(value) {
  return /^0\d{9}$/.test(normalizePhone(value))
}

// Ghana numbering plan prefixes for each network we sell.
export const NETWORK_PREFIXES = {
  mtn: ['024', '025', '053', '054', '055', '059'],
  'mtn-express': ['024', '025', '053', '054', '055', '059'],
  telecel: ['020', '050'],
  airtel: ['023', '026', '027', '056', '057'],
}

export const NETWORK_PREFIX_NAMES = {
  mtn: 'MTN',
  'mtn-express': 'MTN Express',
  telecel: 'Telecel',
  airtel: 'AirtelTigo',
}

// Keep only digits and cut the number to 10 digits.
export function limitPhone(value) {
  return normalizePhone(value).slice(0, 10)
}

export function networkForPhone(value) {
  const phone = normalizePhone(value)
  if (!/^0\d{9}$/.test(phone)) return null
  const prefix = phone.slice(0, 3)
  return Object.keys(NETWORK_PREFIXES).find((network) => NETWORK_PREFIXES[network].includes(prefix)) ?? null
}

export function isValidPhoneForNetwork(value, network) {
  if (!isValidPhone(value)) return false
  const allowed = NETWORK_PREFIXES[network]
  if (!allowed) return true
  return allowed.includes(normalizePhone(value).slice(0, 3))
}

function withArticle(name) {
  return `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`
}

export function phoneErrorMessage(value, network = '') {
  if (!isValidPhone(value)) return 'Enter a valid 10-digit number, for example 024 000 0000.'
  const allowed = NETWORK_PREFIXES[network]
  if (!allowed || allowed.includes(normalizePhone(value).slice(0, 3))) return ''
  const name = NETWORK_PREFIX_NAMES[network] ?? network
  const detected = networkForPhone(value)
  if (detected) {
    return `This is ${withArticle(NETWORK_PREFIX_NAMES[detected] ?? detected)} number. Enter ${withArticle(name)} number.`
  }
  const list = allowed.length > 1 ? `${allowed.slice(0, -1).join(', ')} or ${allowed[allowed.length - 1]}` : allowed[0]
  return `Enter a valid ${name} number. ${name} numbers start with ${list}.`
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
