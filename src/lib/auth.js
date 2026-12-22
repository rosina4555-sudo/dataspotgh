import { ref } from 'vue'

const KEY = 'dataspotgh_session'

function readSession() {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data?.token || !data?.user) return null
    const payload = JSON.parse(atob(data.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if ((payload.exp ?? 0) * 1000 <= Date.now()) {
      sessionStorage.removeItem(KEY)
      return null
    }
    return data
  } catch {
    sessionStorage.removeItem(KEY)
    return null
  }
}

export const session = ref(readSession())

export function getSession() {
  const current = session.value
  if (!current) return null
  try {
    const payload = JSON.parse(atob(current.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if ((payload.exp ?? 0) * 1000 <= Date.now()) {
      clearSession()
      return null
    }
  } catch {
    clearSession()
    return null
  }
  return current
}

export function saveSession(data) {
  sessionStorage.setItem(KEY, JSON.stringify(data))
  session.value = data
}

export function updateSessionUser(user) {
  const current = getSession()
  if (!current) return
  saveSession({ ...current, user: { ...current.user, ...user } })
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
  session.value = null
}

export function isAdmin() {
  return getSession()?.user?.role === 'admin'
}
