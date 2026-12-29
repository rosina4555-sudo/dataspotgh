<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import AdminFilterPanel from '@/components/AdminFilterPanel.vue'
import PaginationControls from '@/components/PaginationControls.vue'
import ProfileView from '@/views/dashboard/ProfileView.vue'
import { formatDateTime, orderDisplayInfo } from '@/lib/account'
import { api } from '@/lib/api'
import { clearSession, getSession } from '@/lib/auth'
import { PROMO_WEEKDAYS, orderWeekdays, orderedDropDays } from '@/lib/promo'

const route = useRoute()
const router = useRouter()

const adminTabs = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'Overview',
    subtitle: 'Revenue, orders, store sales and agent activity at a glance.',
    tile: 'bg-[#17345c] text-[#4da3ff]',
    paths: ['M4 19V5', 'M4 19h16', 'M7 15l3.5-4 3 2.5L18 8'],
  },
  {
    id: 'bundles',
    label: 'Bundles & pricing',
    title: 'Bundles & pricing',
    subtitle: 'Set main store retail prices, agent base prices, provider packages and visibility.',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M12 3 4 7.5v9L12 21l8-4.5v-9z', 'M4 7.5 12 12l8-4.5', 'M12 12v9'],
  },
  {
    id: 'orders',
    label: 'Orders',
    title: 'Orders',
    subtitle: 'Track payments, fulfilment and retries across customer orders.',
    tile: 'bg-[#17345c] text-[#4da3ff]',
    paths: ['M6 4h12v16H6z', 'M9 9h6', 'M9 13h6', 'M9 17h4'],
  },
  {
    id: 'afa',
    label: 'MTN AFA',
    title: 'MTN AFA registrations',
    subtitle: 'Set AFA prices, view registrations and follow provider status.',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', 'M9 12l2 2 4-4'],
  },
  {
    id: 'users',
    label: 'Users',
    title: 'Users',
    subtitle: 'View accounts, update details and control customer access.',
    tile: 'bg-[#2c1f5c] text-[#a78bfa]',
    paths: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  },
  {
    id: 'stores',
    label: 'Agents & stores',
    title: 'Agents & stores',
    subtitle: 'View agent accounts, storefronts, pricing activity and store sales.',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M4 9.5 5.5 5h13L20 9.5', 'M4 9.5h16V20H4z', 'M9 20v-5h6v5'],
  },
  {
    id: 'withdrawals',
    label: 'Withdrawals',
    title: 'Agent withdrawals',
    subtitle: 'Check payout profiles, send Paystack transfers and track the real status.',
    tile: 'bg-[#103a2c] text-[#34d399]',
    paths: ['M3 7h18v12H3z', 'M3 10.5h18', 'M16 14.5h2.5'],
  },
  {
    id: 'refunds',
    label: 'Refunds',
    title: 'Refunds',
    subtitle: 'Process wallet credits and direct MoMo refund transfers.',
    tile: 'bg-[#4a1d2c] text-[#fda4af]',
    paths: ['M4 8h14l-3-3', 'M20 16H6l3 3'],
  },
  {
    id: 'packages',
    label: 'Provider packages',
    title: 'Provider packages',
    subtitle: 'Provider catalogue packages available for bundle mapping.',
    tile: 'bg-[#103a2c] text-[#34d399]',
    paths: ['M4 7.5 12 4l8 3.5-8 3.5z', 'M4 12l8 3.5 8-3.5', 'M4 16.5 12 20l8-3.5'],
  },
  {
    id: 'promo',
    label: 'Promo codes',
    title: 'Promo codes',
    subtitle: 'Generate daily free-data codes and track who redeemed them.',
    tile: 'bg-[#3a2f12] text-[#ffc44d]',
    paths: ['M4 7h16v10H4z', 'M8 7v10', 'M16 7v10', 'M11 11h2'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    title: 'Notifications',
    subtitle: 'Create banners for the guest page and dashboards.',
    tile: 'bg-[#17345c] text-[#4da3ff]',
    paths: ['M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6', 'M10 19a2 2 0 0 0 4 0'],
  },
  {
    id: 'profile',
    label: 'Profile',
    title: 'Profile',
    subtitle: 'Update your admin account details and change your password.',
    tile: 'bg-[#17345c] text-[#60a5fa]',
    paths: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  },
]

const adminSectionDefs = [
  { id: 'main', label: 'Main', ids: ['overview'] },
  { id: 'operations', label: 'Orders & operations', ids: ['orders', 'afa', 'refunds'] },
  { id: 'catalog', label: 'Catalog', ids: ['bundles', 'packages'] },
  { id: 'people', label: 'Agents & customers', ids: ['stores', 'withdrawals', 'users'] },
  { id: 'marketing', label: 'Marketing', ids: ['promo', 'notifications'] },
  { id: 'account', label: 'Account', ids: ['profile'] },
]
const adminSections = adminSectionDefs.map((section) => ({
  ...section,
  items: section.ids
    .map((id) => adminTabs.find((tab) => tab.id === id))
    .filter(Boolean),
}))
const adminTabsOrdered = adminSections.flatMap((section) => section.items)

const initialTab = adminTabs.some((tab) => tab.id === route.query.tab) ? route.query.tab : 'overview'

const FILTER_DEFAULTS = {
  bundles: { search: '', network: 'all', visibility: 'all' },
  packages: { search: '', network: 'all', category: 'all', sellable: 'all' },
  orders: {
    search: '',
    phone: '',
    from: '',
    to: '',
    status: 'all',
    source: 'all',
    network: 'all',
    payment_method: 'all',
    refund_state: 'all',
    provider_status: 'all',
  },
  afa: { search: '', status: 'all', source: 'all', from: '', to: '' },
  users: { search: '', role: 'all', status: 'all', from: '', to: '' },
  refunds: { search: '', phone: '', status: 'all', method: 'all', network: 'all', from: '', to: '' },
  stores: { search: '', status: 'all', from: '', to: '' },
  agents: { search: '', status: 'all', network: 'all' },
  withdrawals: { search: '', phone: '', status: 'all', network: 'all', from: '', to: '' },
}

const loading = ref(true)
const bulkLoading = ref('')
const mobileMenuOpen = ref(false)
const actionError = ref('')
const actionSuccess = ref('')
const activeTab = ref(initialTab)
const data = ref(null)
const listLoading = ref(false)
const packageOptions = ref([])
const pagination = reactive({ bundles: null, orders: null, afa: null, users: null, refunds: null, packages: null, stores: null, withdrawals: null })
const pages = reactive({ bundles: 1, orders: 1, afa: 1, users: 1, refunds: 1, packages: 1, stores: 1, withdrawals: 1 })
const afaData = ref(null)
const afaOrders = ref([])
const afaForm = reactive({ price: '', agentPrice: '', active: true })
const afaSaving = ref(false)
const withdrawalCounts = ref({ pending: 0, processing: 0, success: 0, failed: 0, rejected: 0, cancelled: 0 })
const withdrawalAmounts = ref({})
const storeActionLoading = ref('')
const withdrawalActionLoading = ref('')
const userFilters = reactive({ ...FILTER_DEFAULTS.users })
const userCounts = ref({ total: 0, active: 0, suspended: 0, admins: 0 })
const userActionLoading = ref('')
const editingUser = ref(null)
const editUserForm = reactive({ name: '', email: '', phone: '' })
const editUserErrors = reactive({ name: '', email: '', phone: '' })
const editUserSaving = ref(false)
const editUserError = ref('')
const walletModal = ref(null)
const walletForm = reactive({ direction: 'credit', amount: '', note: '' })
const walletSaving = ref(false)
const walletError = ref('')
const refundActionLoading = ref('')
const orderActionLoading = ref('')
const orderStatusEdits = reactive({})
const ORDER_STATUS_OPTIONS = ['pending', 'paid', 'processing', 'delivered', 'failed', 'cancelled']
const ORDERS_NETWORK_OPTIONS = ['mtn', 'mtn-express', 'telecel', 'airtel', 'mashup', 'afa']
const PROVIDER_STATUS_OPTIONS = ['PAID', 'SUBMITTED', 'SUCCESS', 'FAILED', 'SUPERVISED', 'REFUNDED', 'EXPIRED']
const orderFilters = reactive({ ...FILTER_DEFAULTS.orders })
const bundleFilters = reactive({ ...FILTER_DEFAULTS.bundles })
const packageFilters = reactive({ ...FILTER_DEFAULTS.packages })
const afaFilters = reactive({ ...FILTER_DEFAULTS.afa })
const refundFilters = reactive({ ...FILTER_DEFAULTS.refunds })
const storeFilters = reactive({ ...FILTER_DEFAULTS.stores })
const agentFilters = reactive({ ...FILTER_DEFAULTS.agents })
const withdrawalFilters = reactive({ ...FILTER_DEFAULTS.withdrawals })

const promoCodes = ref([])
const promoBundles = ref([])
const promoStatusFilter = ref('all')
const promoSaving = ref(false)
const promoActionLoading = ref('')
const latestPromoCode = ref(null)
const copiedPromoCode = ref('')
const promoForm = reactive({
  network: 'any',
  bundleSize: '',
  kind: 'real',
  expiresAt: defaultPromoExpires(),
})
const promoSchedule = reactive({
  daysPerWeek: 3,
  days: [3, 5, 0],
})
const promoScheduleSaving = ref(false)
const promoScheduleAllDays = computed(() => Number(promoSchedule.daysPerWeek) >= 7)
const promoScheduleOrdered = computed(() => orderWeekdays(promoSchedule.days))
const promoScheduleCount = computed(() => Number(promoSchedule.daysPerWeek) || 1)
const promoScheduleValid = computed(
  () => promoScheduleAllDays.value || promoScheduleOrdered.value.length === promoScheduleCount.value,
)

const agentRegistration = reactive({ free: true, price: '', popup_enabled: true })
const agentRegistrationSaving = ref(false)

const notifications = ref([])
const notificationSaving = ref(false)
const notificationActionLoading = ref('')
const editingNotificationId = ref(null)
const notificationForm = reactive({
  title: '',
  message: '',
  tone: 'info',
  permanent: true,
  expiresAt: '',
})
const NOTIFICATION_TONES = [
  { value: 'info', label: 'Info (blue)' },
  { value: 'success', label: 'Good news (green)' },
  { value: 'warning', label: 'Warning (amber)' },
  { value: 'promo', label: 'Promo (yellow)' },
]

function defaultNotificationExpires() {
  return isoToLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
}

function isoToLocalInput(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function resetNotificationForm() {
  editingNotificationId.value = null
  notificationForm.title = ''
  notificationForm.message = ''
  notificationForm.tone = 'info'
  notificationForm.permanent = true
  notificationForm.expiresAt = ''
}

function startEditNotification(item) {
  editingNotificationId.value = item.id
  notificationForm.title = item.title ?? ''
  notificationForm.message = item.message ?? ''
  notificationForm.tone = item.tone ?? 'info'
  notificationForm.permanent = Boolean(item.permanent)
  notificationForm.expiresAt = item.expires_at ? isoToLocalInput(item.expires_at) : defaultNotificationExpires()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function notificationToneLabel(tone) {
  return NOTIFICATION_TONES.find((item) => item.value === tone)?.label.replace(/ \(.+\)$/, '') ?? 'Info'
}

function notificationToneClass(tone) {
  if (tone === 'success') return 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40'
  if (tone === 'warning') return 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40'
  if (tone === 'promo') return 'bg-[#ff9f43]/15 text-[#ffc38a] ring-1 ring-[#ff9f43]/40'
  return 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40'
}

function notificationStatusClass(status) {
  if (status === 'active') return 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40'
  if (status === 'expired') return 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40'
  return 'bg-dash-800 text-mist-300 ring-1 ring-dash-600'
}

function fillAgentRegistration(info) {
  const free = Boolean(info?.free ?? true)
  agentRegistration.free = free
  agentRegistration.price = free ? '' : (Number(info?.price) || 0).toFixed(2)
  agentRegistration.popup_enabled = info?.popup_enabled !== false
}

function selectAgentRegistrationMode(isFree) {
  agentRegistration.free = isFree
  if (!isFree && !(Number(agentRegistration.price) > 0)) {
    agentRegistration.price = ''
  }
}

async function saveAgentRegistration() {
  const session = getSession()
  if (!session) return
  actionError.value = ''
  actionSuccess.value = ''
  const free = Boolean(agentRegistration.free)
  let pricePesewas = 0
  if (!free) {
    const price = Number(agentRegistration.price)
    if (!Number.isFinite(price) || price < 1 || price > 100000) {
      actionError.value = 'Set an agent registration price between GHS 1.00 and GHS 100,000.00.'
      return
    }
    pricePesewas = Math.round(price * 100)
  }

  agentRegistrationSaving.value = true
  try {
    const result = await api.adminUpdateAgentRegistration(session.token, {
      free,
      price_pesewas: pricePesewas,
      popup_enabled: Boolean(agentRegistration.popup_enabled),
    })
    fillAgentRegistration(result.agent_registration)
    const pricingText = result.agent_registration.free
      ? 'Agent registration is now free.'
      : `Agent registration fee set to GH₵ ${Number(result.agent_registration.price).toFixed(2)}.`
    const popupText = result.agent_registration.popup_enabled ? 'Seller popup is on.' : 'Seller popup is off.'
    actionSuccess.value = `${pricingText} ${popupText}`
  } catch (error) {
    actionError.value = error.message
  } finally {
    agentRegistrationSaving.value = false
  }
}

async function saveNotification() {
  const session = getSession()
  if (!session) return
  actionError.value = ''
  actionSuccess.value = ''
  const message = notificationForm.message.trim()
  if (!message) {
    actionError.value = 'Enter a message for the notification.'
    return
  }
  if (!notificationForm.permanent && !notificationForm.expiresAt) {
    actionError.value = 'Choose when the notification ends.'
    return
  }
  notificationSaving.value = true
  try {
    const payload = {
      title: notificationForm.title.trim(),
      message,
      tone: notificationForm.tone,
      permanent: notificationForm.permanent,
      expires_at: notificationForm.permanent
        ? null
        : `${notificationForm.expiresAt.replace('T', ' ')}:00`,
    }
    if (editingNotificationId.value) {
      await api.adminUpdateNotification(session.token, editingNotificationId.value, payload)
      actionSuccess.value = 'Notification updated.'
    } else {
      await api.adminCreateNotification(session.token, payload)
      actionSuccess.value = 'Notification created.'
    }
    resetNotificationForm()
    await loadTab('notifications', 1)
  } catch (error) {
    actionError.value = error.message
  } finally {
    notificationSaving.value = false
  }
}

async function toggleNotification(item) {
  const session = getSession()
  if (!session) return
  notificationActionLoading.value = String(item.id)
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminUpdateNotification(session.token, item.id, { is_active: !item.is_active })
    actionSuccess.value = item.is_active ? 'Notification paused.' : 'Notification is active again.'
    await loadTab('notifications', 1)
  } catch (error) {
    actionError.value = error.message
  } finally {
    notificationActionLoading.value = ''
  }
}

async function deleteNotification(item) {
  const label = item.title || item.message.slice(0, 40)
  if (!window.confirm(`Delete this notification: "${label}"?`)) return
  const session = getSession()
  if (!session) return
  notificationActionLoading.value = String(item.id)
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminDeleteNotification(session.token, item.id)
    if (editingNotificationId.value === item.id) resetNotificationForm()
    actionSuccess.value = 'Notification deleted.'
    await loadTab('notifications', 1)
  } catch (error) {
    actionError.value = error.message
  } finally {
    notificationActionLoading.value = ''
  }
}

function changePromoScheduleCount() {
  const count = Math.min(7, Math.max(1, Number(promoSchedule.daysPerWeek) || 1))
  promoSchedule.daysPerWeek = count
  if (count >= 7) {
    promoSchedule.days = [0, 1, 2, 3, 4, 5, 6]
    return
  }
  const current = orderWeekdays(promoSchedule.days)
  if (current.length > count) {
    promoSchedule.days = current.slice(0, count)
  }
}

function togglePromoScheduleDay(day) {
  if (promoScheduleAllDays.value) return
  const current = orderWeekdays(promoSchedule.days)
  if (current.includes(day)) {
    promoSchedule.days = current.filter((item) => item !== day)
    return
  }
  if (current.length < promoScheduleCount.value) {
    promoSchedule.days = orderWeekdays([...current, day])
  }
}

