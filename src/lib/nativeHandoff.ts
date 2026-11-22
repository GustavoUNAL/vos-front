import { setAccessToken, setCompanyId } from '../api'

/**
 * Handoff desde la app iOS nativa (WKWebView).
 * Hash: #/native-handoff?access_token=…&company_id=…&next=e/slug/view
 * El token va en el fragmento (no viaja al servidor en la petición HTTP).
 */
export function consumeNativeHandoff(): boolean {
  if (typeof window === 'undefined') return false
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw.startsWith('native-handoff')) return false

  const query = raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : ''
  const params = new URLSearchParams(query)
  const token = params.get('access_token')?.trim()
  if (!token) return false

  setAccessToken(token)
  const companyId = params.get('company_id')?.trim()
  if (companyId) setCompanyId(companyId)

  const next = (params.get('next') ?? 'home').replace(/^\/+/, '')
  window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}#/${next}`)
  return true
}
