export const NETWORK_LABELS = {
  mtn: 'MTN',
  airtel: 'AT',
  telecel: 'Telecel',
  mashup: 'MashUp',
  afa: 'AFA',
}

export const NETWORK_FULL_NAMES = {
  mtn: 'MTN',
  airtel: 'AirtelTigo',
  telecel: 'Telecel',
  mashup: 'MashUp',
  afa: 'MTN AFA',
}

export function networkName(id) {
  return NETWORK_LABELS[id] ?? String(id ?? '').toUpperCase()
}

export const ACCOUNT_ORDER_STATUS = {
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
    pillClass: 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40',
  },
  delivered: {
    label: 'Delivered',
    pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40',
  },
  failed: {
    label: 'Failed',
    pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40',
  },
  cancelled: {
    label: 'Cancelled',
    pillClass: 'bg-ink-700 text-mist-300 ring-1 ring-ink-600',
  },
}

export function orderStatusInfo(status) {
  return ACCOUNT_ORDER_STATUS[status] ?? ACCOUNT_ORDER_STATUS.pending
}

export const ORDER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'paid', label: 'Paid' },
  { id: 'processing', label: 'Processing' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'failed', label: 'Failed' },
  { id: 'cancelled', label: 'Cancelled' },
]

export function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function transactionStatusInfo(status) {
  const value = String(status ?? '').toLowerCase()
  if (['completed', 'success', 'paid'].includes(value)) {
    return { label: value === 'completed' ? 'Completed' : 'Successful', pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' }
  }
  if (['pending', 'initiated', 'processing', 'ongoing', 'pay_offline'].includes(value)) {
    return { label: 'Pending', pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' }
  }
  if (['failed', 'abandoned', 'reversed', 'mismatch', 'cancelled'].includes(value)) {
    return { label: value.charAt(0).toUpperCase() + value.slice(1), pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' }
  }
  return { label: value || 'Unknown', pillClass: 'bg-ink-700 text-mist-300 ring-1 ring-ink-600' }
}
