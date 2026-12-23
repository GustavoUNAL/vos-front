import type { AuthUser } from '../api'

const MAIN_OWNER_EMAILS = new Set([
  'admin@vos.ai',
  'gustavoarteaga0508@gmail.com',
])

export function isMainCompany(company: {
  id?: string
  name?: string
  slug?: string
  shopSlug?: string | null
}): boolean {
  if (company.id === 'seed-main') return true
  const slug = (company.shopSlug || company.slug || '').trim().toLowerCase()
  const name = (company.name || '').trim().toLowerCase()
  return slug === 'main' || name === 'main'
}

export function canSeeMainCompany(
  user: Pick<AuthUser, 'email'> | null | undefined,
): boolean {
  return MAIN_OWNER_EMAILS.has((user?.email ?? '').trim().toLowerCase())
}
