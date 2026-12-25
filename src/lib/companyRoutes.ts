import type { AuthUser } from '../api'
import { NARINO_SHOP_SLUG } from '../shop/narinoSlug'

export type AppView =
  | 'home'
  | 'menu'
  | 'products'
  | 'recipes'
  | 'inventory'
  | 'sales'
  | 'pos'
  | 'shop'
  | 'purchases'
  | 'tasks'
  | 'projects'
  | 'staff'
  | 'analytics'
  | 'metas'
  | 'cash-close'
  | 'costs'
  | 'gastos'
  | 'explorer'
  | 'patients'
  | 'agenda'
  | 'ingresos'
  | 'financiamiento'
  | 'reportes'
  | 'bio-temp'
  | 'bio-sterilization'
  | 'bio-waste'
  | 'dental-config'
  | 'appointments'
  | 'customers'
  | 'services'
  | 'professionals'
  | 'hours'
  | 'settings'
  | 'booking'
  | 'aura'
  | 'notes'
  | 'relations'
  | 'time'

const VIEW_KEYS = new Set<string>([
  'home',
  'menu',
  'products',
  'recipes',
  'inventory',
  'sales',
  'pos',
  'shop',
  'purchases',
  'tasks',
  'projects',
  'staff',
  'analytics',
  'metas',
  'cash-close',
  'costs',
  'gastos',
  'explorer',
  'patients',
  'agenda',
  'ingresos',
  'financiamiento',
  'reportes',
  'bio-temp',
  'bio-sterilization',
  'bio-waste',
  'dental-config',
  'appointments',
  'customers',
  'services',
  'professionals',
  'hours',
  'settings',
  'booking',
  'aura',
  'notes',
  'relations',
  'time',
])

export function slugifyLabel(raw: string): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'empresa'
}

export function getCompanySlugFromUser(user: AuthUser): string {
  if (user.companySlug?.trim()) return user.companySlug.trim()
  const current = user.companies.find((c) => c.id === user.companyId)
  if (current?.slug) return current.slug
  return slugifyLabel(user.companyName)
}

export function hashParts(): string[] {
  const raw = (window.location.hash ?? '').replace(/^#/, '')
  const pathOnly = raw.split('?')[0] ?? ''
  return pathOnly.split('/').filter(Boolean)
}

export function parseCompanyAppHash(): {
  companySlug: string | null
  view: AppView | null
} {
  const parts = hashParts()
  if (parts[0] === 'e' && parts[1]) {
    const viewKey = parts[2] ?? 'home'
    return {
      companySlug: parts[1],
      view: VIEW_KEYS.has(viewKey) ? (viewKey as AppView) : 'home',
    }
  }
  const first = parts[0] ?? ''
  if (VIEW_KEYS.has(first)) {
    return { companySlug: null, view: first as AppView }
  }
  return { companySlug: null, view: null }
}

export function buildCompanyViewHash(
  companySlug: string,
  view: AppView,
  query?: string,
): string {
  const base = `#/e/${encodeURIComponent(companySlug)}/${view}`
  return query ? `${base}?${query}` : base
}

export const ARANDANO_PUBLIC_SITE = 'https://www.arandanocafe.com'

export function isArandanoCompany(user: AuthUser | null | undefined): boolean {
  if (!user) return false
  const slug = getCompanySlugFromUser(user).toLowerCase()
  const name = (user.companyName ?? '').trim().toLowerCase()
  return (
    user.companyId === 'seed-arandano-cafe-bar' ||
    slug === 'arandano' ||
    name.includes('arándano') ||
    name.includes('arandano')
  )
}

export function externalShopUrlForUser(
  user: AuthUser | null | undefined,
): string | null {
  return isArandanoCompany(user) ? ARANDANO_PUBLIC_SITE : null
}

export function openExternalShopIfNeeded(
  user: AuthUser | null | undefined,
): boolean {
  const url = externalShopUrlForUser(user)
  if (!url) return false
  window.location.assign(url)
  return true
}

export function shopUrlForCompany(slug: string): string {
  const configured = (import.meta.env.VITE_APP_URL as string | undefined)?.trim()
  const origin = (configured || window.location.origin).replace(/\/$/, '')
  if (slug === NARINO_SHOP_SLUG) {
    return `${origin}/tienda/${encodeURIComponent(slug)}`
  }
  const base = configured || `${window.location.origin}${window.location.pathname}`
  return `${base.replace(/\/$/, '')}#/tienda/${encodeURIComponent(slug)}`
}
