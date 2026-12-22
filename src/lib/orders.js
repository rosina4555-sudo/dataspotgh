const STORAGE_KEY = 'dataspotgh.orders'
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function readOrders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeOrders(orders) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders.slice(0, 20)))
  } catch {
    // Storage can be full or blocked. The order still renders in this session.
  }
}

export function getOrders() {
  return readOrders()
}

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

function makeRef() {
  let tail = ''
  for (let i = 0; i < 6; i += 1) {
    tail += REF_ALPHABET[Math.floor(Math.random() * REF_ALPHABET.length)]
  }
  return `DS-${tail}`
}

export function createOrder({ name, phone, network, bundle }) {
  const order = {
    ref: makeRef(),
    name: String(name).trim(),
    phone: normalizePhone(phone),
    networkId: network.id,
    networkName: network.name,
    bundleId: bundle.id,
    bundleSize: bundle.size,
    validity: bundle.validity,
    amount: bundle.price,
    status: 'placed',
    placedAt: new Date().toISOString(),
  }
  const orders = readOrders()
  orders.unshift(order)
  writeOrders(orders)
  return order
}

export function normalizeRef(value) {
  return String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
}

export function findOrder(ref) {
  const wanted = normalizeRef(ref)
  if (!wanted) return null
  return readOrders().find((order) => order.ref === wanted) ?? null
}

export function findOrderByPhone(phone) {
  const wanted = normalizePhone(phone)
  if (wanted.length !== 10) return null
  return readOrders().find((order) => normalizePhone(order.phone) === wanted) ?? null
}

export const ORDER_STATUS = {
  placed: {
    label: 'Awaiting payment',
    pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40',
  },
  delivered: {
    label: 'Delivered',
    pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40',
  },
}

export function formatDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
