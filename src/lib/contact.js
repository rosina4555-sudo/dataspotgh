import { api } from '@/lib/api'

let supportPhoneRequest = null

// Shared public support number (the admin phone). Empty when it is not set.
export function fetchSupportPhone() {
  if (!supportPhoneRequest) {
    supportPhoneRequest = api
      .contact()
      .then((result) => String(result?.whatsapp_phone ?? ''))
      .catch(() => '')
  }
  return supportPhoneRequest
}
