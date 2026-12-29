import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { clearSession, getSession, updateSessionUser } from '@/lib/auth'
import { openPaystackPopup } from '@/lib/paystack'

/**
 * Shared agent upgrade flow for dashboard cards. Free accounts upgrade at
 * once. Paid accounts open a Paystack popup and confirm through the server.
 */
export function useAgentUpgrade(onSuccess) {
  const router = useRouter()
  const agentUpgrading = ref(false)
  const agentError = ref('')
  const agentPayment = ref(null)
  let popupHandle = null

  function closePopup() {
    popupHandle?.cancel()
    popupHandle = null
  }

  function openPopup() {
    const current = agentPayment.value
    if (!current?.data?.accessCode) return
    closePopup()
    try {
      popupHandle = openPaystackPopup(current.data.accessCode, {
        onSuccess() {
          handlePaymentSuccess()
        },
        onCancel() {
          handlePaymentCancel()
        },
        onError(err) {
          handlePaymentError(err)
        },
      })
    } catch {
      current.phase = 'failed'
      current.error = 'Could not open the payment window. Please try again.'
    }
  }

  async function becomeAgent() {
    if (agentUpgrading.value || agentPayment.value) return
    agentUpgrading.value = true
    agentError.value = ''
    try {
      const session = getSession()
      if (!session) {
        await router.replace('/login')
        return
      }
      const result = await api.accountBecomeAgent(session.token)
      if (result.requires_payment && result.registration) {
        agentPayment.value = {
          data: result.registration,
          phase: result.registration.status === 'success' ? 'success' : result.registration.accessCode ? 'prompt' : 'failed',
          busy: '',
          notice: '',
          error: '',
        }
        if (agentPayment.value.phase === 'prompt') openPopup()
        return
      }
      updateSessionUser(result.user)
      await onSuccess?.(result.user)
    } catch (err) {
      if (err.status === 401) {
        clearSession()
        await router.replace('/login')
        return
      }
      agentError.value = err.message
    } finally {
      agentUpgrading.value = false
    }
  }

  async function confirmPayment(current) {
    const session = getSession()
    if (!session) {
      clearSession()
      await router.replace('/login')
      return
    }
    const result = await api.accountVerifyAgentUpgrade(session.token, current.data.reference)
    if (agentPayment.value !== current) return
    updateSessionUser(result.user)
    closePopup()
    agentPayment.value = null
    await onSuccess?.(result.user)
  }

  async function handlePaymentSuccess() {
    const current = agentPayment.value
    if (!current) return
    popupHandle = null
    current.busy = 'verify'
    current.error = ''
    current.notice = 'Payment received. Activating your agent account…'
    try {
      await confirmPayment(current)
    } catch (err) {
      if (agentPayment.value !== current) return
      current.phase = 'delayed'
      if (err.status === 409) {
        current.notice = 'Payment received. Waiting for Paystack to confirm…'
      } else {
        current.notice = ''
        current.error = err.message
      }
    } finally {
      if (agentPayment.value === current) current.busy = ''
    }
  }

  async function verifyAgentPayment() {
    const current = agentPayment.value
    if (!current || current.busy) return
    current.busy = 'verify'
    current.error = ''
    try {
      await confirmPayment(current)
    } catch (err) {
      if (agentPayment.value !== current) return
      if (err.status === 409) {
        current.phase = 'delayed'
        current.notice = 'Paystack has not confirmed this payment yet. Check your phone and try again.'
        current.error = ''
      } else {
        current.error = err.message
      }
    } finally {
      if (agentPayment.value === current) current.busy = ''
    }
  }

  function handlePaymentCancel() {
    const current = agentPayment.value
    if (!current) return
    popupHandle = null
    current.phase = 'failed'
    current.notice = ''
    current.error = 'Payment was cancelled. Your account is still a customer account.'
  }

  function handlePaymentError(err) {
    const current = agentPayment.value
    if (!current) return
    popupHandle = null
    current.phase = 'failed'
    current.notice = ''
    current.error = err?.message || 'Could not complete the payment. Please try again.'
  }

  function retryAgentPayment() {
    closePopup()
    agentPayment.value = null
    becomeAgent()
  }

  function cancelAgentPayment() {
    closePopup()
    agentPayment.value = null
  }

  function reopenAgentPayment() {
    openPopup()
  }

  return {
    agentUpgrading,
    agentError,
    agentPayment,
    becomeAgent,
    verifyAgentPayment,
    retryAgentPayment,
    cancelAgentPayment,
    reopenAgentPayment,
  }
}
