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

async function request(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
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

export const api = {
  bundles() {
    return request('/api/bundles')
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
}
