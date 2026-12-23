export const ELECTRICISTA_BLURB =
  'Servicios eléctricos, remodelación e instalaciones'

const OWNER_COMPANY_ORDER = [
  'seed-arandano-cafe-bar',
  'seed-el-electricista',
  'seed-main',
] as const

const OWNER_COMPANY_SLUGS = new Set(['arandano', 'el-electricista', 'main'])

export function isOwnerProjectCompany(company: {
  id?: string
  name: string
  slug?: string
  shopSlug?: string | null
  status?: string
}): boolean {
  if (company.status && company.status !== 'ACTIVE') return false
  if (company.id && OWNER_COMPANY_ORDER.includes(company.id as (typeof OWNER_COMPANY_ORDER)[number])) {
    return true
  }
  const slug = (company.shopSlug || company.slug || '').trim().toLowerCase()
  return OWNER_COMPANY_SLUGS.has(slug)
}

export function ownerCompanyBlurb(company: {
  id?: string
  name: string
  slug?: string
  shopSlug?: string | null
}): string | null {
  const slug = (company.shopSlug || company.slug || '').trim().toLowerCase()
  const name = company.name.trim().toLowerCase()
  if (
    company.id === 'seed-el-electricista' ||
    slug === 'el-electricista' ||
    slug.includes('electric') ||
    name.includes('electric')
  ) {
    return ELECTRICISTA_BLURB
  }
  if (company.id === 'seed-arandano-cafe-bar' || slug === 'arandano') {
    return 'Café y bar'
  }
  if (company.id === 'seed-main' || slug === 'main' || name === 'main') {
    return 'Espacio personal'
  }
  return null
}

export function sortOwnerCompanies<T extends { id: string }>(companies: T[]): T[] {
  return [...companies].sort((a, b) => {
    const ai = OWNER_COMPANY_ORDER.indexOf(a.id as (typeof OWNER_COMPANY_ORDER)[number])
    const bi = OWNER_COMPANY_ORDER.indexOf(b.id as (typeof OWNER_COMPANY_ORDER)[number])
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
  })
}
