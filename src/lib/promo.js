import { reactive } from 'vue'
import { api } from '@/lib/api'
import { getSession } from '@/lib/auth'

// Promo codes drop at 7:00 PM on the admin schedule (default: Wed, Fri, Sun).
// Users qualify with at least 3 paid account orders today (UTC).
export const PROMO_MIN_ORDERS = 3

// Weekdays in display order (Monday first). Values match JS getUTCDay and PHP date('w').
export const PROMO_WEEKDAYS = [
  { value: 1, short: 'Mon', long: 'Monday' },
  { value: 2, short: 'Tue', long: 'Tuesday' },
  { value: 3, short: 'Wed', long: 'Wednesday' },
  { value: 4, short: 'Thu', long: 'Thursday' },
  { value: 5, short: 'Fri', long: 'Friday' },
  { value: 6, short: 'Sat', long: 'Saturday' },
  { value: 0, short: 'Sun', long: 'Sunday' },
]

export const DEFAULT_PROMO_DAYS = [3, 5, 0]

export function orderWeekdays(days) {
  const set = new Set(
    (Array.isArray(days) ? days : [])
      .map((day) => Number(day))
      .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6),
  )
  return PROMO_WEEKDAYS.filter((day) => set.has(day.value)).map((day) => day.value)
}

export function orderedDropDays(days) {
  const ordered = orderWeekdays(days)
  return ordered.length ? ordered : [...DEFAULT_PROMO_DAYS]
}

export function dropDaysShort(days) {
  const ordered = orderedDropDays(days)
  if (ordered.length >= 7) return 'Every day'
  const set = new Set(ordered)
  return PROMO_WEEKDAYS.filter((day) => set.has(day.value))
    .map((day) => day.short)
    .join(' · ')
}

export function dropDaysPhrase(days) {
  const ordered = orderedDropDays(days)
  if (ordered.length >= 7) return 'every day'
  const set = new Set(ordered)
  const longs = PROMO_WEEKDAYS.filter((day) => set.has(day.value)).map((day) => day.long)
  if (longs.length === 1) return `every ${longs[0]}`
  return `every ${longs.slice(0, -1).join(', ')} and ${longs[longs.length - 1]}`
}

// Shared promo state for the dashboard banner, floating button and dialog.
export const promoState = reactive({
  loading: false,
  loaded: false,
  error: '',
  data: null,
  redeemOpen: false,
})

export function qualificationOf(data) {
  return data?.qualification ?? null
}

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