const PROMO_STATUS = {
  active: { label: 'Active', pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' },
  redeemed: { label: 'Redeemed', pillClass: 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40' },
  expired: { label: 'Expired', pillClass: 'bg-dash-800 text-mist-300 ring-1 ring-dash-600' },
  cancelled: { label: 'Cancelled', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
}

function promoStatusInfo(status) {
  return PROMO_STATUS[status] ?? PROMO_STATUS.active
}

function defaultPromoExpires() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  let target = new Date(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59:00`)
  if (target.getTime() <= Date.now()) {
    target = new Date(target.getTime() + 24 * 60 * 60 * 1000)
  }
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:${pad(target.getMinutes())}`
}

const activePromoBundles = computed(() =>
  promoBundles.value.filter(
    (bundle) =>
      bundle.active &&
      bundle.provider_sellable &&
      bundle.network !== 'afa' &&
      bundle.size !== 'Registration',
  ),
)

const promoNetworkOptions = computed(() => {
  const found = [...new Set(activePromoBundles.value.map((bundle) => bundle.network))]
  const order = ['mtn', 'mtn-express', 'telecel', 'airtel', 'mashup']
  const networks = order.filter((network) => found.includes(network))
  return [{ value: 'any', label: 'Any network' }, ...networks.map((network) => ({ value: network, label: NETWORK_LABELS[network] ?? network.toUpperCase() }))]
})

const promoSizeChoices = computed(() => {
  const allowed = promoForm.network === 'any'
    ? activePromoBundles.value
    : activePromoBundles.value.filter((bundle) => bundle.network === promoForm.network)
  const sizes = [...new Set(allowed.map((bundle) => bundle.size))]
  return sizes.sort((a, b) => parseFloat(a) - parseFloat(b))
})

watch(
  () => promoForm.network,
  () => {
    if (!promoSizeChoices.value.includes(promoForm.bundleSize)) {
      promoForm.bundleSize = promoSizeChoices.value[0] ?? ''
    }
  },
)

const filteredPromoCodes = computed(() => {
  if (promoStatusFilter.value === 'all') return promoCodes.value
  return promoCodes.value.filter((promo) => promo.status === promoStatusFilter.value)
})

const promoCounts = computed(() => {
  const counts = { active: 0, redeemed: 0, expired: 0, cancelled: 0 }
  for (const promo of promoCodes.value) {
    if (counts[promo.status] !== undefined) counts[promo.status] += 1
  }
  return counts
})

const REFUND_STATUS = {
  queued: { label: 'Queued', pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' },
  processing: { label: 'Processing', pillClass: 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40' },
  success: { label: 'Refunded', pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' },
  failed: { label: 'Failed', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
  manual: { label: 'Needs attention', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
}

function refundStatusInfo(status) {
  return REFUND_STATUS[status] ?? REFUND_STATUS.queued
}

const WITHDRAWAL_STATUS = {
  pending: { label: 'Pending', pillClass: 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' },
  processing: { label: 'Processing', pillClass: 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40' },
  success: { label: 'Paid', pillClass: 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' },
  failed: { label: 'Failed', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
  rejected: { label: 'Rejected', pillClass: 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' },
  cancelled: { label: 'Cancelled', pillClass: 'bg-dash-800 text-mist-300 ring-1 ring-dash-600' },
}

function withdrawalStatusInfo(status) {
  return WITHDRAWAL_STATUS[status] ?? WITHDRAWAL_STATUS.pending
}

function refundMethodClass(refund) {
  return refund.method === 'wallet'
    ? 'bg-dash-800 text-mist-200 ring-1 ring-dash-600'
    : 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40'
}

const activeMeta = computed(() => adminTabs.find((tab) => tab.id === activeTab.value) ?? adminTabs[0])

const chart = computed(() => {
  const daily = data.value?.daily ?? []
  const width = 640
  const height = 230
  const pad = { left: 42, right: 16, top: 16, bottom: 34 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const highest = Math.max(1, ...daily.map((d) => Number(d.orders) || 0))
  const max = Math.max(2, Math.ceil(highest))
  const points = daily.map((d, i) => ({
    ...d,
    x: pad.left + (daily.length > 1 ? (i * innerW) / (daily.length - 1) : innerW / 2),
    y: pad.top + innerH - ((Number(d.orders) || 0) / max) * innerH,
  }))
  const line = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const area = points.length
    ? `${pad.left},${pad.top + innerH} ${line} ${points[points.length - 1].x.toFixed(1)},${pad.top + innerH}`
    : ''
  return {
    width,
    height,
    pad,
    innerH,
    max,
    points,
    line,
    area,
    ticks: [...new Set([0, Math.ceil(max / 2), max])].map((value) => ({
      value,
      y: pad.top + innerH - (value / max) * innerH,
    })),
    weekOrders: daily.reduce((sum, d) => sum + Number(d.orders || 0), 0),
    weekRevenue: daily.reduce((sum, d) => sum + Number(d.revenue_pesewas || 0), 0),
  }
})

function dayLabel(date) {
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })
}

const adminUser = computed(() => getSession()?.user ?? {})
const adminInitials = computed(() => {
  const name = String(adminUser.value.name ?? '').trim()
  if (!name) return 'A'
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
})

function selectAdminTab(id) {
  mobileMenuOpen.value = false
  activeTab.value = id
  if (route.query.tab !== id) {
    router.replace({ query: { ...route.query, tab: id } }).catch(() => {})
  }
  loadTab(id, 1)
}

watch(mobileMenuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

onUnmounted(() => {
  document.body.style.overflow = ''
})

const NETWORK_LABELS = {
  mtn: 'MTN',
  'mtn-express': 'MTN Express',
  telecel: 'Telecel',
  airtel: 'AirtelTigo',
  mashup: 'Mashup',
}

const networks = computed(() =>
  (data.value?.network_summary ?? []).map((row) => ({
    code: row.network,
    label: NETWORK_LABELS[row.network] ?? String(row.network).toUpperCase(),
    total: Number(row.total ?? 0),
    visible: Number(row.visible ?? 0),
  })),
)

const expressSummary = computed(() => {
  const row = (data.value?.network_summary ?? []).find((item) => item.network === 'mtn-express')
  return { total: Number(row?.total ?? 0), visible: Number(row?.visible ?? 0) }
})

const packageNetworkOptions = computed(() =>
  [...new Set(packageOptions.value.map((pkg) => String(pkg.network_code ?? '').toUpperCase()).filter(Boolean))].sort(),
)

const edits = reactive({})
const mapEdits = reactive({})

const networkCodes = {
  mtn: ['MTN'],
  'mtn-express': ['MTN'],
  telecel: ['TELECEL', 'VODAFONE', 'VOD'],
  airtel: ['AT', 'AIRTELTIGO', 'AIRTEL-TIGO', 'AIRTEL TIGO', 'TIGO'],
  mashup: ['MASHUP'],
}

function ghs(minor) {
  return minor === null || minor === undefined ? '—' : (Number(minor) / 100).toFixed(2)
}

function packagesFor(bundle) {
  const codes = networkCodes[bundle.network] ?? []
  const wantsExpress = bundle.network === 'mtn-express'
  return packageOptions.value.filter((p) => codes.includes(p.network_code)
    && ((p.category ?? 'normal') === 'express') === wantsExpress)
}

function signOut() {
  clearSession()
  data.value = null
  mobileMenuOpen.value = false
  router.push('/login')
}

function populateBundleEdits(bundles) {
  for (const bundle of bundles) {
    edits[bundle.id] = {
      price: (bundle.price_pesewas / 100).toFixed(2),
      agentPrice: ((bundle.agent_price_pesewas ?? bundle.price_pesewas) / 100).toFixed(2),
      active: bundle.active,
    }
    mapEdits[bundle.id] = bundle.provider_package_id ?? ''
  }
}

async function loadTab(tab = activeTab.value, pageNumber = pages[tab] || 1) {
  const session = getSession()
  if (!session || !data.value) return
  listLoading.value = true
  try {
    let result
    if (tab === 'overview') {
      result = await api.adminOverview(session.token)
      data.value = { ...(data.value ?? {}), ...result }
      return
    } else if (tab === 'profile') {
      return
    } else if (tab === 'bundles') {
      result = await api.adminBundles(session.token, pageNumber, 10, bundleFilters)
      data.value.bundles = result.bundles ?? []
      populateBundleEdits(data.value.bundles)
    } else if (tab === 'orders') {
      result = await api.adminOrders(session.token, pageNumber, 10, orderFilters)
      data.value.orders = result.orders ?? []
      populateOrderEdits(data.value.orders)
    } else if (tab === 'afa') {
      const [settingsResult, ordersResult] = await Promise.all([
        api.adminAfa(session.token),
        api.adminAfaOrders(session.token, pageNumber, 10, afaFilters),
      ])
      afaData.value = settingsResult
      afaOrders.value = ordersResult.orders ?? []
      afaForm.price = ((settingsResult.pricing?.price_pesewas ?? 0) / 100).toFixed(2)
      afaForm.agentPrice = ((settingsResult.pricing?.agent_price_pesewas ?? 0) / 100).toFixed(2)
      afaForm.active = Boolean(settingsResult.pricing?.active)
      result = ordersResult
    } else if (tab === 'refunds') {
      result = await api.adminRefunds(session.token, pageNumber, 10, refundFilters)
      data.value.refunds = result.refunds ?? []
    } else if (tab === 'users') {
      result = await api.adminUsers(session.token, {
        ...userFilters,
        search: userFilters.search.trim(),
        page: pageNumber,
        perPage: 10,
      })
      data.value.users = result.users ?? []
      userCounts.value = result.counts ?? userCounts.value
    } else if (tab === 'stores') {
      const [storesResult, agentsResult, registrationResult] = await Promise.all([
        api.adminStores(session.token, pageNumber, 10, storeFilters),
        api.adminAgents(session.token, 1, 100, agentFilters),
        api.adminAgentRegistration(session.token),
      ])
      data.value.stores = storesResult.stores ?? []
      data.value.agents = agentsResult.agents ?? []
      fillAgentRegistration(registrationResult.agent_registration)
      pagination.stores = storesResult.pagination ?? null
      pages.stores = storesResult.pagination?.page ?? pageNumber
      return
    } else if (tab === 'withdrawals') {
      result = await api.adminWithdrawals(session.token, pageNumber, 10, withdrawalFilters)
      data.value.withdrawals = result.withdrawals ?? []
      withdrawalCounts.value = result.counts ?? withdrawalCounts.value
      withdrawalAmounts.value = result.amounts ?? {}
    } else if (tab === 'packages') {
      result = await api.adminPackages(session.token, pageNumber, 10, packageFilters)
      data.value.packages = result.packages ?? []
    } else if (tab === 'notifications') {
      const notificationResult = await api.adminNotifications(session.token)
      notifications.value = notificationResult.notifications ?? []
      return
    } else if (tab === 'promo') {
      const [promoResult, bundleResult] = await Promise.all([
        api.adminPromoCodes(session.token, 'all'),
        api.adminBundles(session.token, 1, 100, { search: '', network: 'all', visibility: 'all' }),
      ])
      promoCodes.value = promoResult.promo_codes ?? []
      promoBundles.value = bundleResult.bundles ?? []
      if (promoResult.schedule) {
        const days = orderedDropDays(promoResult.schedule.days)
        promoSchedule.days = days
        promoSchedule.daysPerWeek = days.length
      }
      if (!promoSizeChoices.value.includes(promoForm.bundleSize)) {
        promoForm.bundleSize = promoSizeChoices.value[0] ?? ''
      }
      return
    } else {
      return
    }
    pagination[tab] = result.pagination ?? null
    pages[tab] = result.pagination?.page ?? pageNumber
  } catch (error) {
    if (error.status === 401) {
      clearSession()
      await router.replace('/login')
    } else {
      actionError.value = error.message
    }
  } finally {
    listLoading.value = false
  }
}

function goToPage(tab, nextPage) {
  loadTab(tab, nextPage)
}

function countActiveFilters(filters) {
  return Object.values(filters).filter(
    (value) => value !== null && value !== undefined && String(value).trim() !== '' && value !== 'all',
  ).length
}

function applyTabFilters(tab) {
  actionError.value = ''
  pages[tab] = 1
  loadTab(tab, 1)
}

function resetTabFilters(tab, filters, defaultsKey) {
  Object.assign(filters, FILTER_DEFAULTS[defaultsKey])
  applyTabFilters(tab)
}

async function refreshAfterAction() {
  const session = getSession()
  if (!session) return
  try {
    const overview = await api.adminOverview(session.token)
    data.value = {
      ...(data.value ?? {}),
      ...overview,
      bundles: data.value?.bundles ?? [],
      orders: data.value?.orders ?? [],
      users: data.value?.users ?? [],
      refunds: data.value?.refunds ?? [],
      packages: data.value?.packages ?? [],
      stores: data.value?.stores ?? [],
      agents: data.value?.agents ?? [],
      withdrawals: data.value?.withdrawals ?? [],
      afaData: afaData.value,
      afaOrders: afaOrders.value,
    }
    await loadTab(activeTab.value, pages[activeTab.value] || 1)
  } catch (error) {
    if (error.status === 401) {
      clearSession()
      await router.replace('/login')
    } else {
      actionError.value = error.message
    }
  }
}

async function load() {
  const session = getSession()
  if (!session || session.user?.role !== 'admin') {
    loading.value = false
    await router.replace('/login')
    return
  }
  loading.value = true
  actionError.value = ''
  try {
    const [overview, packages] = await Promise.all([
      api.adminOverview(session.token),
      api.adminPackages(session.token, 1, 100),
    ])
    packageOptions.value = packages.packages ?? []
    data.value = {
      ...overview,
      bundles: [],
      orders: [],
      afaOrders: [],
      users: [],
      refunds: [],
      packages: [],
      stores: [],
      agents: [],
      withdrawals: [],
    }
    await loadTab(activeTab.value, 1)
  } catch (error) {
    if (error.status === 401) {
      clearSession()
      await router.replace('/login')
    } else {
      actionError.value = error.message
    }
  } finally {
    loading.value = false
  }
}

async function createPromoCode() {
  const session = getSession()
  if (!session) return
  actionError.value = ''
  actionSuccess.value = ''
  if (!promoForm.bundleSize) {
    actionError.value = 'Choose a bundle size for the reward.'
    return
  }
  if (!promoForm.expiresAt) {
    actionError.value = 'Choose when the promo code expires.'
    return
  }
  promoSaving.value = true
  try {
    const result = await api.adminCreatePromoCode(session.token, {
      network: promoForm.network,
      bundle_size: promoForm.bundleSize,
      kind: promoForm.kind,
      expires_at: `${promoForm.expiresAt.replace('T', ' ')}:00`,
    })
    latestPromoCode.value = result.promo_code
    copiedPromoCode.value = ''
    actionSuccess.value = result.promo_code.fake
      ? `Fake promo code ${result.promo_code.code} created. No user can redeem it.`
      : `Promo code ${result.promo_code.code} created.`
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  } finally {
    promoSaving.value = false
  }
}

async function savePromoSchedule() {
  const session = getSession()
  if (!session) return
  actionError.value = ''
  actionSuccess.value = ''
  const count = promoScheduleCount.value
  const days = count >= 7 ? [0, 1, 2, 3, 4, 5, 6] : orderWeekdays(promoSchedule.days)
  if (count < 7 && days.length !== count) {
    actionError.value = `Choose exactly ${count} ${count === 1 ? 'day' : 'days'} for the drop schedule.`
    return
  }
  promoScheduleSaving.value = true
  try {
    const result = await api.adminUpdatePromoSchedule(session.token, {
      days_per_week: count,
      days,
    })
    const saved = orderedDropDays(result.schedule?.days ?? days)
    promoSchedule.days = saved
    promoSchedule.daysPerWeek = saved.length
    actionSuccess.value = 'Drop schedule saved.'
  } catch (error) {
    actionError.value = error.message
  } finally {
    promoScheduleSaving.value = false
  }
}

async function cancelPromoCode(promo) {
  if (!window.confirm(`Cancel promo code ${promo.code}? Users will not be able to redeem it.`)) return
  const session = getSession()
  if (!session) return
  promoActionLoading.value = String(promo.id)
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminCancelPromoCode(session.token, promo.id)
    actionSuccess.value = `Promo code ${promo.code} cancelled.`
    if (latestPromoCode.value?.id === promo.id) latestPromoCode.value = null
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  } finally {
    promoActionLoading.value = ''
  }
}

async function copyPromoCode(code) {
  try {
    await navigator.clipboard.writeText(code)
    copiedPromoCode.value = code
    window.setTimeout(() => {
      if (copiedPromoCode.value === code) copiedPromoCode.value = ''
    }, 2000)
  } catch {
    actionError.value = 'Could not copy the code. Select and copy it instead.'
  }
}

async function setVisibility(active, network = '') {
  const key = `${network || 'all'}-${active}`
  bulkLoading.value = key
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminBulkVisibility(getSession().token, {
      active,
      ...(network ? { network } : {}),
    })
    const scope = network ? (NETWORK_LABELS[network] ?? network.toUpperCase()) : 'All networks'
    actionSuccess.value = `${scope}: ${result.updated} bundle${result.updated === 1 ? '' : 's'} now ${active ? 'visible' : 'hidden'}.`
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  } finally {
    bulkLoading.value = ''
  }
}

async function saveAfaSettings() {
  const price = Math.round(Number(afaForm.price) * 100)
  const agentPrice = Math.round(Number(afaForm.agentPrice) * 100)
  if (!Number.isFinite(price) || price < 100) {
    actionError.value = 'Enter a valid AFA retail price.'
    return
  }
  if (!Number.isFinite(agentPrice) || agentPrice < 100) {
    actionError.value = 'Enter a valid AFA agent base price.'
    return
  }
  afaSaving.value = true
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminUpdateAfa(getSession().token, {
      price_pesewas: price,
      agent_price_pesewas: agentPrice,
      active: Boolean(afaForm.active),
    })
    afaData.value = result
    afaForm.price = ((result.pricing?.price_pesewas ?? 0) / 100).toFixed(2)
    afaForm.agentPrice = ((result.pricing?.agent_price_pesewas ?? 0) / 100).toFixed(2)
    afaForm.active = Boolean(result.pricing?.active)
    actionSuccess.value = 'AFA pricing saved.'
    await loadTab('afa', pages.afa || 1)
  } catch (error) {
    actionError.value = error.message
  } finally {
    afaSaving.value = false
  }
}

async function saveBundle(bundle) {
  actionError.value = ''
  actionSuccess.value = ''
  const edit = edits[bundle.id]
  const pesewas = Math.round(Number(edit?.price) * 100)
  const agentPesewas = Math.round(Number(edit?.agentPrice) * 100)
  if (!Number.isFinite(pesewas) || pesewas < 100) {
    actionError.value = `${bundle.id}: enter a retail price of at least GHS 1.00.`
    return
  }
  if (!Number.isFinite(agentPesewas) || agentPesewas < 100) {
    actionError.value = `${bundle.id}: enter an agent base price of at least GHS 1.00.`
    return
  }
  try {
    await api.adminUpdateBundle(getSession().token, bundle.id, {
      price_pesewas: pesewas,
      agent_price_pesewas: agentPesewas,
      active: Boolean(edit.active),
    })
    actionSuccess.value = `${bundle.id} saved.`
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  }
}

async function saveMapping(bundle) {
  actionError.value = ''
  actionSuccess.value = ''
  const packageId = Number(mapEdits[bundle.id])
  if (!packageId) {
    actionError.value = `${bundle.id}: choose a provider package.`
    return
  }
  try {
    await api.adminMapBundle(getSession().token, bundle.id, packageId)
    actionSuccess.value = `${bundle.id} mapped to package ${packageId}.`
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  }
}

function populateOrderEdits(orders) {
  for (const order of orders) {
    orderStatusEdits[order.ref] = order.status
  }
}

async function retryOrder(ref) {
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminRetryOrder(getSession().token, ref)
    actionSuccess.value = `${ref} queued for fulfilment.`
    await refreshAfterAction()
  } catch (error) {
    actionError.value = error.message
  }
}

async function saveOrderStatus(order) {
  const nextStatus = orderStatusEdits[order.ref]
  if (!nextStatus || nextStatus === order.status || orderActionLoading.value) return
  orderActionLoading.value = `${order.ref}:status`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminUpdateOrderStatus(getSession().token, order.ref, nextStatus)
    actionSuccess.value = `${order.ref}: order status changed to ${result.order?.status ?? nextStatus}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    orderActionLoading.value = ''
  }
}

async function refreshOrder(order) {
  if (!order.provider_reference || orderActionLoading.value) return
  orderActionLoading.value = `${order.ref}:refresh`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminRefreshOrder(getSession().token, order.ref)
    actionSuccess.value = `${order.ref}: provider status ${result.order?.provider_status ?? 'unchanged'}, order ${result.order?.status ?? order.status}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    orderActionLoading.value = ''
  }
}

async function initiateRefund(refund) {
  if (refundActionLoading.value) return
  refundActionLoading.value = `${refund.order_ref}:initiate`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminInitiateRefund(getSession().token, refund.order_ref)
    const state = result.refund?.status ?? 'processing'
    actionSuccess.value = `${refund.order_ref}: refund transfer started (${state}). Paystack status: ${result.refund?.gateway_status ?? state}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    refundActionLoading.value = ''
  }
}

async function verifyRefund(refund) {
  if (refundActionLoading.value) return
  refundActionLoading.value = `${refund.order_ref}:verify`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminVerifyRefund(getSession().token, refund.order_ref)
    actionSuccess.value = `${refund.order_ref}: Paystack refund status is ${result.refund?.gateway_status ?? result.refund?.status ?? 'unknown'} (${result.refund?.status ?? 'unknown'}).`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    refundActionLoading.value = ''
  }
}

async function setStoreStatus(store, status) {
  if (storeActionLoading.value) return
  storeActionLoading.value = `${store.id}:${status}`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminUpdateStore(getSession().token, store.id, { status })
    actionSuccess.value = `${store.name}: store ${result.store?.status ?? status}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    storeActionLoading.value = ''
  }
}

async function processWithdrawal(item) {
  if (withdrawalActionLoading.value) return
  withdrawalActionLoading.value = `${item.id}:process`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminProcessWithdrawal(getSession().token, item.id)
    const row = result.withdrawal
    actionSuccess.value = `${item.requestRef}: transfer sent (${row?.status ?? 'processing'}). Paystack status: ${row?.gatewayStatus ?? row?.status ?? 'unknown'}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
    await loadTab(activeTab.value, pages[activeTab.value] || 1)
  } finally {
    withdrawalActionLoading.value = ''
  }
}

async function verifyWithdrawal(item) {
  if (withdrawalActionLoading.value) return
  withdrawalActionLoading.value = `${item.id}:verify`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminVerifyWithdrawal(getSession().token, item.id)
    const row = result.withdrawal
    actionSuccess.value = `${item.requestRef}: Paystack status is ${row?.gatewayStatus ?? row?.status ?? 'unknown'} (${row?.status ?? 'unknown'}).`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    withdrawalActionLoading.value = ''
  }
}

async function rejectWithdrawal(item) {
  if (withdrawalActionLoading.value) return
  const ok = window.confirm(`Reject withdrawal ${item.requestRef} and return GHS ${ghs(item.amountPesewas)} to ${item.agentName}?`)
  if (!ok) return
  withdrawalActionLoading.value = `${item.id}:reject`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    const result = await api.adminRejectWithdrawal(getSession().token, item.id, { reason: 'Rejected by admin' })
    actionSuccess.value = `${item.requestRef}: rejected (${result.withdrawal?.status ?? 'rejected'}). Funds returned to agent wallet.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    withdrawalActionLoading.value = ''
  }
}

async function toggleUserStatus(user) {
  if (user.role === 'admin' || userActionLoading.value) return
  const next = user.status === 'suspended' ? 'active' : 'suspended'
  userActionLoading.value = `${user.id}:${next}`
  actionError.value = ''
  actionSuccess.value = ''
  try {
    await api.adminUpdateUserStatus(getSession().token, user.id, { status: next })
    actionSuccess.value = `${user.name} ${next === 'suspended' ? 'suspended' : 'reactivated'}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    actionError.value = error.message
  } finally {
    userActionLoading.value = ''
  }
}

function openEditUser(user) {
  editingUser.value = user
  editUserForm.name = user.name
  editUserForm.email = user.email
  editUserForm.phone = user.phone
  editUserErrors.name = ''
  editUserErrors.email = ''
  editUserErrors.phone = ''
  editUserError.value = ''
}

function closeEditUser() {
  if (editUserSaving.value) return
  editingUser.value = null
}

async function saveUserEdits() {
  if (!editingUser.value || editUserSaving.value) return
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  editUserErrors.name = editUserForm.name.trim().length >= 2 ? '' : 'Enter a valid name.'
  editUserErrors.email = emailPattern.test(editUserForm.email.trim()) ? '' : 'Enter a valid email address.'
  editUserErrors.phone = /^0\d{9}$/.test(String(editUserForm.phone).replace(/\D/g, '')) ? '' : 'Enter a valid 10-digit phone number.'
  editUserError.value = ''
  if (editUserErrors.name || editUserErrors.email || editUserErrors.phone) return
  editUserSaving.value = true
  try {
    await api.adminUpdateUser(getSession().token, editingUser.value.id, {
      name: editUserForm.name.trim(),
      email: editUserForm.email.trim().toLowerCase(),
      phone: String(editUserForm.phone).replace(/\D/g, ''),
    })
    const name = editUserForm.name.trim()
    editingUser.value = null
    actionSuccess.value = `${name}'s details updated.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    editUserError.value = error.message
  } finally {
    editUserSaving.value = false
  }
}

function openWalletModal(kind, target) {
  walletModal.value = { kind, target }
  walletForm.direction = 'credit'
  walletForm.amount = ''
  walletForm.note = ''
  walletError.value = ''
}

function closeWalletModal() {
  if (walletSaving.value) return
  walletModal.value = null
}

const walletModalBalance = computed(() => {
  const modal = walletModal.value
  if (!modal) return 0
  return modal.kind === 'user'
    ? Number(modal.target.wallet_balance_pesewas ?? 0)
    : Number(modal.target.balancePesewas ?? 0)
})

async function saveWalletAdjustment() {
  if (!walletModal.value || walletSaving.value) return
  const amountNumber = Number(walletForm.amount)
  if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
    walletError.value = 'Enter an amount greater than zero.'
    return
  }
  const amountPesewas = Math.round(amountNumber * 100)
  if (amountPesewas < 1 || amountPesewas > 10000000) {
    walletError.value = 'Enter an amount between GHS 0.01 and GHS 100,000.'
    return
  }
  const modal = walletModal.value
  const payload = {
    direction: walletForm.direction,
    amount_pesewas: amountPesewas,
    note: walletForm.note.trim(),
  }
  walletSaving.value = true
  walletError.value = ''
  try {
    const session = getSession()
    const result = modal.kind === 'user'
      ? await api.adminAdjustUserWallet(session.token, modal.target.id, payload)
      : await api.adminAdjustAgentWallet(session.token, modal.target.id, payload)
    const verb = payload.direction === 'credit' ? 'Credited' : 'Debited'
    const balance = modal.kind === 'user'
      ? result.wallet?.balance_pesewas
      : result.wallet?.balancePesewas
    modal.target.wallet_balance_pesewas = balance
    if (modal.kind === 'agent') modal.target.balancePesewas = balance
    walletModal.value = null
    actionSuccess.value = `${verb} GHS ${ghs(amountPesewas)} ${payload.direction === 'credit' ? 'to' : 'from'} ${modal.target.name}'s ${modal.kind === 'agent' ? 'agent wallet' : 'wallet'}. New balance: GHS ${ghs(balance)}.`
    await refreshAfterAction()
  } catch (error) {
    if (error.status === 401) {
      signOut()
      return
    }
    walletError.value = error.message
  } finally {
    walletSaving.value = false
  }
}

function statusClass(status) {
  return {
    delivered: 'text-mint-400',
    processing: 'text-sun-300',
    failed: 'text-red-300',
    paid: 'text-sun-200',
    pending: 'text-mist-300',
    cancelled: 'text-mist-500',
  }[status] ?? 'text-mist-200'
}

onMounted(load)
</script>

<template>
  <div class="dash-shell min-h-screen text-mist-100">
    <header class="sticky top-0 z-30 border-b border-dash-700/60 bg-dash-950/90 backdrop-blur-md lg:hidden">
      <div class="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <RouterLink to="/admin" class="flex items-center gap-2" aria-label="Admin console home">
          <BrandLogo />
        </RouterLink>
        <div class="flex items-center gap-2.5">
          <ThemeToggle />
          <button
            type="button"
            class="grid size-10 place-items-center rounded-xl bg-sun-400 text-ink-950 transition-colors duration-150 hover:bg-sun-300"
            aria-controls="admin-sidebar"
            :aria-expanded="mobileMenuOpen"
            aria-label="Open admin menu"
            @click="mobileMenuOpen = true"
          >
            <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto w-full max-w-7xl px-4 pt-5 pb-10 sm:px-6 lg:grid lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-7">
      <aside
        class="sticky top-7 hidden max-h-[calc(100vh-3.5rem)] flex-col overflow-y-auto rounded-[28px] border border-dash-700/70 bg-dash-900 p-4 lg:flex"
        aria-label="Admin navigation"
      >
        <div class="flex items-center justify-between gap-2 px-1.5 py-1">
          <RouterLink to="/admin" class="flex items-center gap-2" aria-label="Admin console home">
            <BrandLogo />
          </RouterLink>
          <ThemeToggle />
        </div>

        <div class="mt-4 flex items-center gap-3 rounded-2xl border border-dash-700/70 bg-dash-850/70 p-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-aqua-500/20 font-display text-sm font-bold text-aqua-200">
            {{ adminInitials }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-white">{{ adminUser.name }}</p>
            <p class="truncate text-xs text-mist-400">Admin console</p>
          </div>
        </div>

        <nav class="mt-4 space-y-4" aria-label="Admin sections">
          <section v-for="section in adminSections" :key="section.id">
            <p class="px-2 text-[10px] font-bold tracking-[0.2em] text-mist-500 uppercase">{{ section.label }}</p>
            <div class="mt-1.5 space-y-1">
              <button
                v-for="tab in section.items"
                :key="tab.id"
                type="button"
                class="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold transition-colors duration-150"
                :class="activeTab === tab.id ? 'bg-dash-800/80 text-white ring-1 ring-sun-400/25' : 'text-mist-200 hover:bg-dash-850 hover:text-white'"
                :aria-current="activeTab === tab.id ? 'page' : undefined"
                @click="selectAdminTab(tab.id)"
              >
                <span class="grid size-9 shrink-0 place-items-center rounded-xl" :class="tab.tile">
                  <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path v-for="(d, index) in tab.paths" :key="index" :d="d" />
                  </svg>
                </span>
                <span class="flex-1">{{ tab.label }}</span>
                <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </section>
        </nav>

        <div class="mt-4 border-t border-dash-800/80 pt-2">
        <RouterLink
          to="/dashboard"
          class="flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-semibold text-mist-300 transition-colors duration-150 hover:bg-dash-850 hover:text-white"
        >
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-[#17345c] text-[#4da3ff]">
            <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
            </svg>
          </span>
          Customer view
        </RouterLink>

        <button
          type="button"
          class="mt-2 flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left text-sm font-semibold text-mist-300 transition-colors duration-150 hover:bg-dash-850 hover:text-white"
          @click="signOut"
        >
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4a1d2c] text-[#fda4af]">
            <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
              <path d="M15 8l4 4-4 4" />
              <path d="M19 12H9" />
            </svg>
          </span>
          Sign out
        </button>
        </div>
      </aside>

      <main class="min-w-0">
        <div
          v-if="!data && loading"
          class="animate-pulse"
          role="status"
          aria-live="polite"
          aria-label="Loading operations console"
        >
          <div class="space-y-3">
            <div class="h-3 w-24 rounded bg-dash-800"></div>
            <div class="h-8 w-56 rounded-lg bg-dash-800"></div>
            <div class="h-4 w-80 max-w-full rounded bg-dash-800"></div>
          </div>

          <div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div v-for="n in 4" :key="n" class="dash-card p-5">
              <div class="h-3 w-24 rounded bg-dash-800"></div>
              <div class="mt-4 h-8 w-28 rounded bg-dash-800"></div>
              <div class="mt-3 h-3 w-36 rounded bg-dash-800"></div>
            </div>
          </div>

          <div class="mt-6 dash-card overflow-hidden">
            <div class="h-11 border-b border-dash-700/70 bg-dash-950/40"></div>
            <div
              v-for="n in 6"
              :key="n"
              class="flex items-center gap-6 border-b border-dash-700/50 px-4 py-4 last:border-0"
            >
              <div class="space-y-2">
                <div class="h-4 w-32 rounded bg-dash-800"></div>
                <div class="h-3 w-40 rounded bg-dash-800"></div>
              </div>
              <div class="h-4 w-16 rounded bg-dash-800"></div>
              <div class="h-8 w-24 rounded-lg bg-dash-800"></div>
              <div class="h-4 w-28 rounded bg-dash-800"></div>
              <div class="ml-auto h-8 w-24 rounded-lg bg-dash-800"></div>
            </div>
          </div>

          <span class="sr-only">Loading operations console…</span>
        </div>

        <div
          v-else-if="!data && actionError"
          class="dash-card flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center"
          role="alert"
        >
          <p class="max-w-md text-sm text-red-300">{{ actionError }}</p>
          <button
            type="button"
            class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300"
            @click="load"
          >
            Try again
          </button>
        </div>

        <template v-if="data">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p class="text-[11px] font-semibold tracking-[0.18em] text-mist-400 uppercase">Admin console</p>
              <h1 class="mt-1 font-display text-2xl font-bold tracking-tight text-white lg:text-[1.7rem]">{{ activeMeta.title }}</h1>
              <p class="mt-1 text-sm text-mist-400">{{ activeMeta.subtitle }}</p>
            </div>
            <span
              v-if="data?.tenant"
              class="rounded-full border border-dash-700 bg-dash-900 px-3 py-1.5 text-xs font-semibold text-mist-200"
            >
              {{ data.tenant.name }}
            </span>
          </div>

          <div class="mt-4 space-y-2">
            <div
              v-if="data?.low_wallet"
              class="rounded-xl border border-sun-500/50 bg-sun-400/10 px-4 py-3 text-sm text-sun-200"
              role="status"
            >
              Low DataPadi wallet balance: GHS {{ ghs(data.wallet?.available_minor) }} (below the GHS {{ ghs(data.low_wallet_threshold_minor) }} alert threshold). Top up before customers buy bundles.
            </div>
            <p v-if="data?.provider_error" class="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
              Provider error: {{ data.provider_error }}
            </p>
            <p v-if="actionError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
              {{ actionError }}
            </p>
            <p v-if="actionSuccess" class="rounded-xl border border-mint-400/40 bg-mint-400/10 px-4 py-3 text-sm text-mint-400" role="status">
              {{ actionSuccess }}
            </p>
          </div>

          <div class="-mx-4 mt-5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden">
            <div class="flex w-max gap-2">
              <button
                v-for="tab in adminTabsOrdered"
                :key="tab.id"
                type="button"
                class="rounded-full px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150"
                :class="activeTab === tab.id ? 'bg-sun-400 text-ink-950 font-bold' : 'border border-dash-700 bg-dash-900 text-mist-200 hover:bg-dash-800'"
                :aria-current="activeTab === tab.id ? 'page' : undefined"
                @click="selectAdminTab(tab.id)"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <div v-if="activeTab === 'overview'" class="mt-6 space-y-5">
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Wallet balance</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">GHS {{ ghs(data.wallet?.balance_minor) }}</p>
                <p class="num mt-1 text-xs text-mist-400">Available: GHS {{ ghs(data.wallet?.available_minor) }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Revenue</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">GHS {{ ghs(data.stats.revenue_pesewas) }}</p>
                <p class="num mt-1 text-xs text-mist-400">Today: GHS {{ ghs(data.stats.today_revenue_pesewas) }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Orders</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.orders_total }}</p>
                <p class="num mt-1 text-xs text-mist-400">{{ data.stats.today_orders || 0 }} today · {{ data.stats.processing_orders }} processing · {{ data.stats.delivered_orders }} delivered · {{ data.stats.failed_orders }} failed</p>
                <p class="num mt-1 text-xs text-mist-400">AFA: {{ data.stats.afa_orders || 0 }} orders · GHS {{ ghs(data.stats.afa_revenue_pesewas) }} revenue · {{ data.stats.afa_processing_orders || 0 }} processing</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Store sales</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.store_orders || 0 }}</p>
                <p class="num mt-1 text-xs text-mist-400">Revenue: GHS {{ ghs(data.stats.store_revenue_pesewas) }} · Agent profit: GHS {{ ghs(data.stats.store_profit_pesewas) }}</p>
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Sellable bundles</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.sellable_bundles }} / {{ data.stats.active_bundles }}</p>
                <p class="num mt-1 text-xs text-mist-400">{{ data.stats.mapped_bundles }} mapped to provider</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Agents &amp; stores</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.active_stores || 0 }} / {{ data.stats.stores_total || 0 }}</p>
                <p class="num mt-1 text-xs text-mist-400">{{ data.stats.agents_total || 0 }} agents · {{ data.stats.users_total || 0 }} users total</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Withdrawals</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ (data.stats.pending_withdrawals || 0) + (data.stats.processing_withdrawals || 0) }}</p>
                <p class="num mt-1 text-xs text-mist-400">{{ data.stats.pending_withdrawals || 0 }} pending · {{ data.stats.processing_withdrawals || 0 }} processing · {{ data.stats.failed_withdrawals || 0 }} failed</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Refunds</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ (data.stats.pending_refunds || 0) + (data.stats.processing_refunds || 0) + (data.stats.failed_refunds || 0) }}</p>
                <p class="num mt-1 text-xs text-mist-400">{{ data.stats.pending_refunds || 0 }} queued · {{ data.stats.processing_refunds || 0 }} processing · {{ data.stats.failed_refunds || 0 }} failed</p>
              </div>
            </div>

            <section class="dash-card p-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="font-display text-lg font-bold text-white">Orders — last 7 days</h2>
                  <p class="mt-1 text-xs text-mist-400">Daily order count. Use this to spot busy and quiet days.</p>
                </div>
                <div class="text-right">
                  <p class="num font-display text-xl font-bold text-sun-400">{{ chart.weekOrders }} orders</p>
                  <p class="num text-xs text-mist-400">GHS {{ ghs(chart.weekRevenue) }} revenue</p>
                </div>
              </div>

              <div class="mt-4 overflow-x-auto">
                <svg
                  :viewBox="`0 0 ${chart.width} ${chart.height}`"
                  class="h-auto w-full min-w-[520px]"
                  role="img"
                  aria-label="Line graph of daily orders for the last 7 days"
                >
                  <line
                    v-for="tick in chart.ticks"
                    :key="tick.value"
                    :x1="chart.pad.left"
                    :x2="chart.width - chart.pad.right"
                    :y1="tick.y"
                    :y2="tick.y"
                    stroke="#26405f"
                    stroke-width="1"
                  />
                  <text
                    v-for="tick in chart.ticks"
                    :key="`tick-${tick.value}`"
                    :x="chart.pad.left - 8"
                    :y="tick.y + 4"
                    text-anchor="end"
                    fill="#8aa0bd"
                    font-size="11"
                  >
                    {{ tick.value }}
                  </text>
                  <polygon v-if="chart.area" :points="chart.area" fill="#ffc44d" fill-opacity="0.08" />
                  <polyline
                    :points="chart.line"
                    fill="none"
                    stroke="#ffc44d"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <g v-for="point in chart.points" :key="point.date">
                    <circle :cx="point.x" :cy="point.y" r="4" fill="#0b1a30" stroke="#ffc44d" stroke-width="2.5" />
                    <text :x="point.x" :y="chart.height - 8" text-anchor="middle" fill="#8aa0bd" font-size="11">
                      {{ dayLabel(point.date) }}
                    </text>
                  </g>
                </svg>
              </div>
            </section>

            <section class="dash-card overflow-hidden">
              <div class="border-b border-dash-700/70 px-4 py-4 sm:px-5">
                <h2 class="font-display text-lg font-bold text-white">Recent orders</h2>
                <p class="mt-1 text-xs text-mist-400">Latest 5 orders from the main store and agent stores.</p>
              </div>
              <div class="overflow-x-auto">
                <table class="w-full min-w-[860px] text-left text-sm">
                  <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                    <tr>
                      <th class="px-4 py-3 font-semibold">Order</th>
                      <th class="px-4 py-3 font-semibold">Customer</th>
                      <th class="px-4 py-3 font-semibold">Bundle</th>
                      <th class="px-4 py-3 font-semibold">Source</th>
                      <th class="px-4 py-3 font-semibold">Amount</th>
                      <th class="px-4 py-3 font-semibold">Placed</th>
                      <th class="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-dash-700/50">
                    <tr v-if="(data.recent_orders ?? []).length === 0">
                      <td colspan="7" class="px-4 py-8 text-center text-sm text-mist-400">No orders yet.</td>
                    </tr>
                    <tr v-for="order in data.recent_orders ?? []" :key="order.ref" class="hover:bg-dash-850/40">
                      <td class="num px-4 py-3 font-semibold text-sun-400">{{ order.ref }}</td>
                      <td class="px-4 py-3 text-mist-200">{{ order.customer_name }}<p class="num text-xs text-mist-400">{{ order.phone }}</p></td>
                      <td class="px-4 py-3 text-mist-200">{{ order.bundle_id }}</td>
                      <td class="px-4 py-3 text-xs text-mist-300">
                        {{ order.source === 'store' ? `Store: ${order.store?.name ?? '—'}` : order.source === 'account' ? 'Account' : 'Guest' }}
                      </td>
                      <td class="num px-4 py-3 text-white">GHS {{ ghs(order.amount_pesewas) }}</td>
                      <td class="px-4 py-3 text-xs text-mist-400">{{ formatDateTime(order.created_at) }}</td>
                      <td class="px-4 py-3 text-xs uppercase text-mist-300">{{ order.status }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div v-if="activeTab === 'bundles'" class="mt-6 space-y-4">
            <section
              v-if="expressSummary.total > 0"
              class="rounded-2xl border border-[#ff7a00]/60 bg-[#ff7a00]/10 p-4 sm:p-5"
            >
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p class="text-[11px] font-bold tracking-[0.18em] text-[#ffb066] uppercase">MTN Express category</p>
                  <p v-if="expressSummary.visible === 0" class="mt-1 text-sm text-mist-100">
                    {{ expressSummary.total }} Express bundles are set up; currently all hidden.
                    They are <strong class="font-bold text-white">off by default</strong>, so they do not appear on guest,
                    user or agent purchase pages until you enable them.
                  </p>
                  <p v-else class="mt-1 text-sm text-mist-100">
                    {{ expressSummary.total }} Express bundles are set up; {{ expressSummary.visible }} visible in the Express tab only.
                    Hide them here to remove Express from guest, user and agent purchase pages.
                  </p>
                  <p class="mt-1 text-xs text-mist-400">
                    Main retail price applies to guests and signed-in customers; Agent base price applies to agent stores.
                    Use the Express row checkboxes and Save prices, or the Express network Show/Hide controls.
                  </p>
                </div>
                <span class="rounded-full bg-[#ff7a00] px-3 py-1.5 text-xs font-black text-ink-950 uppercase">Express</span>
              </div>
            </section>

            <section class="dash-card dash-card-bar p-5">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 class="font-display text-lg font-bold text-white">Bulk visibility</h2>
                  <p class="mt-1 text-xs text-mist-400">
                    Show or hide all bundles at once, or switch one network at a time. Prices and provider mappings stay unchanged.
                  </p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    :disabled="loading || bulkLoading !== ''"
                    class="rounded-xl bg-sun-400 px-4 py-2 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                    @click="setVisibility(true)"
                  >
                    {{ bulkLoading === 'all-true' ? 'Showing…' : 'Show all' }}
                  </button>
                  <button
                    type="button"
                    :disabled="loading || bulkLoading !== ''"
                    class="rounded-xl border border-dash-600 px-4 py-2 text-sm font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
                    @click="setVisibility(false)"
                  >
                    {{ bulkLoading === 'all-false' ? 'Hiding…' : 'Hide all' }}
                  </button>
                </div>
              </div>

              <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div
                  v-for="net in networks"
                  :key="net.code"
                  class="rounded-2xl border p-3"
                  :class="net.code === 'mtn-express' ? 'border-[#ff7a00]/60 bg-[#ff7a00]/10' : 'border-dash-700/70 bg-dash-850/50'"
                >
                  <div class="flex items-center justify-between gap-2">
                    <p class="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-white">
                      {{ net.label }}
                      <span v-if="net.code === 'mtn-express'" class="rounded-full bg-[#ff7a00] px-1.5 py-0.5 text-[9px] font-black text-ink-950 uppercase">Express</span>
                    </p>
                    <span
                      class="num text-xs"
                      :class="net.visible === net.total ? 'text-mint-400' : net.visible === 0 ? 'text-mist-500' : 'text-sun-300'"
                    >
                      {{ net.visible }}/{{ net.total }} visible
                    </span>
                  </div>
                  <div class="mt-3 flex gap-2">
                    <button
                      type="button"
                      :disabled="loading || bulkLoading !== ''"
                      class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                      @click="setVisibility(true, net.code)"
                    >
                      Show
                    </button>
                    <button
                      type="button"
                      :disabled="loading || bulkLoading !== ''"
                      class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
                      @click="setVisibility(false, net.code)"
                    >
                      Hide
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <AdminFilterPanel
              title="Filter bundles"
              description="Combine search, network and visibility to narrow the bundle list."
              :active-count="countActiveFilters(bundleFilters)"
              @apply="applyTabFilters('bundles')"
              @reset="resetTabFilters('bundles', bundleFilters, 'bundles')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  v-model="bundleFilters.search"
                  type="search"
                  class="field"
                  placeholder="Bundle ID, size, validity or package ID"
                  aria-label="Search bundles"
                />
                <select v-model="bundleFilters.network" class="field" aria-label="Filter bundles by network">
                  <option value="all">All networks</option>
                  <option value="mtn">MTN</option>
                  <option value="mtn-express">MTN Express</option>
                  <option value="telecel">Telecel</option>
                  <option value="airtel">AirtelTigo</option>
                  <option value="mashup">Mashup</option>
                  <option value="afa">AFA</option>
                </select>
                <select v-model="bundleFilters.visibility" class="field" aria-label="Filter bundles by visibility">
                  <option value="all">All visibility</option>
                  <option value="visible">Visible</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
            </AdminFilterPanel>

            <div class="dash-card overflow-x-auto">
              <table class="w-full min-w-[1050px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">Bundle</th>
                    <th class="px-4 py-3 font-semibold">Provider cost</th>
                    <th class="px-4 py-3 font-semibold">Main retail (GHS)</th>
                    <th class="px-4 py-3 font-semibold">Agent base (GHS)</th>
                    <th class="px-4 py-3 font-semibold">Margin</th>
                    <th class="px-4 py-3 font-semibold">Provider package</th>
                    <th class="px-4 py-3 font-semibold">Visible</th>
                    <th class="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/50">
                  <tr
                    v-for="bundle in data.bundles"
                    :key="bundle.id"
                    class="transition-colors hover:bg-dash-850/40"
                    :class="bundle.network === 'mtn-express' ? 'bg-[#ff7a00]/10 hover:bg-[#ff7a00]/15' : ''"
                  >
                    <td class="px-4 py-3">
                      <p class="flex flex-wrap items-center gap-1.5 font-semibold text-white">
                        {{ bundle.id }}
                        <span v-if="bundle.network === 'mtn-express'" class="rounded-full bg-[#ff7a00] px-1.5 py-0.5 text-[9px] font-black text-ink-950 uppercase">Express</span>
                        <span v-if="bundle.network === 'mtn-express' && !bundle.active" class="rounded-full border border-[#ff7a00]/60 px-1.5 py-0.5 text-[9px] font-semibold text-[#ffb066]">Off by default</span>
                      </p>
                      <p class="text-xs text-mist-400">{{ NETWORK_LABELS[bundle.network] ?? bundle.network }} · {{ bundle.size }} · {{ bundle.validity }}</p>
                    </td>
                    <td class="num px-4 py-3 text-mist-200">
                      {{ ghs(bundle.provider_price_minor) }}
                      <p v-if="bundle.provider_price_updated_at" class="text-xs text-mist-500">{{ bundle.provider_price_updated_at }}</p>
                    </td>
                    <td class="px-4 py-3">
                      <input
                        v-model="edits[bundle.id].price"
                        type="number"
                        min="1"
                        step="0.01"
                        class="w-24 rounded-lg border border-dash-700 bg-dash-850 px-2.5 py-1.5 text-sm text-mist-50"
                        :aria-label="`Main retail price for ${bundle.id}`"
                      />
                    </td>
                    <td class="px-4 py-3">
                      <input
                        v-model="edits[bundle.id].agentPrice"
                        type="number"
                        min="1"
                        step="0.01"
                        class="w-24 rounded-lg border border-dash-700 bg-dash-850 px-2.5 py-1.5 text-sm text-mist-50"
                        :aria-label="`Agent base price for ${bundle.id}`"
                      />
                    </td>
                    <td class="num px-4 py-3">
                      <span v-if="bundle.margin_pesewas !== null" :class="bundle.margin_pesewas <= 0 ? 'text-red-300' : 'text-mint-400'">
                        +{{ ghs(bundle.margin_pesewas) }} ({{ bundle.margin_pct }}%)
                      </span>
                      <span v-else class="text-mist-500">Not mapped</span>
                    </td>
                    <td class="px-4 py-3">
                      <select
                        v-model="mapEdits[bundle.id]"
                        class="max-w-[210px] rounded-lg border border-dash-700 bg-dash-850 px-2.5 py-1.5 text-xs text-mist-100"
                        :aria-label="`Provider package for ${bundle.id}`"
                      >
                        <option value="">Unmapped</option>
                        <option v-for="pkg in packagesFor(bundle)" :key="pkg.id" :value="pkg.id">
                          #{{ pkg.id }} {{ pkg.name }} — {{ ghs(pkg.price_minor) }}
                        </option>
                      </select>
                    </td>
                    <td class="px-4 py-3">
                      <label class="inline-flex items-center gap-2 text-xs text-mist-200">
                        <input v-model="edits[bundle.id].active" type="checkbox" class="accent-sun-400" />
                        <span :class="edits[bundle.id]?.active ? (bundle.provider_sellable ? 'text-mint-400' : 'text-red-300') : 'text-mist-500'">
                          {{ !edits[bundle.id]?.active ? 'Hidden (off)' : bundle.provider_sellable ? 'Visible' : 'Hidden by price' }}
                        </span>
                      </label>
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex flex-wrap gap-2">
                        <button
                          type="button"
                          class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 hover:bg-sun-300"
                          @click="saveBundle(bundle)"
                        >
                          Save prices
                        </button>
                        <button
                          type="button"
                          class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 hover:bg-dash-800"
                          @click="saveMapping(bundle)"
                        >
                          Map
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading bundles…</p>
              <p v-else class="text-xs text-mist-400">
                Showing {{ data.bundles.length }} of {{ pagination.bundles ? pagination.bundles.total : data.bundles.length }} bundles
              </p>
            </div>
            <PaginationControls
              v-if="pagination.bundles"
              :meta="pagination.bundles"
              @change="(page) => goToPage('bundles', page)"
            />
          </div>

          <div v-else-if="activeTab === 'afa'" class="mt-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div class="dash-card p-4">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Retail price (GHS)</p>
                <input v-model="afaForm.price" type="number" min="0" step="0.01" class="field mt-2" aria-label="AFA retail price" />
              </div>
              <div class="dash-card p-4">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Agent base price (GHS)</p>
                <input v-model="afaForm.agentPrice" type="number" min="0" step="0.01" class="field mt-2" aria-label="AFA agent base price" />
              </div>
              <div class="dash-card flex flex-col justify-between gap-3 p-4">
                <label class="inline-flex items-center gap-2 text-sm font-semibold text-mist-200">
                  <input v-model="afaForm.active" type="checkbox" class="size-4 rounded" />
                  AFA is visible and on sale
                </label>
                <button type="button" class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 hover:bg-sun-300 disabled:opacity-60" :disabled="afaSaving" @click="saveAfaSettings">
                  {{ afaSaving ? 'Saving…' : 'Save AFA pricing' }}
                </button>
              </div>
              <div class="dash-card p-4">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Registrations</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ afaData?.counts?.total ?? 0 }}</p>
                <p class="num mt-1 text-xs text-mist-400">{{ afaData?.counts?.active ?? 0 }} active · {{ afaData?.counts?.completed ?? 0 }} completed · {{ afaData?.counts?.failed ?? 0 }} failed</p>
                <p class="num mt-1 text-xs text-mist-400">Revenue: GHS {{ ghs(afaData?.counts?.revenue_pesewas) }}</p>
              </div>
            </div>

            <AdminFilterPanel
              title="Filter AFA registrations"
              description="Search by customer, ref or Ghana Card and combine with status, source and date."
              :active-count="countActiveFilters(afaFilters)"
              @apply="applyTabFilters('afa')"
              @reset="resetTabFilters('afa', afaFilters, 'afa')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  v-model="afaFilters.search"
                  type="search"
                  class="field"
                  placeholder="Ref, name, phone, Ghana Card"
                  aria-label="Search AFA registrations"
                />
                <select v-model="afaFilters.status" class="field" aria-label="Filter AFA registrations by status">
                  <option value="all">All statuses</option>
                  <option v-for="option in ORDER_STATUS_OPTIONS" :key="option" :value="option">{{ option }}</option>
                </select>
                <select v-model="afaFilters.source" class="field" aria-label="Filter AFA registrations by source">
                  <option value="all">All sources</option>
                  <option value="guest">Guest</option>
                  <option value="account">Account</option>
                  <option value="store">Store</option>
                </select>
                <input v-model="afaFilters.from" type="date" class="field" aria-label="AFA registrations from date" />
                <input v-model="afaFilters.to" type="date" class="field" aria-label="AFA registrations to date" />
              </div>
            </AdminFilterPanel>

            <div class="dash-card overflow-x-auto">
              <table class="w-full min-w-[1240px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">Ref</th>
                    <th class="px-4 py-3 font-semibold">Customer</th>
                    <th class="px-4 py-3 font-semibold">Placed</th>
                    <th class="px-4 py-3 font-semibold">Ghana Card</th>
                    <th class="px-4 py-3 font-semibold">DOB</th>
                    <th class="px-4 py-3 font-semibold">Location</th>
                    <th class="px-4 py-3 font-semibold">Region</th>
                    <th class="px-4 py-3 font-semibold">Source</th>
                    <th class="px-4 py-3 font-semibold">Amount</th>
                    <th class="px-4 py-3 font-semibold">Status</th>
                    <th class="px-4 py-3 font-semibold">Provider ref</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="afaOrders.length === 0">
                    <td colspan="11" class="px-4 py-8 text-center text-sm text-mist-400">No AFA registrations yet.</td>
                  </tr>
                  <tr v-for="order in afaOrders" :key="order.ref" class="border-b border-dash-700/50 align-top">
                    <td class="num px-4 py-3 font-semibold text-sun-400">{{ order.ref }}</td>
                    <td class="px-4 py-3 text-mist-100">
                      <p class="font-semibold">{{ order.fullName }}</p>
                      <p class="num text-xs text-mist-400">{{ order.phoneNumber }}</p>
                    </td>
                    <td class="px-4 py-3 text-xs whitespace-nowrap text-mist-400">{{ formatDateTime(order.createdAt) }}</td>
                    <td class="num px-4 py-3 text-mist-300">{{ order.ghanaCardNumber || '—' }}</td>
                    <td class="px-4 py-3 text-mist-300">{{ order.dateOfBirth || '—' }}</td>
                    <td class="px-4 py-3 text-mist-300">{{ order.location || '—' }}</td>
                    <td class="px-4 py-3 text-mist-300">{{ order.region || '—' }}</td>
                    <td class="px-4 py-3 text-mist-300">
                      {{ order.source }}<span v-if="order.store?.name"> · {{ order.store.name }}</span>
                    </td>
                    <td class="num px-4 py-3 text-mist-100">GHS {{ ghs(order.amountPesewas) }}</td>
                    <td class="px-4 py-3">
                      <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="orderDisplayInfo(order).pillClass">
                        {{ orderDisplayInfo(order).label }}
                      </span>
                      <p v-if="order.providerStatus" class="mt-1 text-[11px] text-mist-400">{{ order.providerStatus }}</p>
                      <p v-if="order.providerError" class="mt-1 max-w-[220px] text-[11px] text-red-300" :title="order.providerErrorRaw || order.providerError">
                        {{ order.providerError }}
                      </p>
                    </td>
                    <td class="num px-4 py-3 text-xs text-mist-300">{{ order.providerReference || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <PaginationControls v-if="pagination.afa" :meta="pagination.afa" @change="(page) => goToPage('afa', page)" />
          </div>

          <div v-else-if="activeTab === 'orders'" class="mt-6 space-y-4">
            <AdminFilterPanel
              title="Filter orders"
              description="Combine date, status, source, recipient number, network, payment, refund and provider filters."
              :active-count="countActiveFilters(orderFilters)"
              @apply="applyTabFilters('orders')"
              @reset="resetTabFilters('orders', orderFilters, 'orders')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                <input
                  v-model="orderFilters.search"
                  type="search"
                  class="field"
                  placeholder="Ref, customer, email, phone, store"
                  aria-label="Search orders"
                />
                <input
                  v-model="orderFilters.phone"
                  type="tel"
                  class="field"
                  placeholder="Recipient number e.g. 0241234567"
                  aria-label="Filter orders by recipient number"
                />
                <input v-model="orderFilters.from" type="date" class="field" aria-label="Orders from date" />
                <input v-model="orderFilters.to" type="date" class="field" aria-label="Orders to date" />
                <select v-model="orderFilters.status" class="field" aria-label="Filter orders by status">
                  <option value="all">All statuses</option>
                  <option v-for="option in ORDER_STATUS_OPTIONS" :key="option" :value="option">{{ option }}</option>
                </select>
                <select v-model="orderFilters.source" class="field" aria-label="Filter orders by source">
                  <option value="all">All sources</option>
                  <option value="guest">Guest</option>
                  <option value="account">Account</option>
                  <option value="store">Store</option>
                </select>
                <select v-model="orderFilters.network" class="field" aria-label="Filter orders by network">
                  <option value="all">All networks</option>
                  <option v-for="network in ORDERS_NETWORK_OPTIONS" :key="network" :value="network">
                    {{ network === 'afa' ? 'AFA' : (NETWORK_LABELS[network] ?? network.toUpperCase()) }}
                  </option>
                </select>
                <select v-model="orderFilters.payment_method" class="field" aria-label="Filter orders by payment method">
                  <option value="all">All payment methods</option>
                  <option value="paystack">Mobile Money</option>
                  <option value="wallet">Wallet</option>
                </select>
                <select v-model="orderFilters.refund_state" class="field" aria-label="Filter orders by refund state">
                  <option value="all">All refund states</option>
                  <option value="none">None</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="refunded">Refunded</option>
                  <option value="failed">Failed</option>
                  <option value="manual">Manual</option>
                </select>
                <select v-model="orderFilters.provider_status" class="field" aria-label="Filter orders by provider status">
                  <option value="all">All provider statuses</option>
                  <option v-for="option in PROVIDER_STATUS_OPTIONS" :key="option" :value="option">{{ option }}</option>
                </select>
              </div>
            </AdminFilterPanel>

            <div class="dash-card overflow-x-auto">
              <table class="w-full min-w-[1420px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">Order</th>
                    <th class="px-4 py-3 font-semibold">Placed</th>
                    <th class="px-4 py-3 font-semibold">Customer</th>
                    <th class="px-4 py-3 font-semibold">Source</th>
                    <th class="px-4 py-3 font-semibold">Amount</th>
                    <th class="px-4 py-3 font-semibold">Status</th>
                    <th class="px-4 py-3 font-semibold">Fulfilment</th>
                    <th class="px-4 py-3 font-semibold">Provider</th>
                    <th class="px-4 py-3 font-semibold">Refund</th>
                    <th class="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/50">
                  <tr v-if="!listLoading && data.orders.length === 0">
                    <td colspan="10" class="px-4 py-10 text-center text-sm text-mist-400">No orders yet.</td>
                  </tr>
                  <tr v-for="order in data.orders" :key="order.id" class="transition-colors hover:bg-dash-850/40">
                    <td class="num px-4 py-3 font-semibold text-white">{{ order.ref }}</td>
                    <td class="px-4 py-3 text-xs whitespace-nowrap text-mist-400">{{ formatDateTime(order.created_at) }}</td>
                    <td class="px-4 py-3 text-mist-200">
                      {{ order.customer_name }}
                      <p class="text-xs text-mist-400">{{ order.phone }} · {{ order.bundle_size }}</p>
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
                        :class="
                          order.source === 'store'
                            ? 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40'
                            : order.source === 'account'
                              ? 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40'
                              : 'bg-dash-800 text-mist-300 ring-1 ring-dash-600'
                        "
                      >
                        {{ order.source === 'store' ? 'Store' : order.source === 'account' ? 'Account' : 'Guest' }}
                      </span>
                      <template v-if="order.store">
                        <p class="mt-1 max-w-[180px] truncate text-xs font-medium text-mist-200" :title="order.store.name">
                          {{ order.store.name || 'Store' }}
                        </p>
                        <p class="max-w-[180px] truncate text-xs text-mist-500" :title="order.store.agent?.email">
                          {{ order.store.agent?.name || 'Agent' }}
                        </p>
                      </template>
                      <template v-else-if="order.user">
                        <p class="mt-1 max-w-[180px] truncate text-xs font-medium text-mist-200" :title="order.user.name">
                          {{ order.user.name || 'Unnamed user' }}
                        </p>
                        <p class="max-w-[180px] truncate text-xs text-mist-500" :title="order.user.email">
                          {{ order.user.email || '—' }}
                        </p>
                      </template>
                    </td>
                    <td class="num px-4 py-3 text-mist-200">
                      GHS {{ ghs(order.amount_pesewas) }}
                      <p v-if="order.agent_profit_pesewas !== null && order.agent_profit_pesewas !== undefined" class="text-xs text-mist-500">
                        Profit GHS {{ ghs(order.agent_profit_pesewas) }} · Base GHS {{ ghs(order.base_price_pesewas) }}
                      </p>
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
                        :class="orderDisplayInfo({ status: order.status, failureStage: order.failure_stage, fulfilmentStatus: order.fulfilment_status }).pillClass"
                      >
                        {{ orderDisplayInfo({ status: order.status, failureStage: order.failure_stage, fulfilmentStatus: order.fulfilment_status }).label }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-mist-300">
                      {{ order.fulfilment_status }} ({{ order.fulfilment_attempts }})
                      <p v-if="order.failure_reason || order.fulfilment_last_error" class="max-w-[240px] truncate text-xs text-red-300" :title="order.fulfilment_last_error">
                        {{ order.failure_reason || order.fulfilment_last_error }}
                      </p>
                    </td>
                    <td class="px-4 py-3 text-xs text-mist-300">
                      <p :class="order.provider_status === 'SUPERVISED' ? 'font-semibold text-sun-300' : ''">
                        {{ order.provider_status || '—' }}
                      </p>
                      <p v-if="order.provider_status === 'SUPERVISED'" class="text-[11px] text-sun-300/80">Provider manual review</p>
                      <p class="text-mist-500">{{ order.provider_reference || '' }}</p>
                      <p v-if="order.provider_checked_at" class="mt-0.5 text-[11px] text-mist-500">
                        Checked {{ formatDateTime(order.provider_checked_at) }}
                      </p>
                    </td>
                    <td class="px-4 py-3 text-xs" :class="order.customer_refund_state === 'manual' ? 'text-red-300' : 'text-mist-300'">
                      {{ order.customer_refund_state }}
                      <p v-if="order.customer_refund_reference" class="text-mist-500">{{ order.customer_refund_reference }}</p>
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex min-w-[220px] flex-col gap-2">
                        <div class="flex items-center gap-1.5">
                          <select
                            v-model="orderStatusEdits[order.ref]"
                            class="rounded-lg border border-dash-600 bg-dash-950 px-2 py-1.5 text-xs text-mist-100"
                            :aria-label="`Order status for ${order.ref}`"
                          >
                            <option v-for="option in ORDER_STATUS_OPTIONS" :key="option" :value="option">
                              {{ option }}
                            </option>
                          </select>
                          <button
                            type="button"
                            class="rounded-lg bg-sun-400 px-2.5 py-1.5 text-xs font-bold text-ink-950 hover:bg-sun-400/80 disabled:cursor-not-allowed disabled:opacity-50"
                            :disabled="Boolean(orderActionLoading) || orderStatusEdits[order.ref] === order.status"
                            :aria-label="`Save order status for ${order.ref}`"
                            @click="saveOrderStatus(order)"
                          >
                            {{ orderActionLoading === `${order.ref}:status` ? 'Saving…' : 'Save' }}
                          </button>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                          <button
                            v-if="order.status === 'paid'"
                            type="button"
                            class="rounded-lg border border-dash-600 px-2.5 py-1.5 text-xs font-semibold text-mist-200 hover:bg-dash-800 disabled:opacity-50"
                            :disabled="Boolean(orderActionLoading)"
                            @click="retryOrder(order.ref)"
                          >
                            Retry
                          </button>
                          <button
                            type="button"
                            class="rounded-lg border border-dash-600 px-2.5 py-1.5 text-xs font-semibold text-mist-200 hover:bg-dash-800 disabled:cursor-not-allowed disabled:opacity-50"
                            :disabled="Boolean(orderActionLoading) || !order.provider_reference"
                            :title="order.provider_reference ? 'Ask DataPadi for the latest status' : 'No provider reference yet'"
                            :aria-label="`Refresh provider status for ${order.ref}`"
                            @click="refreshOrder(order)"
                          >
                            {{ orderActionLoading === `${order.ref}:refresh` ? 'Refreshing…' : 'Refresh provider' }}
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading orders…</p>
              <p v-else class="text-xs text-mist-400">
                Showing {{ data.orders.length }} of {{ pagination.orders ? pagination.orders.total : data.orders.length }} orders
              </p>
            </div>
            <PaginationControls
              v-if="pagination.orders"
              :meta="pagination.orders"
              @change="(page) => goToPage('orders', page)"
            />
          </div>

          <div v-else-if="activeTab === 'users'" class="mt-6 space-y-4">
            <section class="dash-card p-5">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 class="font-display text-lg font-bold text-white">Customer accounts</h2>
                  <p class="mt-1 text-sm text-mist-300">
                    Suspend an account to block login and dashboard access.
                  </p>
                </div>
                <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist-400">
                  <span><strong class="num text-mist-100">{{ userCounts.total }}</strong> total</span>
                  <span><strong class="num text-mint-400">{{ userCounts.active }}</strong> active</span>
                  <span><strong class="num text-red-300">{{ userCounts.suspended }}</strong> suspended</span>
                  <span><strong class="num text-mist-100">{{ userCounts.admins }}</strong> admins</span>
                </div>
              </div>

            </section>

            <AdminFilterPanel
              title="Filter users"
              description="Combine search, role, account status and joined date."
              :active-count="countActiveFilters(userFilters)"
              @apply="applyTabFilters('users')"
              @reset="resetTabFilters('users', userFilters, 'users')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  v-model="userFilters.search"
                  type="search"
                  class="field"
                  placeholder="Search name, email or phone"
                  aria-label="Search users"
                />
                <select v-model="userFilters.role" class="field" aria-label="Filter by role">
                  <option value="all">All roles</option>
                  <option value="user">Users</option>
                  <option value="agent">Agents</option>
                  <option value="admin">Admins</option>
                </select>
                <select v-model="userFilters.status" class="field" aria-label="Filter by status">
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
                <input v-model="userFilters.from" type="date" class="field" aria-label="Users joined from date" />
                <input v-model="userFilters.to" type="date" class="field" aria-label="Users joined to date" />
              </div>
            </AdminFilterPanel>

            <div v-if="listLoading" class="dash-card p-8 text-center text-sm text-mist-400" role="status">
              Loading users…
            </div>
            <div v-else-if="data.users.length === 0" class="dash-card p-8 text-center text-sm text-mist-400">
              No users match these filters.
            </div>
            <div v-else class="dash-card overflow-x-auto">
              <table class="w-full min-w-[1100px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">User</th>
                    <th class="px-4 py-3 font-semibold">Contact</th>
                    <th class="px-4 py-3 font-semibold">Role</th>
                    <th class="px-4 py-3 font-semibold">Account</th>
                    <th class="px-4 py-3 font-semibold">Orders</th>
                    <th class="px-4 py-3 font-semibold">Wallet</th>
                    <th class="px-4 py-3 font-semibold">Last login</th>
                    <th class="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/50">
                  <tr v-for="user in data.users" :key="user.id" class="transition-colors hover:bg-dash-850/40">
                    <td class="px-4 py-3">
                      <p class="font-semibold text-white">{{ user.name }}</p>
                      <p class="text-xs text-mist-500">#{{ user.id }} · joined {{ formatDateTime(user.created_at) }}</p>
                    </td>
                    <td class="px-4 py-3 text-xs text-mist-300">
                      <p class="text-mist-200">{{ user.email }}</p>
                      <p class="num mt-0.5">{{ user.phone || '—' }}</p>
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="rounded-full px-2.5 py-1 text-xs font-semibold"
                        :class="user.role === 'admin' ? 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' : user.role === 'agent' ? 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' : 'bg-dash-800 text-mist-300 ring-1 ring-dash-600'"
                      >
                        {{ user.role === 'admin' ? 'Admin' : user.role === 'agent' ? 'Agent' : 'User' }}
                      </span>
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="rounded-full px-2.5 py-1 text-xs font-semibold"
                        :class="user.status === 'suspended' ? 'bg-red-400/15 text-red-300 ring-1 ring-red-400/40' : 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40'"
                      >
                        {{ user.status === 'suspended' ? 'Suspended' : 'Active' }}
                      </span>
                      <p v-if="user.status === 'suspended' && user.suspended_at" class="mt-1 text-xs text-mist-500">
                        {{ formatDateTime(user.suspended_at) }}
                      </p>
                      <p v-if="user.suspended_reason" class="mt-1 max-w-[180px] text-xs text-red-200" :title="user.suspended_reason">
                        {{ user.suspended_reason }}
                      </p>
                    </td>
                    <td class="px-4 py-3">
                      <p class="num font-semibold text-mist-100">{{ user.orders_total }}</p>
                      <p class="num text-xs text-mist-500">{{ user.delivered_orders }} delivered · {{ user.failed_orders }} failed</p>
                    </td>
                    <td class="px-4 py-3">
                      <p class="num text-mist-100">GHS {{ ghs(user.wallet_balance_pesewas) }}</p>
                      <button
                        type="button"
                        class="mt-1.5 rounded-lg border border-dash-600 px-2.5 py-1 text-xs font-semibold text-mist-200 transition hover:bg-dash-800"
                        @click="openWalletModal('user', user)"
                      >
                        Credit / debit
                      </button>
                    </td>
                    <td class="px-4 py-3 text-xs text-mist-300">
                      {{ user.last_login_at ? formatDateTime(user.last_login_at) : 'Never' }}
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex flex-wrap gap-2">
                        <button
                          type="button"
                          class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-dash-800"
                          @click="openEditUser(user)"
                        >
                          Edit
                        </button>
                        <button
                          v-if="user.role === 'admin'"
                          type="button"
                          disabled
                          class="cursor-not-allowed rounded-lg border border-dash-700 px-3 py-1.5 text-xs font-semibold text-mist-500 opacity-50"
                          title="Admin accounts cannot be suspended here"
                        >
                          Protected
                        </button>
                        <button
                          v-else
                          type="button"
                          class="rounded-lg px-3 py-1.5 text-xs font-bold transition disabled:opacity-50"
                          :class="user.status === 'suspended' ? 'bg-mint-400 text-ink-950 hover:bg-mint-400/80' : 'border border-red-400/50 text-red-200 hover:bg-red-400/10'"
                          :disabled="Boolean(userActionLoading)"
                          @click="toggleUserStatus(user)"
                        >
                          {{
                            userActionLoading === `${user.id}:${user.status === 'suspended' ? 'active' : 'suspended'}`
                              ? 'Saving…'
                              : user.status === 'suspended'
                                ? 'Reactivate'
                                : 'Suspend'
                          }}
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <PaginationControls
              v-if="pagination.users"
              :meta="pagination.users"
              @change="(page) => goToPage('users', page)"
            />
          </div>

          <div v-else-if="activeTab === 'refunds'" class="mt-6 space-y-4">
            <section class="dash-card p-5">
              <h2 class="font-display text-lg font-bold text-white">Order refunds</h2>
              <p class="mt-1 text-sm text-mist-300">
                Wallet refunds are credited automatically and cannot be sent manually. Direct MoMo refunds wait for an admin and are paid through Paystack Transfer API. Statuses are checked against Paystack.
              </p>
            </section>

            <AdminFilterPanel
              title="Filter refunds"
              description="Combine search, recipient number, refund status, method, network and date."
              :active-count="countActiveFilters(refundFilters)"
              @apply="applyTabFilters('refunds')"
              @reset="resetTabFilters('refunds', refundFilters, 'refunds')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                <input
                  v-model="refundFilters.search"
                  type="search"
                  class="field"
                  placeholder="Order ref, customer, transfer ref"
                  aria-label="Search refunds"
                />
                <input
                  v-model="refundFilters.phone"
                  type="tel"
                  class="field"
                  placeholder="Recipient number"
                  aria-label="Filter refunds by recipient number"
                />
                <select v-model="refundFilters.status" class="field" aria-label="Filter refunds by status">
                  <option value="all">All statuses</option>
                  <option value="queued">Queued</option>
                  <option value="processing">Processing</option>
                  <option value="success">Refunded</option>
                  <option value="failed">Failed</option>
                  <option value="manual">Needs attention</option>
                </select>
                <select v-model="refundFilters.method" class="field" aria-label="Filter refunds by method">
                  <option value="all">All methods</option>
                  <option value="paystack_transfer">Direct MoMo</option>
                  <option value="wallet">Wallet</option>
                </select>
                <select v-model="refundFilters.network" class="field" aria-label="Filter refunds by network">
                  <option value="all">All networks</option>
                  <option v-for="network in ORDERS_NETWORK_OPTIONS" :key="network" :value="network">
                    {{ network === 'afa' ? 'AFA' : (NETWORK_LABELS[network] ?? network.toUpperCase()) }}
                  </option>
                </select>
                <input v-model="refundFilters.from" type="date" class="field" aria-label="Refunds from date" />
                <input v-model="refundFilters.to" type="date" class="field" aria-label="Refunds to date" />
              </div>
            </AdminFilterPanel>

            <div v-if="!data.refunds || data.refunds.length === 0" class="dash-card p-8 text-center text-sm text-mist-300">
              No refunds match these filters.
            </div>

            <ul v-else class="space-y-3">
              <li
                v-for="refund in data.refunds"
                :key="refund.order_ref"
                class="dash-card p-4 sm:p-5"
              >
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <p class="num font-display text-lg font-bold text-sun-400">{{ refund.order_ref }}</p>
                      <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="refundStatusInfo(refund.status).pillClass">
                        {{ refundStatusInfo(refund.status).label }}
                      </span>
                      <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="refundMethodClass(refund)">
                        {{ refund.method === 'wallet' ? 'Wallet · automatic' : 'Direct MoMo' }}
                      </span>
                    </div>
                    <p class="mt-1 text-sm text-mist-300">
                      {{ refund.customer_name }} · {{ refund.phone }} · {{ refund.network.toUpperCase() }} {{ refund.bundle_size }}
                    </p>
                    <p class="mt-0.5 text-xs text-mist-500">
                      Order {{ refund.order_status }} · refund state {{ refund.order_refund_state }}
                    </p>
                  </div>
                  <p class="num font-display text-lg font-bold text-white">GHS {{ ghs(refund.amount_pesewas) }}</p>
                </div>

                <dl class="mt-4 grid gap-2 rounded-2xl border border-dash-700/70 bg-dash-850/40 p-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt class="text-mist-500 uppercase">Refund reference</dt>
                    <dd class="num mt-0.5 break-all text-mist-200">{{ refund.reference || '—' }}</dd>
                  </div>
                  <div>
                    <dt class="text-mist-500 uppercase">Paystack status</dt>
                    <dd class="mt-0.5 text-mist-200">{{ refund.gateway_status || '—' }}</dd>
                  </div>
                  <div>
                    <dt class="text-mist-500 uppercase">Transfer code</dt>
                    <dd class="num mt-0.5 break-all text-mist-200">{{ refund.transfer_code || '—' }}</dd>
                  </div>
                  <div>
                    <dt class="text-mist-500 uppercase">Attempts</dt>
                    <dd class="num mt-0.5 text-mist-200">{{ refund.attempts }}</dd>
                  </div>
                </dl>

                <p v-if="refund.gateway_response" class="mt-3 rounded-xl border border-dash-700 bg-dash-950/40 px-3 py-2 text-xs text-mist-300">
                  Paystack: {{ refund.gateway_response }}
                </p>
                <p v-if="refund.failure_reason" class="mt-2 rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">
                  {{ refund.failure_reason }}
                </p>

                <div class="mt-4 flex flex-wrap items-center gap-2">
                  <template v-if="refund.method === 'wallet'">
                    <button
                      type="button"
                      disabled
                      class="cursor-not-allowed rounded-lg border border-dash-700 px-3 py-1.5 text-xs font-semibold text-mist-500 opacity-50"
                      title="Wallet refunds are processed automatically"
                    >
                      Automatic wallet refund
                    </button>
                    <span class="text-xs text-mist-400">Wallet refunds are credited automatically and cannot be sent manually.</span>
                  </template>

                  <template v-else>
                    <button
                      v-if="refund.can_initiate"
                      type="button"
                      class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                      :disabled="Boolean(refundActionLoading)"
                      @click="initiateRefund(refund)"
                    >
                      {{
                        refundActionLoading === `${refund.order_ref}:initiate`
                          ? 'Starting transfer…'
                          : refund.status === 'failed' || refund.status === 'manual'
                            ? 'Retry refund transfer'
                            : 'Initiate refund'
                      }}
                    </button>
                    <button
                      v-if="refund.reference"
                      type="button"
                      class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
                      :disabled="Boolean(refundActionLoading)"
                      @click="verifyRefund(refund)"
                    >
                      {{ refundActionLoading === `${refund.order_ref}:verify` ? 'Checking Paystack…' : 'Check Paystack status' }}
                    </button>
                    <span v-if="refund.status === 'queued'" class="text-xs text-mist-400">
                      Waiting for an admin to start the transfer.
                    </span>
                    <span v-else-if="refund.status === 'processing'" class="text-xs text-mist-400">
                      Transfer submitted; status is refreshed from Paystack.
                    </span>
                  </template>
                </div>
              </li>
            </ul>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading refunds…</p>
              <p v-else class="text-xs text-mist-400">
                Showing {{ data.refunds.length }} of {{ pagination.refunds ? pagination.refunds.total : data.refunds.length }} refunds
              </p>
            </div>
            <PaginationControls
              v-if="pagination.refunds"
              :meta="pagination.refunds"
              @change="(page) => goToPage('refunds', page)"
            />
          </div>

          <div v-else-if="activeTab === 'stores'" class="mt-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Agents</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.agents_total || 0 }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Active stores</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.active_stores || 0 }} / {{ data.stats.stores_total || 0 }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Store orders</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ data.stats.store_orders || 0 }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Open withdrawals</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">
                  {{ (data.stats.pending_withdrawals || 0) + (data.stats.processing_withdrawals || 0) }}
                </p>
                <p class="num mt-1 text-xs text-mist-400">{{ data.stats.failed_withdrawals || 0 }} failed</p>
              </div>
            </div>

            <section class="dash-card p-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-sun-400">Agent registration</p>
                  <h2 class="mt-1 font-display text-lg font-bold text-white">Free or paid agent accounts</h2>
                  <p class="mt-1 max-w-2xl text-sm text-mist-300">
                    This sets what new agents and customer upgrades see. Free accounts open at once. Paid accounts complete a one-time Mobile Money payment through Paystack before the agent account is active. You can also switch the seller popup on the guest and auth pages on or off.
                  </p>
                </div>
                <span
                  class="inline-flex rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap"
                  :class="agentRegistration.free ? 'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40' : 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40'"
                >
                  {{ agentRegistration.free ? 'Free to join' : `Paid · GHS ${Number(agentRegistration.price || 0).toFixed(2)}` }}
                </span>
              </div>

              <div class="mt-4 flex flex-wrap items-end gap-4">
                <div class="grid grid-cols-2 gap-2 rounded-2xl border border-dash-700 bg-dash-950/50 p-1.5" role="group" aria-label="Agent registration pricing">
                  <button
                    type="button"
                    class="rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150"
                    :class="agentRegistration.free ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:text-white'"
                    :aria-pressed="agentRegistration.free"
                    @click="selectAgentRegistrationMode(true)"
                  >
                    Free
                  </button>
                  <button
                    type="button"
                    class="rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150"
                    :class="!agentRegistration.free ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:text-white'"
                    :aria-pressed="!agentRegistration.free"
                    @click="selectAgentRegistrationMode(false)"
                  >
                    Paid
                  </button>
                </div>

                <div v-if="!agentRegistration.free" class="w-full sm:w-52">
                  <label for="agent-registration-price" class="block text-xs font-medium text-mist-300">Price (GHS)</label>
                  <input
                    id="agent-registration-price"
                    v-model="agentRegistration.price"
                    type="number"
                    min="1"
                    max="100000"
                    step="0.01"
                    inputmode="decimal"
                    class="field num mt-1.5"
                    placeholder="e.g. 20.00"
                  />
                </div>

                <div>
                  <span class="block text-xs font-medium text-mist-300">Seller popup</span>
                  <div class="mt-1.5 flex rounded-2xl border border-dash-700 bg-dash-950/50 p-1.5" role="group" aria-label="Seller popup visibility">
                    <button
                      type="button"
                      class="rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150"
                      :class="agentRegistration.popup_enabled ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:text-white'"
                      :aria-pressed="agentRegistration.popup_enabled"
                      @click="agentRegistration.popup_enabled = true"
                    >
                      On
                    </button>
                    <button
                      type="button"
                      class="rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150"
                      :class="!agentRegistration.popup_enabled ? 'bg-sun-400 text-ink-950' : 'text-mist-300 hover:text-white'"
                      :aria-pressed="!agentRegistration.popup_enabled"
                      @click="agentRegistration.popup_enabled = false"
                    >
                      Off
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  class="rounded-xl bg-sun-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                  :disabled="agentRegistrationSaving"
                  @click="saveAgentRegistration"
                >
                  {{ agentRegistrationSaving ? 'Saving…' : 'Save settings' }}
                </button>
              </div>
            </section>

            <AdminFilterPanel
              title="Filter stores"
              description="Combine store or agent search, store status and created date."
              :active-count="countActiveFilters(storeFilters)"
              @apply="applyTabFilters('stores')"
              @reset="resetTabFilters('stores', storeFilters, 'stores')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  v-model="storeFilters.search"
                  type="search"
                  class="field"
                  placeholder="Store name, slug, agent name, email or phone"
                  aria-label="Search stores"
                />
                <select v-model="storeFilters.status" class="field" aria-label="Filter stores by status">
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
                <input v-model="storeFilters.from" type="date" class="field" aria-label="Stores created from date" />
                <input v-model="storeFilters.to" type="date" class="field" aria-label="Stores created to date" />
              </div>
            </AdminFilterPanel>

            <section class="dash-card overflow-x-auto">
              <div class="border-b border-dash-700/70 px-5 py-4">
                <h2 class="font-display text-lg font-bold text-white">Stores</h2>
                <p class="mt-1 text-sm text-mist-400">Suspend a store to hide it from customers. Agent store links open on the public site.</p>
              </div>
              <table class="w-full min-w-[1100px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">Store</th>
                    <th class="px-4 py-3 font-semibold">Agent</th>
                    <th class="px-4 py-3 font-semibold">Bundles</th>
                    <th class="px-4 py-3 font-semibold">Orders</th>
                    <th class="px-4 py-3 font-semibold">Revenue</th>
                    <th class="px-4 py-3 font-semibold">Profit</th>
                    <th class="px-4 py-3 font-semibold">Agent balance</th>
                    <th class="px-4 py-3 font-semibold">Status</th>
                    <th class="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/50">
                  <tr v-if="!listLoading && data.stores.length === 0">
                    <td colspan="9" class="px-4 py-10 text-center text-sm text-mist-400">No stores yet.</td>
                  </tr>
                  <tr v-for="store in data.stores" :key="store.id" class="transition-colors hover:bg-dash-850/40">
                    <td class="px-4 py-3">
                      <p class="font-semibold text-white">{{ store.name }}</p>
                      <a :href="store.url" target="_blank" rel="noopener" class="text-xs text-sun-400 hover:text-sun-300">/store/{{ store.slug }}</a>
                    </td>
                    <td class="px-4 py-3 text-xs text-mist-200">
                      <p class="text-sm font-medium text-mist-100">{{ store.agentName }}</p>
                      <p class="text-mist-400">{{ store.agentEmail }}</p>
                      <p class="num text-mist-500">{{ store.agentPhone }}</p>
                    </td>
                    <td class="num px-4 py-3 text-mist-200">{{ store.bundlesTotal }}</td>
                    <td class="num px-4 py-3 text-mist-200">{{ store.ordersTotal }}</td>
                    <td class="num px-4 py-3 text-mist-200">GHS {{ ghs(store.revenuePesewas) }}</td>
                    <td class="num px-4 py-3 text-mint-400">GHS {{ ghs(store.profitPesewas) }}</td>
                    <td class="num px-4 py-3" :class="store.agentBalancePesewas < 0 ? 'text-red-300' : 'text-mist-200'">
                      GHS {{ ghs(store.agentBalancePesewas) }}
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
                        :class="{
                          'bg-mint-400/15 text-mint-400 ring-1 ring-mint-400/40': store.status === 'active',
                          'bg-dash-800 text-mist-300 ring-1 ring-dash-600': store.status === 'inactive',
                          'bg-red-400/15 text-red-300 ring-1 ring-red-400/40': store.status === 'suspended',
                        }"
                      >
                        {{ store.status }}
                      </span>
                      <p v-if="store.suspendedReason" class="mt-1 max-w-[160px] truncate text-xs text-red-300" :title="store.suspendedReason">{{ store.suspendedReason }}</p>
                    </td>
                    <td class="px-4 py-3">
                      <button
                        v-if="store.status === 'suspended'"
                        type="button"
                        class="rounded-lg border border-mint-400/40 px-3 py-1.5 text-xs font-semibold text-mint-400 hover:bg-mint-400/10 disabled:opacity-60"
                        :disabled="Boolean(storeActionLoading)"
                        @click="setStoreStatus(store, 'active')"
                      >
                        {{ storeActionLoading === `${store.id}:active` ? 'Restoring…' : 'Restore' }}
                      </button>
                      <button
                        v-else
                        type="button"
                        class="rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-400/10 disabled:opacity-60"
                        :disabled="Boolean(storeActionLoading)"
                        @click="setStoreStatus(store, 'suspended')"
                      >
                        {{ storeActionLoading === `${store.id}:suspended` ? 'Suspending…' : 'Suspend' }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading stores…</p>
              <p v-else class="text-xs text-mist-400">
                Showing {{ data.stores.length }} of {{ pagination.stores ? pagination.stores.total : data.stores.length }} stores
              </p>
            </div>
            <PaginationControls
              v-if="pagination.stores"
              :meta="pagination.stores"
              @change="(page) => goToPage('stores', page)"
            />

            <AdminFilterPanel
              title="Filter agents"
              description="Combine agent search, account status and payout network."
              :active-count="countActiveFilters(agentFilters)"
              @apply="applyTabFilters('stores')"
              @reset="resetTabFilters('stores', agentFilters, 'agents')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  v-model="agentFilters.search"
                  type="search"
                  class="field"
                  placeholder="Agent name, email, phone, store or payout phone"
                  aria-label="Search agents"
                />
                <select v-model="agentFilters.status" class="field" aria-label="Filter agents by status">
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
                <select v-model="agentFilters.network" class="field" aria-label="Filter agents by payout network">
                  <option value="all">All payout networks</option>
                  <option value="mtn">MTN</option>
                  <option value="telecel">Telecel</option>
                  <option value="airtel">AirtelTigo</option>
                </select>
              </div>
            </AdminFilterPanel>

            <section class="dash-card overflow-x-auto">
              <div class="border-b border-dash-700/70 px-5 py-4">
                <h2 class="font-display text-lg font-bold text-white">Agents</h2>
                <p class="mt-1 text-sm text-mist-400">Payout profile each agent saved for withdrawals.</p>
              </div>
              <table class="w-full min-w-[1000px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">Agent</th>
                    <th class="px-4 py-3 font-semibold">Payout profile</th>
                    <th class="px-4 py-3 font-semibold">Store</th>
                    <th class="px-4 py-3 font-semibold">Orders</th>
                    <th class="px-4 py-3 font-semibold">Revenue</th>
                    <th class="px-4 py-3 font-semibold">Profit</th>
                    <th class="px-4 py-3 font-semibold">Balance</th>
                    <th class="px-4 py-3 font-semibold">Wallet</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/50">
                  <tr v-if="!listLoading && data.agents.length === 0">
                    <td colspan="8" class="px-4 py-10 text-center text-sm text-mist-400">No agents yet.</td>
                  </tr>
                  <tr v-for="agent in data.agents" :key="agent.id" class="transition-colors hover:bg-dash-850/40">
                    <td class="px-4 py-3 text-xs text-mist-200">
                      <p class="text-sm font-medium text-mist-100">{{ agent.name }}</p>
                      <p class="text-mist-400">{{ agent.email }}</p>
                      <p class="num text-mist-500">{{ agent.phone }}</p>
                    </td>
                    <td class="px-4 py-3 text-xs text-mist-200">
                      <template v-if="agent.payoutPhone">
                        <p class="font-medium text-mist-100">{{ agent.payoutName }}</p>
                        <p class="num">{{ agent.payoutPhone }} · {{ agent.payoutNetworkLabel }}</p>
                      </template>
                      <span v-else class="text-mist-500">Not set</span>
                    </td>
                    <td class="px-4 py-3 text-xs">
                      <template v-if="agent.store">
                        <p class="text-mist-200">{{ agent.store.name }}</p>
                        <p class="text-mist-500">{{ agent.store.status }}</p>
                      </template>
                      <span v-else class="text-mist-500">No store</span>
                    </td>
                    <td class="num px-4 py-3 text-mist-200">{{ agent.ordersTotal }}</td>
                    <td class="num px-4 py-3 text-mist-200">GHS {{ ghs(agent.revenuePesewas) }}</td>
                    <td class="num px-4 py-3 text-mint-400">GHS {{ ghs(agent.profitPesewas) }}</td>
                    <td class="num px-4 py-3" :class="agent.balancePesewas < 0 ? 'text-red-300' : 'text-mist-200'">GHS {{ ghs(agent.balancePesewas) }}</td>
                    <td class="px-4 py-3">
                      <button
                        type="button"
                        class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-dash-800"
                        @click="openWalletModal('agent', agent)"
                      >
                        Credit / debit
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          <div v-else-if="activeTab === 'withdrawals'" class="mt-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Pending</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ withdrawalCounts.pending || 0 }}</p>
                <p class="num mt-1 text-xs text-mist-400">GHS {{ ghs(withdrawalAmounts.pending) }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Processing</p>
                <p class="num mt-2 font-display text-2xl font-bold text-sky-300">{{ withdrawalCounts.processing || 0 }}</p>
                <p class="num mt-1 text-xs text-mist-400">GHS {{ ghs(withdrawalAmounts.processing) }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Paid</p>
                <p class="num mt-2 font-display text-2xl font-bold text-mint-400">{{ withdrawalCounts.success || 0 }}</p>
                <p class="num mt-1 text-xs text-mist-400">GHS {{ ghs(withdrawalAmounts.success) }}</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400">Failed / rejected</p>
                <p class="num mt-2 font-display text-2xl font-bold text-red-300">
                  {{ (withdrawalCounts.failed || 0) + (withdrawalCounts.rejected || 0) }}
                </p>
                <p class="num mt-1 text-xs text-mist-400">Check failure reasons before retry</p>
              </div>
            </div>

            <section class="dash-card p-5">
              <h2 class="font-display text-lg font-bold text-white">Agent withdrawals</h2>
              <p class="mt-1 text-sm text-mist-300">
                Check the registered name and number against the agent before sending. Send transfer uses Paystack Transfer API. Verify asks Paystack for the real status. Reject returns held funds to the agent wallet.
              </p>
            </section>

            <AdminFilterPanel
              title="Filter withdrawals"
              description="Combine search, payout number, status, network and request date."
              :active-count="countActiveFilters(withdrawalFilters)"
              @apply="applyTabFilters('withdrawals')"
              @reset="resetTabFilters('withdrawals', withdrawalFilters, 'withdrawals')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                <input
                  v-model="withdrawalFilters.search"
                  type="search"
                  class="field"
                  placeholder="Request ref, agent, payout name or phone"
                  aria-label="Search withdrawals"
                />
                <input
                  v-model="withdrawalFilters.phone"
                  type="tel"
                  class="field"
                  placeholder="Payout number"
                  aria-label="Filter withdrawals by payout number"
                />
                <select v-model="withdrawalFilters.status" class="field" aria-label="Filter withdrawals by status">
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="success">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select v-model="withdrawalFilters.network" class="field" aria-label="Filter withdrawals by network">
                  <option value="all">All networks</option>
                  <option value="mtn">MTN</option>
                  <option value="telecel">Telecel</option>
                  <option value="airtel">AirtelTigo</option>
                </select>
                <input v-model="withdrawalFilters.from" type="date" class="field" aria-label="Withdrawals from date" />
                <input v-model="withdrawalFilters.to" type="date" class="field" aria-label="Withdrawals to date" />
              </div>
            </AdminFilterPanel>

            <div v-if="!data.withdrawals || data.withdrawals.length === 0" class="dash-card p-8 text-center text-sm text-mist-300">
              No withdrawals match these filters.
            </div>
            <div v-else class="space-y-3">
              <div class="dash-card overflow-x-auto">
                <table class="w-full min-w-[1180px] text-left text-sm">
                  <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                    <tr>
                      <th class="px-4 py-3 font-semibold">Reference</th>
                      <th class="px-4 py-3 font-semibold">Agent</th>
                      <th class="px-4 py-3 font-semibold">Amount</th>
                      <th class="px-4 py-3 font-semibold">Payout profile</th>
                      <th class="px-4 py-3 font-semibold">Status</th>
                      <th class="px-4 py-3 font-semibold">Paystack</th>
                      <th class="px-4 py-3 font-semibold">Requested</th>
                      <th class="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-dash-700/50">
                    <tr v-for="item in data.withdrawals" :key="item.id" class="transition-colors hover:bg-dash-850/40">
                      <td class="num px-4 py-3 font-semibold text-white">
                        {{ item.requestRef }}
                        <p class="text-xs font-normal text-mist-500">{{ formatDateTime(item.createdAt) }}</p>
                      </td>
                      <td class="px-4 py-3 text-xs text-mist-200">
                        <p class="text-sm font-medium text-mist-100">{{ item.agentName }}</p>
                        <p class="text-mist-400">{{ item.agentEmail }}</p>
                      </td>
                      <td class="num px-4 py-3 font-semibold text-mist-100">GHS {{ ghs(item.amountPesewas) }}</td>
                      <td class="px-4 py-3 text-xs text-mist-200">
                        <p class="font-medium text-mist-100">{{ item.payoutName }}</p>
                        <p class="num">{{ item.payoutPhone }}</p>
                        <p>{{ item.payoutNetworkLabel }} ({{ item.payoutProvider }})</p>
                      </td>
                      <td class="px-4 py-3">
                        <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap" :class="withdrawalStatusInfo(item.status).pillClass">
                          {{ withdrawalStatusInfo(item.status).label }}
                        </span>
                      </td>
                      <td class="px-4 py-3 text-xs text-mist-300">
                        <p>{{ item.gatewayStatus || '—' }}</p>
                        <p v-if="item.reference" class="num text-mist-500">{{ item.reference }}</p>
                        <p v-if="item.failureReason" class="max-w-[200px] truncate text-red-300" :title="item.failureReason">{{ item.failureReason }}</p>
                        <p v-if="item.attempts" class="text-mist-500">Attempts: {{ item.attempts }}</p>
                      </td>
                      <td class="px-4 py-3 text-xs text-mist-400">{{ formatDateTime(item.createdAt) }}</td>
                      <td class="px-4 py-3">
                        <div class="flex flex-wrap gap-2">
                          <button
                            v-if="item.canProcess"
                            type="button"
                            class="rounded-lg bg-sun-400 px-3 py-1.5 text-xs font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                            :disabled="Boolean(withdrawalActionLoading)"
                            @click="processWithdrawal(item)"
                          >
                            {{ withdrawalActionLoading === `${item.id}:process` ? 'Sending…' : item.status === 'failed' ? 'Retry transfer' : 'Send transfer' }}
                          </button>
                          <button
                            v-if="item.canVerify"
                            type="button"
                            class="rounded-lg border border-dash-600 px-3 py-1.5 text-xs font-semibold text-mist-200 transition hover:bg-dash-800 disabled:opacity-60"
                            :disabled="Boolean(withdrawalActionLoading)"
                            @click="verifyWithdrawal(item)"
                          >
                            {{ withdrawalActionLoading === `${item.id}:verify` ? 'Checking…' : 'Verify' }}
                          </button>
                          <button
                            v-if="item.canReject"
                            type="button"
                            class="rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-400/10 disabled:opacity-60"
                            :disabled="Boolean(withdrawalActionLoading)"
                            @click="rejectWithdrawal(item)"
                          >
                            {{ withdrawalActionLoading === `${item.id}:reject` ? 'Rejecting…' : 'Reject' }}
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-3">
                <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading withdrawals…</p>
                <p v-else class="text-xs text-mist-400">
                  Showing {{ data.withdrawals.length }} of {{ pagination.withdrawals ? pagination.withdrawals.total : data.withdrawals.length }} withdrawals
                </p>
              </div>
              <PaginationControls
                v-if="pagination.withdrawals"
                :meta="pagination.withdrawals"
                @change="(page) => goToPage('withdrawals', page)"
              />
            </div>
          </div>

          <div v-else-if="activeTab === 'packages'" class="mt-6 space-y-4">
            <AdminFilterPanel
              title="Filter provider packages"
              description="Combine search, network, category and sellable status."
              :active-count="countActiveFilters(packageFilters)"
              @apply="applyTabFilters('packages')"
              @reset="resetTabFilters('packages', packageFilters, 'packages')"
            >
              <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  v-model="packageFilters.search"
                  type="search"
                  class="field"
                  placeholder="Package name, network, size or ID"
                  aria-label="Search provider packages"
                />
                <select v-model="packageFilters.network" class="field" aria-label="Filter packages by network">
                  <option value="all">All networks</option>
                  <option v-for="code in packageNetworkOptions" :key="code" :value="code">{{ code }}</option>
                </select>
                <select v-model="packageFilters.category" class="field" aria-label="Filter packages by category">
                  <option value="all">All categories</option>
                  <option value="normal">Normal</option>
                  <option value="express">Express</option>
                </select>
                <select v-model="packageFilters.sellable" class="field" aria-label="Filter packages by sellable status">
                  <option value="all">All sellable statuses</option>
                  <option value="yes">Sellable</option>
                  <option value="no">Not sellable</option>
                </select>
              </div>
            </AdminFilterPanel>

            <div class="dash-card overflow-x-auto">
              <table class="w-full min-w-[700px] text-left text-sm">
                <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] uppercase tracking-wider text-mist-400">
                  <tr>
                    <th class="px-4 py-3 font-semibold">ID</th>
                    <th class="px-4 py-3 font-semibold">Network</th>
                    <th class="px-4 py-3 font-semibold">Category</th>
                    <th class="px-4 py-3 font-semibold">Package</th>
                    <th class="px-4 py-3 font-semibold">Cost</th>
                    <th class="px-4 py-3 font-semibold">Sellable</th>
                    <th class="px-4 py-3 font-semibold">Updated</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dash-700/50">
                  <tr v-if="!listLoading && data.packages.length === 0">
                    <td colspan="7" class="px-4 py-10 text-center text-sm text-mist-400">No provider packages yet.</td>
                  </tr>
                  <tr
                    v-for="pkg in data.packages"
                    :key="pkg.id"
                    class="transition-colors hover:bg-dash-850/40"
                    :class="pkg.category === 'express' ? 'bg-[#ff7a00]/10 hover:bg-[#ff7a00]/15' : ''"
                  >
                    <td class="num px-4 py-3 text-mist-200">#{{ pkg.id }}</td>
                    <td class="px-4 py-3 text-mist-200">{{ pkg.network_code }}</td>
                    <td class="px-4 py-3">
                      <span v-if="pkg.category === 'express'" class="rounded-full bg-[#ff7a00] px-2 py-0.5 text-[10px] font-black text-ink-950 uppercase">Express</span>
                      <span v-else class="text-xs text-mist-400">Normal</span>
                    </td>
                    <td class="px-4 py-3 text-white">{{ pkg.name }} <span class="text-xs text-mist-400">({{ pkg.size_label }})</span></td>
                    <td class="num px-4 py-3 text-mist-200">GHS {{ ghs(pkg.price_minor) }}</td>
                    <td class="px-4 py-3" :class="pkg.sellable ? 'text-mint-400' : 'text-red-300'">{{ pkg.sellable ? 'Yes' : 'No' }}</td>
                    <td class="px-4 py-3 text-xs text-mist-400">{{ pkg.synced_at }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <p v-if="listLoading" class="text-xs text-mist-400" role="status">Loading packages…</p>
              <p v-else class="text-xs text-mist-400">
                Showing {{ data.packages.length }} of {{ pagination.packages ? pagination.packages.total : data.packages.length }} packages
              </p>
            </div>
            <PaginationControls
              v-if="pagination.packages"
              :meta="pagination.packages"
              @change="(page) => goToPage('packages', page)"
            />
          </div>

          <div v-else-if="activeTab === 'promo'" class="mt-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Active codes</p>
                <p class="num mt-2 font-display text-2xl font-bold text-mint-400">{{ promoCounts.active }}</p>
                <p class="mt-1 text-xs text-mist-400">Ready for users to redeem</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Redeemed</p>
                <p class="num mt-2 font-display text-2xl font-bold text-sky-300">{{ promoCounts.redeemed }}</p>
                <p class="mt-1 text-xs text-mist-400">Won by a user</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Expired</p>
                <p class="num mt-2 font-display text-2xl font-bold text-white">{{ promoCounts.expired }}</p>
                <p class="mt-1 text-xs text-mist-400">No winner before expiry</p>
              </div>
              <div class="dash-card p-5">
                <p class="text-[11px] font-semibold tracking-[0.16em] text-mist-400 uppercase">Cancelled</p>
                <p class="num mt-2 font-display text-2xl font-bold text-red-300">{{ promoCounts.cancelled }}</p>
                <p class="mt-1 text-xs text-mist-400">Stopped by admin</p>
              </div>
            </div>

            <section class="dash-card p-5">
              <h2 class="font-display text-lg font-bold text-white">Generate promo code</h2>
              <p class="mt-1 text-sm text-mist-300">
                Create one code any time. Codes drop at 7:00 PM on the days set in the drop schedule. For a real code, only the first qualified user who redeems it wins. One code has one use in total.
              </p>
              <p class="mt-2 text-xs text-mist-400">
                Users need at least 3 paid account orders today (from 12:00 AM UTC) to qualify. Promo orders do not count.
              </p>

              <form class="mt-4 grid gap-3 sm:grid-cols-3" @submit.prevent="createPromoCode">
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Network</span>
                  <select v-model="promoForm.network" class="field" aria-label="Reward network">
                    <option v-for="option in promoNetworkOptions" :key="option.value" :value="option.value">
                      {{ option.label }}
                    </option>
                  </select>
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Bundle size</span>
                  <select v-model="promoForm.bundleSize" class="field" aria-label="Reward bundle size" :disabled="promoSizeChoices.length === 0">
                    <option v-if="promoSizeChoices.length === 0" value="">No bundle available</option>
                    <option v-for="size in promoSizeChoices" :key="size" :value="size">{{ size }}</option>
                  </select>
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Expires</span>
                  <input v-model="promoForm.expiresAt" type="datetime-local" class="field" aria-label="Promo expiry" />
                </label>
                <div class="sm:col-span-3">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Code type</span>
                  <div class="grid gap-2 sm:grid-cols-2">
                    <label
                      class="flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors duration-150"
                      :class="promoForm.kind === 'real' ? 'border-mint-400/60 bg-mint-400/10' : 'border-dash-700 bg-dash-900/60 hover:bg-dash-850'"
                    >
                      <input v-model="promoForm.kind" type="radio" value="real" class="mt-1 accent-emerald-400" />
                      <span>
                        <span class="block text-sm font-bold text-white">Real code</span>
                        <span class="mt-0.5 block text-xs text-mist-300">One qualified user can redeem it and wins free data.</span>
                      </span>
                    </label>
                    <label
                      class="flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors duration-150"
                      :class="promoForm.kind === 'fake' ? 'border-sun-400/70 bg-sun-400/10' : 'border-dash-700 bg-dash-900/60 hover:bg-dash-850'"
                    >
                      <input v-model="promoForm.kind" type="radio" value="fake" class="mt-1 accent-amber-400" />
                      <span>
                        <span class="block text-sm font-bold text-white">Fake code</span>
                        <span class="mt-0.5 block text-xs text-mist-300">No one can redeem it. It still shows as live, and qualified users can try.</span>
                      </span>
                    </label>
                  </div>
                </div>
                <div class="sm:col-span-3">
                  <button
                    type="submit"
                    class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
                    :disabled="promoSaving || promoSizeChoices.length === 0"
                  >
                    <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    {{ promoSaving ? 'Generating…' : 'Generate promo code' }}
                  </button>
                </div>
              </form>

              <div
                v-if="latestPromoCode"
                class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sun-400/40 bg-sun-400/10 px-4 py-3"
              >
                <div class="min-w-0">
                  <p class="text-[10px] font-semibold tracking-[0.16em] text-sun-300 uppercase">
                    New code for the channel
                    <span
                      v-if="latestPromoCode.fake"
                      class="ml-1 rounded-full bg-sun-400/20 px-2 py-0.5 text-[10px] text-sun-200 normal-case"
                    >Fake</span>
                  </p>
                  <p class="mt-1 font-display text-xl font-bold tracking-wider text-white">{{ latestPromoCode.code }}</p>
                  <p class="mt-1 text-xs text-mist-300">
                    {{ latestPromoCode.reward_label }} · expires {{ formatDateTime(latestPromoCode.expires_at) }}
                  </p>
                </div>
                <button
                  type="button"
                  class="inline-flex shrink-0 items-center gap-2 rounded-xl border border-sun-400/50 bg-sun-400/15 px-4 py-2.5 text-xs font-bold text-sun-200 transition-colors duration-150 hover:bg-sun-400/25"
                  @click="copyPromoCode(latestPromoCode.code)"
                >
                  {{ copiedPromoCode === latestPromoCode.code ? 'Copied' : 'Copy code' }}
                </button>
              </div>
            </section>

            <section class="dash-card p-5">
              <h2 class="font-display text-lg font-bold text-white">Drop schedule</h2>
              <p class="mt-1 text-sm text-mist-300">
                Choose how many days codes drop each week at 7:00 PM. These days show on the user banner.
              </p>
              <div class="mt-4 grid gap-3 sm:grid-cols-2">
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Days per week</span>
                  <select
                    v-model.number="promoSchedule.daysPerWeek"
                    class="field"
                    aria-label="Drop days per week"
                    @change="changePromoScheduleCount"
                  >
                    <option v-for="count in [1, 2, 3, 4, 5, 6, 7]" :key="count" :value="count">
                      {{ count }} {{ count === 1 ? 'day' : 'days' }}
                    </option>
                  </select>
                </label>
                <div class="block">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Drop days</span>
                  <div v-if="promoScheduleAllDays" class="flex h-[42px] items-center rounded-xl border border-dash-700 bg-dash-900/60 px-3 text-sm text-mist-200">
                    Every day at 7:00 PM
                  </div>
                  <div v-else class="flex flex-wrap gap-1.5">
                    <button
                      v-for="day in PROMO_WEEKDAYS"
                      :key="day.value"
                      type="button"
                      class="rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45"
                      :class="promoScheduleOrdered.includes(day.value) ? 'border-sun-400 bg-sun-400 font-bold text-ink-950' : 'border-dash-700 bg-dash-900 text-mist-200 hover:bg-dash-850'"
                      :disabled="!promoScheduleOrdered.includes(day.value) && promoScheduleOrdered.length >= promoScheduleCount"
                      @click="togglePromoScheduleDay(day.value)"
                    >
                      {{ day.short }}
                    </button>
                  </div>
                </div>
              </div>
              <p class="mt-2 text-xs text-mist-400">
                {{
                  promoScheduleAllDays
                    ? 'Codes drop every day.'
                    : promoScheduleValid
                      ? `Selected ${promoScheduleOrdered.length} of ${promoScheduleCount} days.`
                      : `Pick ${promoScheduleCount - promoScheduleOrdered.length} more ${promoScheduleCount - promoScheduleOrdered.length === 1 ? 'day' : 'days'}.`
                }}
              </p>
              <div class="mt-4">
                <button
                  type="button"
                  class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
                  :disabled="promoScheduleSaving || !promoScheduleValid"
                  @click="savePromoSchedule"
                >
                  {{ promoScheduleSaving ? 'Saving…' : 'Save drop schedule' }}
                </button>
              </div>
            </section>

            <section class="dash-card p-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="font-display text-lg font-bold text-white">Promo codes</h2>
                  <p class="mt-1 text-sm text-mist-300">Track code status, the winner, and the free order.</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="filter in [
                      { value: 'all', label: 'All' },
                      { value: 'active', label: 'Active' },
                      { value: 'redeemed', label: 'Redeemed' },
                      { value: 'expired', label: 'Expired' },
                      { value: 'cancelled', label: 'Cancelled' },
                    ]"
                    :key="filter.value"
                    type="button"
                    class="rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150"
                    :class="promoStatusFilter === filter.value ? 'bg-sun-400 font-bold text-ink-950' : 'border border-dash-700 bg-dash-900 text-mist-200 hover:bg-dash-800'"
                    @click="promoStatusFilter = filter.value"
                  >
                    {{ filter.label }}
                  </button>
                </div>
              </div>

              <div v-if="listLoading" class="mt-4 rounded-xl border border-dash-700 bg-dash-900/60 p-6 text-center text-sm text-mist-300">
                Loading promo codes…
              </div>
              <div v-else-if="filteredPromoCodes.length === 0" class="mt-4 rounded-xl border border-dash-700 bg-dash-900/60 p-6 text-center text-sm text-mist-300">
                No promo codes match this filter.
              </div>
              <div v-else class="mt-4 overflow-x-auto rounded-xl border border-dash-700/70">
                <table class="w-full min-w-[1120px] text-left text-sm">
                  <thead class="border-b border-dash-700/70 bg-dash-950/40 text-[11px] tracking-wider text-mist-400 uppercase">
                    <tr>
                      <th class="px-4 py-3 font-semibold">Code</th>
                      <th class="px-4 py-3 font-semibold">Reward</th>
                      <th class="px-4 py-3 font-semibold">Expires</th>
                      <th class="px-4 py-3 font-semibold">Status</th>
                      <th class="px-4 py-3 font-semibold">Winner</th>
                      <th class="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-dash-700/50">
                    <tr v-for="promo in filteredPromoCodes" :key="promo.id" class="transition-colors hover:bg-dash-850/40">
                      <td class="px-4 py-3">
                        <div class="flex items-center gap-2">
                          <span class="num font-display font-bold tracking-wider text-white">{{ promo.code }}</span>
                          <button
                            type="button"
                            class="rounded-lg border border-dash-700 px-2 py-1 text-[10px] font-semibold text-mist-300 transition-colors duration-150 hover:border-sun-400/60 hover:text-sun-200"
                            @click="copyPromoCode(promo.code)"
                          >
                            {{ copiedPromoCode === promo.code ? 'Copied' : 'Copy' }}
                          </button>
                        </div>
                        <p class="mt-1 flex items-center gap-2 text-xs text-mist-500">
                          <span
                            class="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            :class="promo.kind === 'fake' ? 'bg-sun-400/15 text-sun-300 ring-1 ring-sun-400/40' : 'bg-mint-400/10 text-mint-400 ring-1 ring-mint-400/30'"
                          >{{ promo.kind === 'fake' ? 'Fake' : 'Real' }}</span>
                          <span>Created {{ formatDateTime(promo.created_at) }}</span>
                        </p>
                      </td>
                      <td class="px-4 py-3 text-mist-200">
                        <p class="font-semibold text-white">{{ promo.reward_label }}</p>
                        <p class="mt-0.5 text-xs text-mist-400">{{ promo.network_label }} · {{ promo.bundle_size }} · needs {{ promo.min_orders }} orders today</p>
                      </td>
                      <td class="num px-4 py-3 text-mist-200">{{ formatDateTime(promo.expires_at) }}</td>
                      <td class="px-4 py-3">
                        <span
                          class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                          :class="promoStatusInfo(promo.status).pillClass"
                        >
                          {{ promoStatusInfo(promo.status).label }}
                        </span>
                      </td>
                      <td class="px-4 py-3 text-mist-200">
                        <template v-if="promo.redeemed">
                          <p class="font-semibold text-white">{{ promo.redeemed.name || 'User' }}</p>
                          <p class="text-xs text-mist-300">{{ promo.redeemed.email }}</p>
                          <p class="num mt-0.5 text-xs text-mist-400">{{ promo.redeemed.recipient_phone }} · {{ promo.redeemed.network_label }}</p>
                          <p class="mt-0.5 text-xs text-mist-400">
                            {{ promo.redeemed.order_ref }} · {{ promo.redeemed.order_status }}
                            <template v-if="promo.redeemed.delivered_at"> · delivered {{ formatDateTime(promo.redeemed.delivered_at) }}</template>
                          </p>
                          <p class="mt-0.5 text-xs text-mist-500">Redeemed {{ formatDateTime(promo.redeemed.at) }}</p>
                        </template>
                        <span v-else class="text-mist-500">—</span>
                      </td>
                      <td class="px-4 py-3">
                        <button
                          v-if="promo.status === 'active'"
                          type="button"
                          class="rounded-xl border border-red-400/50 bg-red-400/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors duration-150 hover:bg-red-400/20 disabled:opacity-60"
                          :disabled="promoActionLoading === String(promo.id)"
                          @click="cancelPromoCode(promo)"
                        >
                          {{ promoActionLoading === String(promo.id) ? 'Cancelling…' : 'Cancel' }}
                        </button>
                        <span v-else class="text-mist-500">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div v-else-if="activeTab === 'notifications'" class="mt-6 space-y-4">
            <section class="dash-card p-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="font-display text-lg font-bold text-white">
                    {{ editingNotificationId ? 'Edit notification' : 'Create notification' }}
                  </h2>
                  <p class="mt-1 max-w-3xl text-sm text-mist-300">
                    Shows as a banner on the guest page and dashboards. A permanent banner stays until you pause or delete it. If a user hides it, it shows again after the page reloads. A timed banner stops at the time you set.
                  </p>
                </div>
                <button
                  v-if="editingNotificationId"
                  type="button"
                  class="rounded-xl border border-dash-700 px-4 py-2 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-dash-800"
                  @click="resetNotificationForm"
                >
                  Cancel edit
                </button>
              </div>

              <form class="mt-4 grid gap-3" @submit.prevent="saveNotification">
                <div class="grid gap-3 sm:grid-cols-2">
                  <label class="block">
                    <span class="mb-1.5 block text-xs font-semibold text-mist-300">Title (optional)</span>
                    <input
                      v-model="notificationForm.title"
                      type="text"
                      maxlength="120"
                      class="field"
                      placeholder="For example: Weekend offer"
                    />
                  </label>
                  <label class="block">
                    <span class="mb-1.5 block text-xs font-semibold text-mist-300">Style</span>
                    <select v-model="notificationForm.tone" class="field" aria-label="Notification style">
                      <option v-for="tone in NOTIFICATION_TONES" :key="tone.value" :value="tone.value">
                        {{ tone.label }}
                      </option>
                    </select>
                  </label>
                </div>

                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">Message</span>
                  <textarea
                    v-model="notificationForm.message"
                    rows="3"
                    maxlength="500"
                    class="field resize-y"
                    placeholder="Write the message users will see."
                    required
                  ></textarea>
                </label>

                <div class="grid gap-3 sm:grid-cols-2">
                  <label
                    class="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors duration-150"
                    :class="notificationForm.permanent ? 'border-sun-400 bg-sun-400/10' : 'border-dash-700 bg-dash-900/50 hover:bg-dash-850'"
                  >
                    <input v-model="notificationForm.permanent" type="radio" :value="true" class="mt-1 accent-[#ffd12e]" />
                    <span>
                      <span class="block text-sm font-semibold text-white">Permanent</span>
                      <span class="mt-0.5 block text-xs text-mist-400">No end time. Stays live until you pause or delete it.</span>
                    </span>
                  </label>
                  <label
                    class="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors duration-150"
                    :class="!notificationForm.permanent ? 'border-sun-400 bg-sun-400/10' : 'border-dash-700 bg-dash-900/50 hover:bg-dash-850'"
                  >
                    <input v-model="notificationForm.permanent" type="radio" :value="false" class="mt-1 accent-[#ffd12e]" />
                    <span>
                      <span class="block text-sm font-semibold text-white">Set end time</span>
                      <span class="mt-0.5 block text-xs text-mist-400">Shows until the time you choose, then hides itself.</span>
                    </span>
                  </label>
                </div>

                <label v-if="!notificationForm.permanent" class="block sm:max-w-sm">
                  <span class="mb-1.5 block text-xs font-semibold text-mist-300">End date and time</span>
                  <input
                    v-model="notificationForm.expiresAt"
                    type="datetime-local"
                    class="field"
                    aria-label="Notification end date and time"
                  />
                </label>

                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    class="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-5 py-3 text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300 disabled:opacity-60"
                    :disabled="notificationSaving"
                  >
                    {{ notificationSaving ? 'Saving…' : editingNotificationId ? 'Save changes' : 'Create notification' }}
                  </button>
                  <button
                    v-if="editingNotificationId"
                    type="button"
                    class="rounded-xl border border-dash-700 px-4 py-3 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:bg-dash-800"
                    @click="resetNotificationForm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>

            <section class="dash-card p-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="font-display text-lg font-bold text-white">Notifications</h2>
                <span class="text-xs text-mist-400">{{ notifications.length }} total</span>
              </div>

              <div v-if="listLoading && notifications.length === 0" class="mt-4 rounded-xl border border-dash-700 bg-dash-900/60 p-6 text-center text-sm text-mist-300">
                Loading notifications…
              </div>
              <div v-else-if="notifications.length === 0" class="mt-4 rounded-xl border border-dash-700 bg-dash-900/60 p-6 text-center text-sm text-mist-300">
                No notifications yet. Create one above.
              </div>
              <div v-else class="mt-4 space-y-3">
                <article
                  v-for="item in notifications"
                  :key="item.id"
                  class="rounded-xl border border-dash-700 bg-dash-900/60 p-4"
                >
                  <div class="flex flex-wrap items-start justify-between gap-3">
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase" :class="notificationToneClass(item.tone)">
                          {{ notificationToneLabel(item.tone) }}
                        </span>
                        <span class="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase" :class="notificationStatusClass(item.status)">
                          {{ item.status }}
                        </span>
                        <span class="text-[11px] text-mist-400">
                          {{ item.permanent ? 'Permanent' : `Ends ${formatDateTime(item.expires_at)}` }}
                        </span>
                      </div>
                      <h3 v-if="item.title" class="mt-2 font-display text-base font-bold text-white">{{ item.title }}</h3>
                      <p class="mt-1 text-sm whitespace-pre-line text-mist-200">{{ item.message }}</p>
                    </div>
                    <div class="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        class="rounded-lg border border-dash-700 px-3 py-1.5 text-xs font-semibold text-mist-200 transition-colors duration-150 hover:bg-dash-800 disabled:opacity-50"
                        :disabled="notificationActionLoading === String(item.id)"
                        @click="startEditNotification(item)"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        class="rounded-lg border border-dash-700 px-3 py-1.5 text-xs font-semibold text-mist-200 transition-colors duration-150 hover:bg-dash-800 disabled:opacity-50"
                        :disabled="notificationActionLoading === String(item.id)"
                        @click="toggleNotification(item)"
                      >
                        {{ item.is_active ? 'Pause' : 'Resume' }}
                      </button>
                      <button
                        type="button"
                        class="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors duration-150 hover:bg-red-400/10 disabled:opacity-50"
                        :disabled="notificationActionLoading === String(item.id)"
                        @click="deleteNotification(item)"
                      >
                        {{ notificationActionLoading === String(item.id) ? 'Working…' : 'Delete' }}
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            </section>
          </div>

          <div v-else-if="activeTab === 'profile'" class="mt-6">
            <ProfileView />
          </div>
        </template>
      </main>
    </div>

    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="mobileMenuOpen" class="fixed inset-0 z-50 lg:hidden">
          <div class="absolute inset-0 bg-[#0b1a30]/70 backdrop-blur-sm" @click="mobileMenuOpen = false"></div>
          <aside
            id="admin-sidebar"
            class="absolute top-0 right-0 flex h-full w-[300px] max-w-[86vw] flex-col border-l border-dash-700/70 bg-dash-900 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
          >
            <div class="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
              <h2 class="font-display text-xl font-bold text-white">Menu</h2>
              <button
                type="button"
                class="grid size-9 shrink-0 place-items-center rounded-xl bg-dash-800/80 text-mist-200 transition-colors duration-150 hover:bg-dash-800 hover:text-white"
                aria-label="Close admin menu"
                @click="mobileMenuOpen = false"
              >
                <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div class="flex-1 overflow-y-auto px-4 pb-4">
              <div class="flex items-center gap-3 rounded-2xl border border-dash-700/70 bg-dash-850/60 p-3">
                <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-aqua-500/20 font-display text-sm font-bold text-aqua-200">
                  {{ adminInitials }}
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-white">{{ adminUser.name }}</p>
                  <p class="truncate text-xs text-mist-400">Admin console</p>
                </div>
              </div>

              <nav class="mt-4 space-y-4" aria-label="Admin sections">
                <section v-for="section in adminSections" :key="section.id">
                  <p class="px-1 text-[10px] font-bold tracking-[0.2em] text-mist-500 uppercase">{{ section.label }}</p>
                  <div class="mt-1.5 space-y-1">
                    <button
                      v-for="tab in section.items"
                      :key="tab.id"
                      type="button"
                      class="flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left text-sm font-semibold transition-colors duration-150"
                      :class="activeTab === tab.id ? 'text-white' : 'text-mist-200 hover:text-white'"
                      :aria-current="activeTab === tab.id ? 'page' : undefined"
                      @click="selectAdminTab(tab.id)"
                    >
                      <span class="grid size-10 shrink-0 place-items-center rounded-xl" :class="tab.tile">
                        <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path v-for="(d, index) in tab.paths" :key="index" :d="d" />
                        </svg>
                      </span>
                      <span class="flex-1">{{ tab.label }}</span>
                      <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-mist-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </button>
                  </div>
                </section>
              </nav>

              <div class="mt-4 border-t border-dash-700/70 pt-2">
              <RouterLink
                to="/dashboard"
                class="flex items-center gap-3 rounded-2xl px-1 py-2 text-sm font-semibold text-mist-200 transition-colors duration-150 hover:text-white"
                @click="mobileMenuOpen = false"
              >
                <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#17345c] text-[#4da3ff]">
                  <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
                  </svg>
                </span>
                Customer view
              </RouterLink>

              <button
                type="button"
                class="mt-2 flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left text-sm font-semibold text-mist-200 transition-colors duration-150 hover:text-white"
                @click="signOut"
              >
                <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#4a1d2c] text-[#fda4af]">
                  <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
                    <path d="M15 8l4 4-4 4" />
                    <path d="M19 12H9" />
                  </svg>
                </span>
                Sign out
              </button>
              </div>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="editingUser"
        class="fixed inset-0 z-50 grid place-items-center bg-[#0b1a30]/80 p-4 backdrop-blur-sm"
        @click.self="closeEditUser"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
          class="dash-scope max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-dash-700 bg-dash-900 p-6"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 id="edit-user-title" class="font-display text-xl font-bold text-white">Edit user</h2>
              <p class="mt-1 text-xs text-mist-400">Account #{{ editingUser.id }} · {{ editingUser.role === 'admin' ? 'Admin' : editingUser.role === 'agent' ? 'Agent' : 'User' }}</p>
            </div>
            <button
              type="button"
              class="grid size-9 place-items-center rounded-xl bg-dash-800/80 text-mist-300 transition hover:bg-dash-800 hover:text-white"
              aria-label="Close edit user"
              @click="closeEditUser"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <form class="mt-5 space-y-4" novalidate @submit.prevent="saveUserEdits">
            <div>
              <label for="edit-user-name" class="block text-sm font-medium text-mist-200">Full name</label>
              <input
                id="edit-user-name"
                v-model="editUserForm.name"
                type="text"
                class="field mt-1.5"
                :class="{ 'field-error': editUserErrors.name }"
                @input="editUserErrors.name = ''; editUserError = ''"
              />
              <p v-if="editUserErrors.name" class="mt-1.5 text-sm text-red-300">{{ editUserErrors.name }}</p>
            </div>
            <div>
              <label for="edit-user-email" class="block text-sm font-medium text-mist-200">Email</label>
              <input
                id="edit-user-email"
                v-model="editUserForm.email"
                type="email"
                class="field mt-1.5"
                :class="{ 'field-error': editUserErrors.email }"
                @input="editUserErrors.email = ''; editUserError = ''"
              />
              <p v-if="editUserErrors.email" class="mt-1.5 text-sm text-red-300">{{ editUserErrors.email }}</p>
            </div>
            <div>
              <label for="edit-user-phone" class="block text-sm font-medium text-mist-200">Phone number</label>
              <input
                id="edit-user-phone"
                v-model="editUserForm.phone"
                type="tel"
                inputmode="tel"
                class="field num mt-1.5"
                :class="{ 'field-error': editUserErrors.phone }"
                @input="editUserErrors.phone = ''; editUserError = ''"
              />
              <p v-if="editUserErrors.phone" class="mt-1.5 text-sm text-red-300">{{ editUserErrors.phone }}</p>
            </div>

            <p v-if="editUserError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
              {{ editUserError }}
            </p>

            <div class="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                :disabled="editUserSaving"
              >
                {{ editUserSaving ? 'Saving…' : 'Save changes' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-dash-600 px-4 py-3 text-sm font-semibold text-mist-200 transition hover:bg-dash-800"
                @click="closeEditUser"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="walletModal"
        class="fixed inset-0 z-50 grid place-items-center bg-[#0b1a30]/80 p-4 backdrop-blur-sm"
        @click.self="closeWalletModal"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
          class="dash-scope max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-dash-700 bg-dash-900 p-6"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 id="wallet-modal-title" class="font-display text-xl font-bold text-white">
                {{ walletModal.kind === 'agent' ? 'Agent wallet credit / debit' : 'Wallet credit / debit' }}
              </h2>
              <p class="mt-1 text-xs text-mist-400">
                {{ walletModal.target.name }} · Current balance GHS {{ ghs(walletModalBalance) }}
              </p>
            </div>
            <button
              type="button"
              class="grid size-9 place-items-center rounded-xl bg-dash-800/80 text-mist-300 transition hover:bg-dash-800 hover:text-white"
              aria-label="Close wallet adjustment"
              @click="closeWalletModal"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <form class="mt-5 space-y-4" novalidate @submit.prevent="saveWalletAdjustment">
            <div>
              <p class="block text-sm font-medium text-mist-200">Action</p>
              <div class="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  v-for="option in [{ value: 'credit', label: 'Credit (add money)' }, { value: 'debit', label: 'Debit (remove money)' }]"
                  :key="option.value"
                  type="button"
                  class="rounded-xl border px-3 py-2.5 text-sm font-semibold transition"
                  :class="walletForm.direction === option.value ? 'border-sun-400 bg-sun-400/15 text-sun-200' : 'border-dash-600 text-mist-300 hover:bg-dash-800'"
                  :aria-pressed="walletForm.direction === option.value"
                  @click="walletForm.direction = option.value; walletError = ''"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>

            <div>
              <label for="wallet-amount" class="block text-sm font-medium text-mist-200">Amount (GHS)</label>
              <input
                id="wallet-amount"
                v-model="walletForm.amount"
                type="number"
                min="0.01"
                step="0.01"
                inputmode="decimal"
                class="field num mt-1.5"
                placeholder="0.00"
                @input="walletError = ''"
              />
            </div>

            <div>
              <label for="wallet-note" class="block text-sm font-medium text-mist-200">Note (optional)</label>
              <input
                id="wallet-note"
                v-model="walletForm.note"
                type="text"
                maxlength="200"
                class="field mt-1.5"
                placeholder="Reason for this adjustment"
                @input="walletError = ''"
              />
            </div>

            <p v-if="walletModal.kind === 'agent' && walletForm.direction === 'debit'" class="rounded-xl border border-sun-500/40 bg-sun-400/10 px-3.5 py-3 text-xs text-sun-200">
              An agent wallet can go below zero. A negative balance blocks withdrawals.
            </p>
            <p v-if="walletModal.kind === 'user' && walletForm.direction === 'debit'" class="rounded-xl border border-sun-500/40 bg-sun-400/10 px-3.5 py-3 text-xs text-sun-200">
              A customer wallet cannot go below zero.
            </p>

            <p v-if="walletError" class="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-3 text-sm text-red-200" role="alert">
              {{ walletError }}
            </p>

            <div class="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                class="flex-1 rounded-xl bg-sun-400 px-4 py-3 text-sm font-bold text-ink-950 transition hover:bg-sun-300 disabled:opacity-60"
                :disabled="walletSaving"
              >
                {{ walletSaving ? 'Saving…' : walletForm.direction === 'credit' ? 'Credit wallet' : 'Debit wallet' }}
              </button>
              <button
                type="button"
                class="rounded-xl border border-dash-600 px-4 py-3 text-sm font-semibold text-mist-200 transition hover:bg-dash-800"
                @click="closeWalletModal"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.2s ease;
}
.drawer-enter-active aside,
.drawer-leave-active aside {
  transition: transform 0.22s ease;
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}
.drawer-enter-from aside,
.drawer-leave-to aside {
  transform: translateX(100%);
}
</style>
