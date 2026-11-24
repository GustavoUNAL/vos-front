/** Slug público de Café Mi Nariño Bonito. */
export const NARINO_SHOP_SLUG = 'mi-narino-bonito'

export function narinoShopPath(): string {
  return `/tienda/${NARINO_SHOP_SLUG}`
}

export function isNarinoPath(pathname = window.location.pathname): boolean {
  const path = pathname.replace(/\/$/, '') || '/'
  const prefix = narinoShopPath()
  return path === prefix || path.startsWith(`${prefix}/`)
}

export function isNarinoPublicRoute(): boolean {
  if (isNarinoPath()) return true
  const hash = window.location.hash ?? ''
  return hash.startsWith(`#/tienda/${NARINO_SHOP_SLUG}`)
}
