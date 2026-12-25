export function alertTarget(code: string): string | null {
  if (code === 'no-sales') return 'pos'
  if (code === 'missing-count' || code === 'cash-variance') return 'cash-close'
  if (code.startsWith('discount-')) return 'sales'
  if (
    code === 'low-stock' ||
    code === 'negative-stock' ||
    code === 'placeholder-stock'
  ) {
    return 'inventory'
  }
  if (code === 'missing-utilities') return 'gastos'
  return null
}

export function alertAction(code: string): string {
  if (code === 'no-sales') return 'Abrir punto de venta'
  if (code === 'missing-count' || code === 'cash-variance') return 'Ir a caja'
  if (code.startsWith('discount-')) return 'Ver ventas'
  if (
    code === 'low-stock' ||
    code === 'negative-stock' ||
    code === 'placeholder-stock'
  ) {
    return 'Ver stock'
  }
  if (code === 'missing-utilities') return 'Cargar gastos'
  return 'Abrir'
}
