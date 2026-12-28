import { reactive } from 'vue'
import { api } from '@/lib/api'
import { getSession } from '@/lib/auth'

// Shared daily promo state for the dashboard banner, floating button and dialog.
export const promoState = reactive({
  loading: false,
  loaded: false,
  error: '',
  data: null,
  redeemOpen: false,
})

const ROUND_WINDOWS = {
  morning: { label: '12:00 AM – 12:00 PM', startLabel: '12:00 PM' },
  afternoon: { label: '12:00 PM – 6:00 PM', startLabel: '6:00 PM' },
}

export function roundLabel(round) {
  return round === 'morning' ? 'Morning' : 'Afternoon'
}

export function roundWindowLabel(round) {
  return ROUND_WINDOWS[round]?.label ?? ''
}

export function roundStartLabel(round) {
  return ROUND_WINDOWS[round]?.startLabel ?? ''
}

// Promo rounds use UTC times. The backend windows are 00:00-12:00 and 12:00-18:00 UTC.
export function utcMinutesNow(date = new Date()) {
  return date.getUTCHours() * 60 + date.getUTCMinutes()
}

export function minutesLeft(iso, date = new Date()) {
  const end = new Date(iso).getTime()
  if (Number.isNaN(end)) return 0
  return Math.max(0, Math.ceil((end - date.getTime()) / 60000))
}

export function remainingText(minutes) {
  if (minutes <= 0) return 'Ending now'
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0) return `${hours}h ${mins}m`
  return `${Math.max(1, mins)}m`
}

export function progressPct(orders, minOrders) {
  if (!minOrders) return 0
  return Math.min(100, Math.round((orders / minOrders) * 100))
}

export function activeCodesOf(data) {
  return data?.activeCodes ?? []
}

export function pickActiveCode(data) {
  const codes = activeCodesOf(data)
  if (codes.length === 0) return null
  return codes.find((code) => code.qualified) ?? codes[0]
}

export async function loadPromoStatus({ force = false } = {}) {
  const token = getSession()?.token
  if (!token) return
  if (promoState.loading && !force) return
  promoState.loading = true
  try {
    promoState.data = await api.promoStatus(token)
    promoState.error = ''
    promoState.loaded = true
  } catch (err) {
    promoState.error = err.message || 'Could not load the promo status.'
  } finally {
    promoState.loading = false
  }
}

export function openPromoRedeem() {
  const qualified = activeCodesOf(promoState.data).some((code) => code.qualified)
  if (!qualified) return
  promoState.redeemOpen = true
}

export function closePromoRedeem() {
  promoState.redeemOpen = false
}
