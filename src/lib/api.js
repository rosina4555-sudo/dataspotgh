// Small wrapper around fetch for the DataSpot GH API.
// In development, Vite sends /api to the local PHP server (see vite.config.js).
// In production, set VITE_API_BASE_URL only if the API is on a different domain.
const BASE_URL = String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your internet connection and try again.')
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    // Not JSON. Fall through to the error message below.
  }

  if (!response.ok) {
    let message = data?.error?.message
    if (!message) {
      if (response.status === 404) {
        message = 'The server could not find the API. Check that the backend is running.'
      } else if (response.status >= 500) {
        message = 'The server is not reachable. Check that the backend is running.'
      } else {
        message = 'Something went wrong. Please try again.'
      }
    }
    throw new ApiError(message, response.status)
  }

  return data
}

function adminListQuery(page, perPage, filters = {}) {
  const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
  for (const [key, value] of Object.entries(filters)) {
    if (value === null || value === undefined) continue
    const normalized = String(value).trim()
    if (normalized === '' || normalized === 'all') continue
    query.set(key, normalized)
  }
  return query
}

export const api = {
  bundles() {
    return request('/api/bundles')
  },
  contact() {
    return request('/api/contact')
  },
  notifications() {
    return request('/api/notifications')
  },
  agentRegistration() {
    return request('/api/agent-registration')
  },
  createOrder(payload) {
    return request('/api/orders', { method: 'POST', body: payload })
  },
  order(ref) {
    return request(`/api/orders/${encodeURIComponent(ref)}`)
  },
  track({ ref, phone }) {
    const query = new URLSearchParams(ref ? { ref } : { phone })
    return request(`/api/orders/track?${query}`)
  },
  verify(ref) {
    return request(`/api/orders/${encodeURIComponent(ref)}/verify`, { method: 'POST' })
  },
  pay(ref) {
    return request(`/api/orders/${encodeURIComponent(ref)}/pay`, { method: 'POST' })
  },
  deliveryStats() {
    return request('/api/stats/delivery')
  },
  store(slug) {
    return request(`/api/stores/${encodeURIComponent(slug)}`)
  },
  storeCreateOrder(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/orders`, { method: 'POST', body: payload })
  },

  login(payload) {
    return request('/api/auth/login', { method: 'POST', body: payload })
  },
  signup(payload) {
    return request('/api/auth/signup', { method: 'POST', body: payload })
  },
  verifyAgentSignup(reference) {
    return request('/api/auth/agent-signup/verify', { method: 'POST', body: { reference } })
  },
  me(token) {
    return request('/api/auth/me', { token })
  },

  accountOverview(token) {
    return request('/api/account/overview', { token })
  },
  accountUpdateProfile(token, payload) {
    return request('/api/account/profile', { method: 'PATCH', body: payload, token })
  },
  accountChangePassword(token, payload) {
    return request('/api/account/password', { method: 'PATCH', body: payload, token })
  },
  accountOrders(token, status = '', page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    if (status && status !== 'all') query.set('status', status)
    return request(`/api/account/orders?${query}`, { token })
  },
  accountAfaOrders(token, page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    return request(`/api/account/afa-orders?${query}`, { token })
  },
  accountCreateOrder(token, payload) {
    return request('/api/account/orders', { method: 'POST', body: payload, token })
  },
  accountTransactions(token, page = 1, perPage = 10, source = 'all') {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    if (source && source !== 'all') query.set('source', source)
    return request(`/api/account/transactions?${query}`, { token })
  },
  accountWallet(token, page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    return request(`/api/account/wallet?${query}`, { token })
  },
  accountStartTopup(token, payload) {
    return request('/api/account/wallet/topups', { method: 'POST', body: payload, token })
  },
  accountTopup(token, ref) {
    return request(`/api/account/wallet/topups/${encodeURIComponent(ref)}`, { token })
  },
  accountVerifyTopup(token, ref) {
    return request(`/api/account/wallet/topups/${encodeURIComponent(ref)}/verify`, { method: 'POST', token })
  },
  accountBecomeAgent(token) {
    return request('/api/account/become-agent', { method: 'POST', token })
  },
  accountVerifyAgentUpgrade(token, reference) {
    return request('/api/account/become-agent/verify', {
      method: 'POST',
      body: { reference },
      token,
    })
  },

  promoStatus(token) {
    return request('/api/promo/status', { token })
  },
  promoRedeem(token, payload) {
    return request('/api/promo/redeem', { method: 'POST', body: payload, token })
  },

  agentOverview(token) {
    return request('/api/agent/overview', { token })
  },
  agentUpdatePayout(token, payload) {
    return request('/api/agent/payout', { method: 'PUT', body: payload, token })
  },
  agentStore(token) {
    return request('/api/agent/store', { token })
  },
  agentSaveStore(token, payload) {
    return request('/api/agent/store', { method: 'PUT', body: payload, token })
  },
  agentStoreBundles(token) {
    return request('/api/agent/store/bundles', { token })
  },
  agentStoreOrders(token, page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    return request(`/api/agent/store/orders?${query}`, { token })
  },
  agentAfaOrders(token, page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    return request(`/api/agent/store/afa-orders?${query}`, { token })
  },
  agentSaveStoreBundle(token, payload) {
    return request('/api/agent/store/bundles', { method: 'POST', body: payload, token })
  },
  agentRemoveStoreBundle(token, bundleId) {
    return request(`/api/agent/store/bundles/${encodeURIComponent(bundleId)}`, { method: 'DELETE', token })
  },
  agentWallet(token, page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    return request(`/api/agent/wallet?${query}`, { token })
  },
  agentWithdrawals(token, page = 1, perPage = 10) {
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    return request(`/api/agent/withdrawals?${query}`, { token })
  },
  agentRequestWithdrawal(token, payload) {
    return request('/api/agent/withdrawals', { method: 'POST', body: payload, token })
  },
  agentCancelWithdrawal(token, id) {
    return request(`/api/agent/withdrawals/${encodeURIComponent(id)}/cancel`, { method: 'POST', token })
  },

  adminOverview(token) {
    return request('/api/admin/overview', { token })
  },
  adminBundles(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/bundles?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminPackages(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/packages?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminOrders(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/orders?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminAfa(token) {
    return request('/api/admin/afa', { token })
  },
  adminUpdateAfa(token, payload) {
    return request('/api/admin/afa', { method: 'PUT', body: payload, token })
  },
  adminAfaOrders(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/afa-orders?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminRefunds(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/refunds?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminUsers(token, { page = 1, perPage = 10, ...filters } = {}) {
    return request(`/api/admin/users?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminUpdateUser(token, id, payload) {
    return request(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload, token })
  },
  adminUpdateUserStatus(token, id, payload) {
    return request(`/api/admin/users/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: payload, token })
  },
  adminAdjustUserWallet(token, id, payload) {
    return request(`/api/admin/users/${encodeURIComponent(id)}/wallet`, { method: 'POST', body: payload, token })
  },
  adminAdjustAgentWallet(token, id, payload) {
    return request(`/api/admin/agents/${encodeURIComponent(id)}/wallet`, { method: 'POST', body: payload, token })
  },
  adminBulkVisibility(token, patch) {
    return request('/api/admin/bundles/visibility', { method: 'PATCH', body: patch, token })
  },
  adminUpdateBundle(token, id, patch) {
    return request(`/api/admin/bundles/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, token })
  },
  adminMapBundle(token, id, packageId) {
    return request(`/api/admin/bundles/${encodeURIComponent(id)}/map`, {
      method: 'POST',
      body: { package_id: packageId },
      token,
    })
  },
  adminRetryOrder(token, ref) {
    return request(`/api/admin/orders/${encodeURIComponent(ref)}/retry`, { method: 'POST', token })
  },
  adminUpdateOrderStatus(token, ref, status) {
    return request(`/api/admin/orders/${encodeURIComponent(ref)}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    })
  },
  adminRefreshOrder(token, ref) {
    return request(`/api/admin/orders/${encodeURIComponent(ref)}/refresh`, { method: 'POST', token })
  },
  adminInitiateRefund(token, ref) {
    return request(`/api/admin/orders/${encodeURIComponent(ref)}/refund`, { method: 'POST', token })
  },
  adminVerifyRefund(token, ref) {
    return request(`/api/admin/orders/${encodeURIComponent(ref)}/refund/verify`, { method: 'POST', token })
  },
  adminAgents(token, page = 1, perPage = 100, filters = {}) {
    return request(`/api/admin/agents?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminStores(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/stores?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminUpdateStore(token, id, payload) {
    return request(`/api/admin/stores/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload, token })
  },
  adminWithdrawals(token, page = 1, perPage = 10, filters = {}) {
    return request(`/api/admin/withdrawals?${adminListQuery(page, perPage, filters)}`, { token })
  },
  adminProcessWithdrawal(token, id) {
    return request(`/api/admin/withdrawals/${encodeURIComponent(id)}/process`, { method: 'POST', token })
  },
  adminVerifyWithdrawal(token, id) {
    return request(`/api/admin/withdrawals/${encodeURIComponent(id)}/verify`, { method: 'POST', token })
  },
  adminRejectWithdrawal(token, id, payload = {}) {
    return request(`/api/admin/withdrawals/${encodeURIComponent(id)}/reject`, { method: 'POST', body: payload, token })
  },
  adminPromoCodes(token, status = 'all') {
    return request(`/api/admin/promo-codes?status=${encodeURIComponent(status)}`, { token })
  },
  adminCreatePromoCode(token, payload) {
    return request('/api/admin/promo-codes', { method: 'POST', body: payload, token })
  },
  adminCancelPromoCode(token, id) {
    return request(`/api/admin/promo-codes/${encodeURIComponent(id)}/cancel`, { method: 'POST', token })
  },
  adminUpdatePromoSchedule(token, payload) {
    return request('/api/admin/promo-schedule', { method: 'PUT', body: payload, token })
  },
  adminAgentRegistration(token) {
    return request('/api/admin/agent-registration', { token })
  },
  adminUpdateAgentRegistration(token, payload) {
    return request('/api/admin/agent-registration', { method: 'PUT', body: payload, token })
  },
  adminNotifications(token) {
    return request('/api/admin/notifications', { token })
  },
  adminCreateNotification(token, payload) {
    return request('/api/admin/notifications', { method: 'POST', body: payload, token })
  },
  adminUpdateNotification(token, id, payload) {
    return request(`/api/admin/notifications/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload, token })
  },
  adminDeleteNotification(token, id) {
    return request(`/api/admin/notifications/${encodeURIComponent(id)}`, { method: 'DELETE', token })
  },
}
