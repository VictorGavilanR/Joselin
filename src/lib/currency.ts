const clpFormat = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
})

export function formatCLP(amount: number) {
  return clpFormat.format(amount)
}
