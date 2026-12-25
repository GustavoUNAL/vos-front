import {
  fetchBreakEvenPlan,
  fetchInventoryCategories,
  fetchInventoryItems,
  fetchProductCategories,
  fetchProducts,
  fetchPurchaseLots,
  fetchRecipeCatalog,
  fetchSales,
  fetchSalesCalendar,
  fetchStaffMembers,
  fetchStockCapacity,
  getCompanyId,
} from '../api'
import { prefetchPosActiveCatalog } from './posCatalogLoader'
import { fetchPosTables } from '../pos/services/posApi'

const started = new Set<string>()

function once(key: string, run: () => void) {
  if (started.has(key)) return
  started.add(key)
  run()
}

export function prefetchLauncherView(baseUrl: string, view: string) {
  if (!baseUrl) return
  const key = `${baseUrl}|${getCompanyId() ?? ''}|${view}`
  once(key, () => {
    switch (view) {
      case 'products':
        void fetchProducts(baseUrl, { page: 1, limit: 40, sort: 'name' }).catch(() => {})
        void fetchProductCategories(baseUrl).catch(() => {})
        break
      case 'inventory':
        void fetchInventoryItems(baseUrl, {
          page: 1,
          limit: 200,
          view: 'stock',
        }).catch(() => {})
        void fetchInventoryCategories(baseUrl).catch(() => {})
        break
      case 'recipes':
        void fetchRecipeCatalog(baseUrl).catch(() => {})
        break
      case 'sales': {
        const now = new Date()
        void fetchSales(baseUrl, { page: 1, limit: 15 }).catch(() => {})
        void fetchSalesCalendar(
          baseUrl,
          now.getFullYear(),
          now.getMonth() + 1,
        ).catch(() => {})
        break
      }
      case 'pos':
        prefetchPosActiveCatalog(baseUrl)
        void fetchPosTables(baseUrl).catch(() => {})
        break
      case 'purchases':
        void fetchPurchaseLots(baseUrl, { page: 1, limit: 100 }).catch(() => {})
        break
      case 'staff':
        void fetchStaffMembers(baseUrl).catch(() => {})
        break
      case 'analytics':
      case 'metas':
        void fetchBreakEvenPlan(baseUrl).catch(() => {})
        void fetchStockCapacity(baseUrl).catch(() => {})
        break
      default:
        break
    }
  })
}

export function prefetchLauncherIdle(baseUrl: string, views: string[]) {
  if (!baseUrl || typeof window === 'undefined') return
  const run = () => {
    for (const view of views) prefetchLauncherView(baseUrl, view)
  }
  const ric = window.requestIdleCallback
  if (typeof ric === 'function') {
    ric(() => run(), { timeout: 900 })
  } else {
    window.setTimeout(run, 280)
  }
}

export function resetLauncherPrefetch() {
  started.clear()
}
