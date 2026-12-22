import PaystackPop from '@paystack/inline-js'

export function openPaystackPopup(accessCode, handlers = {}) {
  const popup = new PaystackPop()
  let transaction = null

  const handle = {
    cancel() {
      try {
        if (transaction) popup.cancelTransaction(transaction)
      } catch {
        // The popup may already be closed.
      }
      transaction = null
    },
  }

  transaction = popup.resumeTransaction(accessCode, {
    onSuccess(tx) {
      transaction = null
      handlers.onSuccess?.(tx)
    },
    onCancel() {
      transaction = null
      handlers.onCancel?.()
    },
    onError(error) {
      transaction = null
      handlers.onError?.(error)
    },
  })

  return handle
}
