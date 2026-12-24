// Paystack Ghana local transaction fee. Must match App\Payments\PaystackFee on the API.
export const PAYSTACK_FEE_PERCENT = 1.95

// 1 - 0.0195 = 0.9805 = 9805 / 10000.
// total = ceil(price / 0.9805) so the business keeps the full price.
export function paystackFee(basePesewas) {
  const base = Math.max(0, Math.round(Number(basePesewas) || 0))
  if (base === 0) return { feePesewas: 0, totalPesewas: 0 }
  const totalPesewas = Math.ceil((base * 10000) / 9805)
  return { feePesewas: totalPesewas - base, totalPesewas }
}

export function paymentTotals(amountCedis, paymentMethod = 'paystack') {
  const basePesewas = Math.max(0, Math.round((Number(amountCedis) || 0) * 100))
  if (paymentMethod === 'wallet') {
    return {
      basePesewas,
      feePesewas: 0,
      totalPesewas: basePesewas,
      base: basePesewas / 100,
      fee: 0,
      total: basePesewas / 100,
    }
  }
  const { feePesewas, totalPesewas } = paystackFee(basePesewas)
  return {
    basePesewas,
    feePesewas,
    totalPesewas,
    base: basePesewas / 100,
    fee: feePesewas / 100,
    total: totalPesewas / 100,
  }
}
