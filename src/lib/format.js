export function formatCedis(amount) {
  const value = Number(amount)
  if (!Number.isFinite(value)) return 'GH₵ 0.00'
  return `GH₵ ${value.toFixed(2)}`
}
