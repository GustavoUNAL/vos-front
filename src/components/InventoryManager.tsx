import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Minus, Plus, Search, X } from 'lucide-react'
import {
  createInventoryItem,
  deleteInventoryItem,
  fetchInventoryCategories,
  datetimeLocalValueToIsoUtcOrNull,
  fetchInventoryItem,
  fetchInventoryReport,
  fetchInventoryItems,
  fetchInventoryDuplicates,
  mergeInventoryDuplicates,
  displayPurchaseLotSupplier,
  fetchPurchaseLotsCodeIndex,
  formatPurchaseLotDate,
  formatSystemDateTime,
  inventoryLotDisplayLabel,
  inventoryResolvedPurchaseLot,
  isoInstantToDatetimeLocalValue,
  updateInventoryItem,
  recordInventoryWaste,
  recordInventoryCount,
  type CategoryRef,
  type InventoryMovementStats,
  type InventoryProductReport,
  type InventoryRow,
  type PurchaseLotRow,
} from '../api'
import { useMatchMedia } from '../hooks/useMatchMedia'
import { useEntityActionAnimation } from '../hooks/useEntityActionAnimation'
import { MOBILE_FILTER_BREAKPOINT } from './MobileAwareFilterBar'
import { ViewBootSplash } from './DataLoadingSplash'
import { FloatingGearFab, FloatingGearFabDockAdd } from './FloatingGearFab'
import { SectionSummaryDeck } from './SectionSummaryDeck'
import { type SectionSummaryItem } from './SectionSummaryBar'
import { InventoryProductReportView } from './InventoryProductReport'
import { InventoryProductMark } from './inventory/InventoryProductMark'

const LIMIT = 200

function paginationDots(current: number, total: number): number[] {
  if (total <= 1) return []
  const out: number[] = []
  const start = Math.max(1, current - 2)
  const end = Math.min(total, current + 2)
  for (let p = start; p <= end; p++) out.push(p)
  if (!out.includes(1)) out.unshift(1)
  if (!out.includes(total)) out.push(total)
  return out
}

/** Prefijo técnico en nombres de categoría de inventario (no mostrar en UI). */
const INVENTORY_CATEGORY_NAME_PREFIX = 'INVENTORY::'

function inventoryCategoryLabel(name: string | null | undefined): string {
  if (name == null || name === '') return '—'
  if (name.startsWith(INVENTORY_CATEGORY_NAME_PREFIX)) {
    const rest = name.slice(INVENTORY_CATEGORY_NAME_PREFIX.length).trim()
    return rest !== '' ? rest : name
  }
  return name
}

type AvailabilityFilter = '' | 'available' | 'depleted'
type BehaviorFilter = '' | 'CONSUMABLE' | 'CAPITAL_ASSET'
type ExpiryFilter = '' | 'expired' | 'soon'
type StockViewMode = 'table' | 'cards'

const STOCK_VIEW_KEY = 'vos-inventory-stock-view-v2'

function readStockView(): StockViewMode {
  if (typeof window === 'undefined') return 'cards'
  try {
    const stored = window.localStorage.getItem(STOCK_VIEW_KEY)
    if (stored === 'cards' || stored === 'table') return stored
  } catch {
    /* ignore quota / private mode */
  }
  return 'cards'
}

function persistStockView(mode: StockViewMode) {
  try {
    window.localStorage.setItem(STOCK_VIEW_KEY, mode)
  } catch {
    /* ignore quota / private mode */
  }
}

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function assignStockPublicIds(
  rows: Array<{ id: string; name: string; createdAt?: string | null }>,
): Record<string, string> {
  const sorted = [...rows].sort((a, b) => {
    const byDate = (a.createdAt ?? '').localeCompare(b.createdAt ?? '')
    if (byDate !== 0) return byDate
    const byName = a.name.localeCompare(b.name, 'es')
    if (byName !== 0) return byName
    return a.id.localeCompare(b.id)
  })
  const map: Record<string, string> = {}
  sorted.forEach((row, index) => {
    map[row.id] = String(index + 1).padStart(4, '0')
  })
  return map
}

function matchesSmartSearch(
  row: InventoryRow,
  query: string,
  publicId: string,
): boolean {
  const tokens = normalizeSearch(query).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true
  const nameWords = normalizeSearch(row.name).split(/\s+/).filter(Boolean)
  const idNorm = normalizeSearch(publicId)
  const idBare = String(Number(publicId) || '')
  return tokens.every((token) => {
    if (nameWords.some((word) => tokenHitsWord(token, word))) return true
    if (!idNorm) return false
    if (/^\d+$/.test(token)) {
      const padded = token.padStart(4, '0')
      return (
        idNorm === token ||
        idNorm === padded ||
        idBare === String(Number(token)) ||
        idNorm.startsWith(token)
      )
    }
    return idNorm === token || idNorm.startsWith(token)
  })
}

function tokenHitsWord(token: string, word: string): boolean {
  if (word === token) return true
  if (/^\d+$/.test(token) && word.includes(token)) return true
  if (!word.startsWith(token)) return false
  if (token.length >= 5) return true
  return word.length - token.length <= 2
}

function countAdvancedStockFilters(opts: {
  filterCategoryId: string
  lotFilter: string
  filterAvailability: AvailabilityFilter
  filterBehavior: BehaviorFilter
  filterExpiry: ExpiryFilter
  showStats: boolean
}): number {
  return [
    opts.filterCategoryId !== '',
    opts.lotFilter.trim() !== '',
    opts.filterAvailability !== '',
    opts.filterBehavior !== '',
    opts.filterExpiry !== '',
    opts.showStats,
  ].filter(Boolean).length
}

function isLiquorBottleRow(row: InventoryRow): boolean {
  return row.unit === 'botella' || row.bottleMl != null || Boolean(row.liquorFamily)
}

function formatStockQty(row: InventoryRow): string {
  const n = Number(row.quantity)
  if (!Number.isFinite(n)) return String(row.quantity)
  if (isLiquorBottleRow(row)) {
    const rounded = Math.round(n * 100) / 100
    return Number.isInteger(rounded) ? String(rounded) : String(rounded)
  }
  return String(row.quantity)
}

function bogotaToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
  }).format(new Date())
}

function addDays(day: string, days: number): string {
  const base = new Date(`${day}T00:00:00.000Z`)
  base.setUTCDate(base.getUTCDate() + days)
  return base.toISOString().slice(0, 10)
}

function seedProductReport(
  row: InventoryRow,
  days: number,
): InventoryProductReport {
  const quantity = Number(row.quantity)
  const unitCost = Number(row.unitCost)
  const minStock = row.minStock == null ? null : Number(row.minStock)
  const expiresAt = row.expiresAt?.slice(0, 10) ?? null
  const today = bogotaToday()
  return {
    item: row,
    snapshot: {
      quantity,
      unit: row.unit,
      unitCost,
      stockValue: quantity * unitCost,
      minStock,
      belowMinimum: minStock != null && quantity <= minStock,
      depleted: quantity <= 0,
      expiresAt,
      expiryStatus: expiryTone(expiresAt, row.shelfLifeDays),
      shelfLifeDays: row.shelfLifeDays ?? null,
      daysCover: null,
      dailyUse: 0,
      bottleMl: row.bottleMl ?? null,
      bottleCount: row.bottleCount ?? null,
    },
    period: {
      days,
      from: addDays(today, -(days - 1)),
      to: today,
      received: 0,
      consumedViaSales: 0,
      waste: 0,
      inQty: 0,
      outQty: 0,
    },
    trend: [],
    recentMoves: [],
    recipes: [],
  }
}

function expirySoonDays(shelfLifeDays?: number | null): number {
  if (shelfLifeDays == null || shelfLifeDays <= 0) return 7
  if (shelfLifeDays <= 7) return 2
  if (shelfLifeDays <= 30) return 5
  if (shelfLifeDays <= 180) return 14
  return 30
}

function expiryTone(
  expiresAt: string | null | undefined,
  shelfLifeDays?: number | null,
): 'expired' | 'soon' | 'ok' | null {
  const day = expiresAt?.slice(0, 10) ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const today = bogotaToday()
  if (day < today) return 'expired'
  if (day <= addDays(today, expirySoonDays(shelfLifeDays))) return 'soon'
  return 'ok'
}

function stockUnitLabel(row: InventoryRow): string {
  if (isLiquorBottleRow(row)) return 'bot'
  return row.unit
}

function daysUntilExpiry(expiresAt?: string | null): number | null {
  const day = expiresAt?.slice(0, 10) ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const today = bogotaToday()
  const start = new Date(`${today}T00:00:00.000Z`).getTime()
  const end = new Date(`${day}T00:00:00.000Z`).getTime()
  return Math.round((end - start) / 86_400_000)
}

function expiryHint(expiresAt?: string | null): string {
  const days = daysUntilExpiry(expiresAt)
  if (days == null) return 'Sin fecha'
  if (days < 0) {
    const ago = Math.abs(days)
    return ago === 1 ? 'Venció ayer' : `Venció hace ${ago} días`
  }
  if (days === 0) return 'Vence hoy'
  if (days === 1) return 'Vence mañana'
  return `Quedan ${days} días`
}

function inventoryTypeLabel(behavior?: string | null): string {
  return behavior === 'CAPITAL_ASSET' ? 'Activo' : 'Insumo'
}

function num(v: string | number | null | undefined): number {
  const n = parseFloat(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : NaN
}

function formatCOP(value: string | number): string {
  const n = num(value)
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(n)
}

function isAvailable(qty: string | number | null | undefined): boolean {
  const q = num(qty)
  return Number.isFinite(q) && q > 0
}

/** Valor en celdas de movimiento: ausente → —; cero → 0; resto formateado. */
function fmtMovCell(n: number | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—'
  if (n === 0) return '0'
  return n % 1 === 0 ? String(n) : n.toFixed(2).replace(/\.?0+$/, '')
}

function MovementSummaryCell({ st }: { st?: InventoryMovementStats }) {
  if (!st) {
    return <span className="mov-summary mov-summary--na">—</span>
  }
  const items: {
    id: string
    lab: string
    tip: string
    v: number | undefined
  }[] = [
    { id: 'ent', lab: 'Ent', tip: 'Entradas (IN)', v: st.received },
    {
      id: 'sal',
      lab: 'Sal',
      tip: 'Salidas acumuladas (SALE + OUT)',
      v: st.consumedTotal,
    },
    { id: 'mer', lab: 'Mer', tip: 'Merma (WASTE)', v: st.waste },
    { id: 'aju', lab: 'Aju', tip: 'Ajuste (ADJUSTMENT)', v: st.adjustment },
  ]
  return (
    <div
      className="mov-summary"
      role="group"
      aria-label="Movimientos acumulados por tipo"
    >
      {items.map((x) => {
        const text = fmtMovCell(x.v)
        const emptyish = text === '—' || text === '0'
        return (
          <div
            key={x.id}
            className="mov-summary__item"
            title={`${x.tip}: ${text}`}
          >
            <span className="mov-summary__lab">{x.lab}</span>
            <span
              className={
                emptyish
                  ? 'mov-summary__val mov-summary__val--soft'
                  : 'mov-summary__val'
              }
            >
              {text}
            </span>
          </div>
        )
      })}
    </div>
  )
}

type Draft = {
  name: string
  categoryId: string
  quantity: string
  unit: string
  unitCost: string
  supplier: string
  lot: string
  minStock: string
  bottleMl: string
  expiresAt: string
  shelfLifeDays: string
  traceModifiedLocal: string
  behavior: 'CONSUMABLE' | 'CAPITAL_ASSET'
}

function emptyDraft(cats: CategoryRef[]): Draft {
  return {
    name: '',
    categoryId: cats[0]?.id ?? '',
    quantity: '0',
    unit: '',
    unitCost: '0',
    supplier: '',
    lot: '',
    minStock: '',
    bottleMl: '',
    expiresAt: '',
    shelfLifeDays: '',
    traceModifiedLocal: '',
    behavior: 'CONSUMABLE',
  }
}

function rowToDraft(r: InventoryRow): Draft {
  return {
    name: r.name,
    categoryId: r.categoryId,
    quantity: formatStockQty(r),
    unit: r.unit,
    unitCost: String(r.unitCost),
    supplier: r.supplier ?? '',
    lot: r.lot ?? '',
    minStock: r.minStock != null ? String(r.minStock) : '',
    bottleMl: r.bottleMl != null ? String(r.bottleMl) : '',
    expiresAt: r.expiresAt?.slice(0, 10) ?? '',
    shelfLifeDays: r.shelfLifeDays != null ? String(r.shelfLifeDays) : '',
    traceModifiedLocal: isoInstantToDatetimeLocalValue(r.traceModifiedAt),
    behavior: r.behavior === 'CAPITAL_ASSET' ? 'CAPITAL_ASSET' : 'CONSUMABLE',
  }
}

export function InventoryManager({ baseUrl }: { baseUrl: string }) {
  const isMobileFilters = useMatchMedia(MOBILE_FILTER_BREAKPOINT)
  const isCompactStock = useMatchMedia('(max-width: 959px)')
  const [stockView, setStockView] = useState<StockViewMode>(readStockView)
  const { rowClass, panelClass, runPanelRemove, flashSaved } = useEntityActionAnimation()
  const [categories, setCategories] = useState<CategoryRef[]>([])
  const [catError, setCatError] = useState<string | null>(null)

  const [list, setList] = useState<InventoryRow[]>([])
  const [meta, setMeta] = useState<{
    page: number
    limit: number
    total: number
    hasNextPage: boolean
  } | null>(null)
  const [page, setPage] = useState(1)
  const [filterCategoryId, setFilterCategoryId] = useState('')
  const [filterAvailability, setFilterAvailability] =
    useState<AvailabilityFilter>('')
  const [filterBehavior, setFilterBehavior] = useState<BehaviorFilter>('')
  const [filterExpiry, setFilterExpiry] = useState<ExpiryFilter>('')
  const [nameFilter, setNameFilter] = useState('')
  const [searchPopupOpen, setSearchPopupOpen] = useState(false)
  const [stockIdCatalog, setStockIdCatalog] = useState<InventoryRow[]>([])
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false)
  const [expandedStockIds, setExpandedStockIds] = useState<Record<string, boolean>>(
    {},
  )
  const [qtyEdits, setQtyEdits] = useState<Record<string, string>>({})
  const [expiryEdits, setExpiryEdits] = useState<Record<string, string>>({})
  const [shelfLifeEdits, setShelfLifeEdits] = useState<Record<string, string>>(
    {},
  )
  const [rowSavingId, setRowSavingId] = useState<string | null>(null)
  const [showStats, setShowStats] = useState(false)
  const [lotFilter, setLotFilter] = useState('')
  const [lotFilterDebounced, setLotFilterDebounced] = useState('')
  const [loading, setLoading] = useState(false)
  const [listError, setListError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [wasteQty, setWasteQty] = useState('')
  const [wasteNote, setWasteNote] = useState('')
  const [countQty, setCountQty] = useState('')
  /** Fila con `includeStats` al editar (agregados de movimientos). */
  const [selectedRowFull, setSelectedRowFull] = useState<InventoryRow | null>(
    null,
  )
  const [panelTab, setPanelTab] = useState<'report' | 'edit'>('report')
  const [productReport, setProductReport] =
    useState<InventoryProductReport | null>(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportDays, setReportDays] = useState(14)

  const [lotByCode, setLotByCode] = useState<Map<string, PurchaseLotRow> | null>(
    null,
  )
  const [lotIndexError, setLotIndexError] = useState<string | null>(null)
  const [dupCount, setDupCount] = useState(0)
  const [dupBusy, setDupBusy] = useState(false)
  const [dupMsg, setDupMsg] = useState<string | null>(null)
  const [listNonce, setListNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    // Diferir el mapa código->lote para priorizar el render inicial de inventario.
    const timer = window.setTimeout(() => {
      setLotIndexError(null)
      fetchPurchaseLotsCodeIndex(baseUrl)
        .then((m) => {
          if (!cancelled) {
            setLotByCode(m)
            setLotIndexError(null)
          }
        })
        .catch((e: Error) => {
          if (!cancelled) {
            setLotByCode(null)
            setLotIndexError(e.message)
          }
        })
    }, 1200)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [baseUrl])

  const refreshDuplicates = useCallback(() => {
    fetchInventoryDuplicates(baseUrl)
      .then((res) => setDupCount(res.extraItems))
      .catch(() => setDupCount(0))
  }, [baseUrl])

  useEffect(() => {
    refreshDuplicates()
  }, [refreshDuplicates])

  const refreshLotIndex = useCallback(() => {
    fetchPurchaseLotsCodeIndex(baseUrl)
      .then((m) => {
        setLotByCode(m)
        setLotIndexError(null)
      })
      .catch((e: Error) => {
        setLotIndexError(e.message)
      })
  }, [baseUrl])

  useEffect(() => {
    const t = window.setTimeout(() => setLotFilterDebounced(lotFilter), 320)
    return () => window.clearTimeout(t)
  }, [lotFilter])

  useEffect(() => {
    setPage(1)
  }, [filterCategoryId, filterAvailability, filterBehavior, filterExpiry, lotFilterDebounced])

  const inventoryListQuery = useMemo(
    () => ({
      categoryId: filterCategoryId || undefined,
      includeStats: showStats,
      availability:
        filterAvailability === 'available' || filterAvailability === 'depleted'
          ? filterAvailability
          : undefined,
      lot: lotFilterDebounced.trim() || undefined,
      view: 'stock' as const,
      behavior:
        filterBehavior === 'CONSUMABLE' || filterBehavior === 'CAPITAL_ASSET'
          ? filterBehavior
          : undefined,
      expiry:
        filterExpiry === 'expired' || filterExpiry === 'soon'
          ? filterExpiry
          : undefined,
    }),
    [
      filterCategoryId,
      filterAvailability,
      lotFilterDebounced,
      showStats,
      filterBehavior,
      filterExpiry,
    ],
  )

  useEffect(() => {
    let cancelled = false
    fetchInventoryCategories(baseUrl)
      .then((c) => {
        if (!cancelled) {
          setCategories(c.sort((a, b) => a.name.localeCompare(b.name, 'es')))
          setCatError(null)
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setCatError(e.message)
      })
    return () => {
      cancelled = true
    }
  }, [baseUrl])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setListError(null)
    fetchInventoryItems(baseUrl, {
      page,
      limit: LIMIT,
      signal: controller.signal,
      ...inventoryListQuery,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setList(res.data)
          setMeta(res.meta)
        }
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setListError(e.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => {
      controller.abort()
    }
  }, [baseUrl, page, inventoryListQuery, listNonce])

  useEffect(() => {
    const unfiltered =
      !filterCategoryId &&
      !filterAvailability &&
      !filterBehavior &&
      !filterExpiry &&
      !lotFilterDebounced
    if (unfiltered && list.length > 0) setStockIdCatalog(list)
  }, [
    list,
    filterCategoryId,
    filterAvailability,
    filterBehavior,
    filterExpiry,
    lotFilterDebounced,
  ])

  const openSearchPopup = useCallback(() => {
    setSearchPopupOpen(true)
  }, [])

  const closeSearchPopup = useCallback(() => {
    setSearchPopupOpen(false)
  }, [])

  useEffect(() => {
    if (!searchPopupOpen) return
    const t = window.setTimeout(() => nameFilterInputRef.current?.focus(), 20)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSearchPopup()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [searchPopupOpen, closeSearchPopup])

  const openCreate = useCallback(() => {
    setCreating(true)
    setSelectedId(null)
    setSelectedRowFull(null)
    setProductReport(null)
    setReportError(null)
    setPanelTab('edit')
    setDraft(emptyDraft(categories))
    setSaveError(null)
  }, [categories])

  const loadProductReport = useCallback(
    async (id: string, days = reportDays) => {
      setReportLoading(true)
      setReportError(null)
      try {
        const report = await fetchInventoryReport(baseUrl, id, { days })
        setProductReport(report)
        setSelectedRowFull(report.item)
        setDraft(rowToDraft(report.item))
        return report
      } catch (e) {
        setReportError((e as Error).message)
        return null
      } finally {
        setReportLoading(false)
      }
    },
    [baseUrl, reportDays],
  )

  const openEdit = useCallback(
    async (row: InventoryRow) => {
      setCreating(false)
      setSelectedId(row.id)
      setSaveError(null)
      setPanelTab('report')
      setDraft(rowToDraft(row))
      setSelectedRowFull(row)
      setProductReport(seedProductReport(row, reportDays))
      setReportError(null)
      const report = await loadProductReport(row.id, reportDays)
      if (!report) {
        try {
          const full = await fetchInventoryItem(baseUrl, row.id, {
            includeStats: true,
          })
          setDraft(rowToDraft(full))
          setSelectedRowFull(full)
        } catch {
          setSelectedRowFull(row)
        }
      }
    },
    [baseUrl, loadProductReport, reportDays],
  )

  const revealStockItem = useCallback(
    (row: InventoryRow) => {
      setSearchPopupOpen(false)
      setNameFilter('')
      setSelectedId(row.id)
      setExpandedStockIds((prev) => ({ ...prev, [row.id]: true }))
      setStockView('cards')
      persistStockView('cards')
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document
            .querySelector(`[data-stock-id="${row.id}"]`)
            ?.scrollIntoView({ block: 'center', behavior: 'auto' })
        })
      })
    },
    [],
  )

  const closePanel = useCallback(() => {
    setSelectedId(null)
    setCreating(false)
    setDraft(null)
    setSelectedRowFull(null)
    setProductReport(null)
    setReportError(null)
    setPanelTab('report')
    setSaveError(null)
  }, [])

  const save = useCallback(async () => {
    if (!draft) return
    const quantity = parseFloat(draft.quantity.replace(',', '.'))
    const unitCost = parseFloat(draft.unitCost.replace(',', '.'))
    const minStockRaw = draft.minStock.trim()
    const minStock =
      minStockRaw === '' ? undefined : parseFloat(minStockRaw.replace(',', '.'))

    if (!draft.name.trim()) {
      setSaveError('El nombre es obligatorio.')
      return
    }
    if (!draft.categoryId) {
      setSaveError('Elige una categoría.')
      return
    }
    if (!Number.isFinite(quantity) || quantity < 0) {
      setSaveError('Cantidad inválida.')
      return
    }
    if (!draft.unit.trim()) {
      setSaveError('La unidad es obligatoria.')
      return
    }
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      setSaveError('Costo unitario inválido.')
      return
    }
    if (
      minStockRaw !== '' &&
      (!Number.isFinite(minStock) || (minStock as number) < 0)
    ) {
      setSaveError('Stock mínimo inválido.')
      return
    }
    const shelfLifeRaw = draft.shelfLifeDays.trim()
    if (
      shelfLifeRaw !== '' &&
      (!Number.isInteger(Number(shelfLifeRaw)) || Number(shelfLifeRaw) < 1)
    ) {
      setSaveError('Límite de vida útil inválido.')
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      if (creating) {
        await createInventoryItem(baseUrl, {
          name: draft.name.trim(),
          categoryId: draft.categoryId,
          quantity,
          unit: draft.unit.trim(),
          unitCost,
          supplier: draft.supplier.trim() || undefined,
          lot: draft.lot.trim() || undefined,
          minStock,
          expiresAt: draft.expiresAt.trim() || null,
          shelfLifeDays: draft.shelfLifeDays.trim()
            ? Number(draft.shelfLifeDays)
            : null,
          bottleMl: draft.bottleMl.trim()
            ? Number(draft.bottleMl)
            : undefined,
          behavior: draft.behavior,
        })
      } else if (selectedId) {
        await updateInventoryItem(baseUrl, selectedId, {
          name: draft.name.trim(),
          categoryId: draft.categoryId,
          quantity,
          unit:
            draft.unit.trim() === 'botella'
              ? selectedRowFull?.unit ?? draft.unit.trim()
              : draft.unit.trim(),
          asBottles: draft.unit.trim() === 'botella',
          bottleMl: draft.bottleMl.trim()
            ? Number(draft.bottleMl)
            : undefined,
          unitCost,
          supplier: draft.supplier.trim() || undefined,
          lot: draft.lot.trim() || undefined,
          minStock,
          expiresAt: draft.expiresAt.trim() || null,
          shelfLifeDays: draft.shelfLifeDays.trim()
            ? Number(draft.shelfLifeDays)
            : null,
          behavior: draft.behavior,
          traceModifiedAt: datetimeLocalValueToIsoUtcOrNull(
            draft.traceModifiedLocal,
          ),
        })
      }
      closePanel()
      setPage(1)
      const res = await fetchInventoryItems(baseUrl, {
        page: 1,
        limit: LIMIT,
        ...inventoryListQuery,
      })
      setList(res.data)
      setMeta(res.meta)
      refreshLotIndex()
      if (selectedId) flashSaved(selectedId)
    } catch (e) {
      setSaveError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }, [
    baseUrl,
    closePanel,
    creating,
    draft,
    inventoryListQuery,
    refreshLotIndex,
    selectedId,
  ])

  const remove = useCallback(async () => {
    if (!selectedId) return
    if (
      !window.confirm(
        '¿Archivar este ítem de inventario? No podrá usarse en recetas nuevas.',
      )
    )
      return
    setSaving(true)
    setSaveError(null)
    try {
      await runPanelRemove(async () => {
        await deleteInventoryItem(baseUrl, selectedId)
      })
      closePanel()
      const res = await fetchInventoryItems(baseUrl, {
        page,
        limit: LIMIT,
        ...inventoryListQuery,
      })
      setList(res.data)
      setMeta(res.meta)
    } catch (e) {
      setSaveError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }, [baseUrl, closePanel, flashSaved, inventoryListQuery, page, runPanelRemove, selectedId])

  const panelOpen = creating || selectedId !== null

  useEffect(() => {
    if (!panelOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [closePanel, panelOpen])

  useEffect(() => {
    const onView = () => closePanel()
    window.addEventListener('vos:app-view', onView)
    return () => window.removeEventListener('vos:app-view', onView)
  }, [closePanel])

  useEffect(() => {
    if (!panelOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [panelOpen])

  const totalPages =
    meta && meta.limit > 0 ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1
  const pageDots = paginationDots(page, totalPages)

  const draftMatchedLot = useMemo(() => {
    if (!draft) return undefined
    const code = draft.lot.trim()
    if (!code) return undefined
    if (
      !creating &&
      selectedRowFull?.purchaseLot &&
      selectedRowFull.purchaseLot.code?.trim() === code
    ) {
      return selectedRowFull.purchaseLot
    }
    if (lotByCode) return lotByCode.get(code)
    return undefined
  }, [creating, draft, lotByCode, selectedRowFull])

  const lowStockIds = useMemo(() => {
    const s = new Set<string>()
    for (const r of list) {
      if (r.stats?.belowMinimum === true) {
        s.add(r.id)
        continue
      }
      if (r.stats?.belowMinimum === false) continue
      const q = num(r.quantity)
      const m = num(r.minStock)
      if (Number.isFinite(q) && Number.isFinite(m) && q <= m) s.add(r.id)
    }
    return s
  }, [list])

  const inventorySummaryItems = useMemo((): SectionSummaryItem[] => {
    let available = 0
    let consumed = 0
    let low = 0
    for (const r of list) {
      if (isAvailable(r.quantity)) available++
      else consumed++
      if (lowStockIds.has(r.id)) low++
    }
    const items: SectionSummaryItem[] = []
    if (meta != null) {
      items.push({
        label: 'Coinciden',
        value: meta.total,
        title: 'Ítems que cumplen búsqueda y categoría',
      })
    }
    items.push(
      {
        label: 'Página',
        value: list.length,
        title: 'Filas en esta página',
      },
      {
        label: 'Disponible',
        value: available,
        title: 'Cantidad mayor que 0 en esta página',
      },
      {
        label: 'En cero',
        value: consumed,
        title: 'Productos con cantidad 0 en esta página',
      },
      {
        label: 'Bajo mín.',
        value: low,
        title: 'Alerta de stock mínimo en esta página',
      },
    )
    return items
  }, [list, lowStockIds, meta])

  const stockPublicIds = useMemo(
    () => assignStockPublicIds(stockIdCatalog.length > 0 ? stockIdCatalog : list),
    [stockIdCatalog, list],
  )

  const publicIdOf = useCallback(
    (id: string) => stockPublicIds[id] ?? '----',
    [stockPublicIds],
  )

  const visibleList = list

  const searchResults = useMemo(() => {
    const query = nameFilter.trim()
    if (!query) return []
    return list.filter((row) =>
      matchesSmartSearch(row, query, stockPublicIds[row.id] ?? ''),
    )
  }, [list, nameFilter, stockPublicIds])

  const advancedFilterCount = useMemo(
    () =>
      countAdvancedStockFilters({
        filterCategoryId,
        lotFilter,
        filterAvailability,
        filterBehavior,
        filterExpiry,
        showStats,
      }),
    [
      filterCategoryId,
      lotFilter,
      filterAvailability,
      filterBehavior,
      filterExpiry,
      showStats,
    ],
  )

  const clearStockFilters = useCallback(() => {
    setFilterCategoryId('')
    setFilterAvailability('')
    setLotFilter('')
    setFilterBehavior('')
    setFilterExpiry('')
    setNameFilter('')
    setShowStats(false)
    setSearchPopupOpen(false)
  }, [])

  const lotFilterInputRef = useRef<HTMLInputElement>(null)
  const nameFilterInputRef = useRef<HTMLInputElement>(null)
  const qtySaveTimers = useRef<Record<string, number>>({})
  const shelfLifeSaveTimers = useRef<Record<string, number>>({})

  const patchInventoryRow = useCallback(
    async (
      row: InventoryRow,
      patch: {
        quantity?: number
        behavior?: 'CONSUMABLE' | 'CAPITAL_ASSET'
        expiresAt?: string | null
        shelfLifeDays?: number | null
        asBottles?: boolean
      },
    ) => {
      setRowSavingId(row.id)
      setListError(null)
      try {
        const updated = await updateInventoryItem(baseUrl, row.id, patch)
        setList((prev) =>
          prev.map((item) =>
            item.id === row.id
              ? {
                  ...item,
                  quantity: updated.quantity,
                  behavior: updated.behavior ?? patch.behavior ?? item.behavior,
                  expiresAt:
                    updated.expiresAt !== undefined
                      ? updated.expiresAt
                      : patch.expiresAt !== undefined
                        ? patch.expiresAt
                        : item.expiresAt,
                  shelfLifeDays:
                    updated.shelfLifeDays !== undefined
                      ? updated.shelfLifeDays
                      : patch.shelfLifeDays !== undefined
                        ? patch.shelfLifeDays
                        : item.shelfLifeDays,
                }
              : item,
          ),
        )
        setQtyEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        setExpiryEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        setShelfLifeEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        flashSaved(row.id)
      } catch (e) {
        setListError((e as Error).message)
      } finally {
        setRowSavingId(null)
      }
    },
    [baseUrl, flashSaved],
  )

  const commitQuantity = useCallback(
    (row: InventoryRow, rawValue: string) => {
      const pending = qtySaveTimers.current[row.id]
      if (pending) {
        window.clearTimeout(pending)
        delete qtySaveTimers.current[row.id]
      }
      const raw = rawValue.replace(',', '.').trim()
      const n = parseFloat(raw)
      if (!Number.isFinite(n) || n < 0) {
        setQtyEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        return
      }
      if (n === num(row.quantity)) {
        setQtyEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        return
      }
      void patchInventoryRow(row, {
        quantity: n,
        asBottles: isLiquorBottleRow(row),
      })
    },
    [patchInventoryRow],
  )

  const bumpQuantity = useCallback(
    (row: InventoryRow, delta: number) => {
      const current = num(qtyEdits[row.id] ?? formatStockQty(row))
      const base = Number.isFinite(current) ? current : num(row.quantity)
      const next = Math.max(0, Math.round((base + delta) * 100) / 100)
      const value = Number.isInteger(next) ? String(next) : String(next)
      setQtyEdits((prev) => ({ ...prev, [row.id]: value }))
      commitQuantity(row, value)
    },
    [commitQuantity, qtyEdits],
  )

  const commitShelfLife = useCallback(
    (row: InventoryRow, rawValue: string) => {
      const raw = rawValue.trim()
      const current = row.shelfLifeDays != null ? String(row.shelfLifeDays) : ''
      if (raw === current) {
        setShelfLifeEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        return
      }
      if (!raw) {
        void patchInventoryRow(row, { shelfLifeDays: null, expiresAt: null })
        return
      }
      const days = Number(raw)
      if (!Number.isInteger(days) || days < 1) {
        setShelfLifeEdits((prev) => {
          const next = { ...prev }
          delete next[row.id]
          return next
        })
        return
      }
      void patchInventoryRow(row, {
        shelfLifeDays: days,
        expiresAt: addDays(bogotaToday(), days),
      })
    },
    [patchInventoryRow],
  )

  const queueShelfLifeSave = useCallback(
    (row: InventoryRow, rawValue: string) => {
      const pending = shelfLifeSaveTimers.current[row.id]
      if (pending) window.clearTimeout(pending)
      shelfLifeSaveTimers.current[row.id] = window.setTimeout(() => {
        commitShelfLife(row, rawValue)
      }, 450)
    },
    [commitShelfLife],
  )

  return (
    <div className="products-layout">
      <div className="products-list-pane page-pane--floating-gear-dock">
        {!isMobileFilters && (
          <div className="page-intro inventory-stock-head">
            <h2 className="page-title">Stock</h2>
            <div className="inventory-stock-head__actions">
                {isCompactStock ? (
                <SectionSummaryDeck
                  section="inventory"
                  items={inventorySummaryItems}
                  loading={loading}
                />
                ) : null}
                <button
                  type="button"
                  className="inventory-stock-head__icon"
                  onClick={openSearchPopup}
                  aria-label="Buscar por nombre o ID"
                  title="Buscar"
                >
                  <Search className="h-4 w-4" strokeWidth={2} aria-hidden />
                </button>
                <div
                  className="view-toggle view-toggle--compact inventory-stock-view-toggle"
                  role="tablist"
                  aria-label="Vista de stock"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={stockView === 'table'}
                    className={stockView === 'table' ? 'active' : ''}
                    onClick={() => {
                      setStockView('table')
                      persistStockView('table')
                    }}
                  >
                    Tabla
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={stockView === 'cards'}
                    className={stockView === 'cards' ? 'active' : ''}
                    onClick={() => {
                      setStockView('cards')
                      persistStockView('cards')
                    }}
                  >
                    Tarjetas
                  </button>
                </div>
            </div>
          </div>
        )}

        {isMobileFilters ? (
          <>
                    <div className="page-intro inventory-stock-head">
                      <h2 className="page-title">Stock</h2>
                      <div className="inventory-stock-head__actions">
                        <SectionSummaryDeck
                          section="inventory"
                          items={inventorySummaryItems}
                          loading={loading}
                        />
                        <button
                          type="button"
                          className="inventory-stock-head__icon"
                          onClick={openSearchPopup}
                          aria-label="Buscar por nombre o ID"
                          title="Buscar"
                        >
                          <Search className="h-4 w-4" strokeWidth={2} aria-hidden />
                        </button>
                        <div
                          className="view-toggle view-toggle--compact inventory-stock-view-toggle"
                          role="tablist"
                          aria-label="Vista de stock"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={stockView === 'table'}
                            className={stockView === 'table' ? 'active' : ''}
                            onClick={() => {
                              setStockView('table')
                              persistStockView('table')
                            }}
                          >
                            Tabla
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={stockView === 'cards'}
                            className={stockView === 'cards' ? 'active' : ''}
                            onClick={() => {
                              setStockView('cards')
                              persistStockView('cards')
                            }}
                          >
                            Tarjetas
                          </button>
                        </div>
                      </div>
                    </div>
                    <div
                      className="inventory-stock-fab"
                      role="toolbar"
                      aria-label="Acciones de stock"
                    >
                      <FloatingGearFabDockAdd
                        title="Nuevo ítem"
                        ariaLabel="Nuevo ítem"
                        onClick={openCreate}
                      />
                    </div>
          </>
        ) : null}
        <div className="inventory-filter-bar inventory-filter-bar--stock">
          <div className="inventory-stock-search">
            <button
              type="button"
              className={`btn-secondary btn-compact inventory-stock-search__advanced${
                advancedFiltersOpen || advancedFilterCount > 0 ? ' is-active' : ''
              }`}
              aria-expanded={advancedFiltersOpen}
              aria-controls="inventory-stock-advanced"
              onClick={() => setAdvancedFiltersOpen((open) => !open)}
            >
              Avanzado
              {advancedFilterCount > 0 ? (
                <span className="inventory-stock-search__badge">
                  {advancedFilterCount}
                </span>
              ) : null}
            </button>
          </div>
          {advancedFiltersOpen ? (
            <div
              id="inventory-stock-advanced"
              className="inventory-stock-advanced"
            >
              <div className="inventory-filter-bar__controls">
                <label className="inventory-filter">
                  <span className="inventory-filter__label">Tipo</span>
                  <select
                    className="inventory-filter__input"
                    value={filterBehavior}
                    onChange={(e) =>
                      setFilterBehavior(e.target.value as BehaviorFilter)
                    }
                    aria-label="Filtrar por tipo"
                  >
                    <option value="">Todos</option>
                    <option value="CONSUMABLE">Insumo</option>
                    <option value="CAPITAL_ASSET">Activo</option>
                  </select>
                </label>
                <label className="inventory-filter">
                  <span className="inventory-filter__label">Categoría</span>
                  <select
                    className="inventory-filter__input"
                    value={filterCategoryId}
                    onChange={(e) => setFilterCategoryId(e.target.value)}
                    aria-label="Filtrar por categoría"
                  >
                    <option value="">Todas</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} title={c.name}>
                        {inventoryCategoryLabel(c.name)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inventory-filter">
                  <span className="inventory-filter__label">Lote</span>
                  <input
                    ref={lotFilterInputRef}
                    className="inventory-filter__input"
                    type="search"
                    placeholder="Código…"
                    value={lotFilter}
                    onChange={(e) => setLotFilter(e.target.value)}
                    aria-label="Filtrar por código de lote"
                  />
                </label>
                <label className="inventory-filter">
                  <span className="inventory-filter__label">Estado</span>
                  <select
                    className="inventory-filter__input"
                    value={filterAvailability}
                    onChange={(e) =>
                      setFilterAvailability(e.target.value as AvailabilityFilter)
                    }
                    aria-label="Filtrar por estado de stock"
                  >
                    <option value="">Todos</option>
                    <option value="available">Disponible</option>
                    <option value="depleted">En cero</option>
                  </select>
                </label>
                <label className="inventory-filter">
                  <span className="inventory-filter__label">Vence</span>
                  <select
                    className="inventory-filter__input"
                    value={filterExpiry}
                    onChange={(e) =>
                      setFilterExpiry(e.target.value as ExpiryFilter)
                    }
                    aria-label="Filtrar por vencimiento"
                  >
                    <option value="">Todos</option>
                    <option value="soon">Por vencer</option>
                    <option value="expired">Vencidos</option>
                  </select>
                </label>
                <label className="inventory-filter">
                  <span className="inventory-filter__label">Métricas</span>
                  <select
                    className="inventory-filter__input"
                    value={showStats ? 'on' : 'off'}
                    onChange={(e) => setShowStats(e.target.value === 'on')}
                    aria-label="Cargar estadísticas de movimientos"
                  >
                    <option value="off">Resumen</option>
                    <option value="on">Detalle</option>
                  </select>
                </label>
              </div>
              <div className="inventory-filter-bar__actions">
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={clearStockFilters}
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {!isMobileFilters && isCompactStock && (
          <div
            className="inventory-stock-fab"
            role="toolbar"
            aria-label="Acciones de stock"
          >
            <FloatingGearFabDockAdd
              title="Nuevo ítem"
              ariaLabel="Nuevo ítem"
              onClick={openCreate}
            />
          </div>
        )}

        {!isMobileFilters && !isCompactStock && (
          <FloatingGearFab
            navAriaLabel="Productos"
            menuToggleTitleClosed="Configuración del listado"
            menuToggleTitleOpen="Cerrar menú"
            ariaLabelMenuClosed="Abrir menú: buscar, filtros y nuevo ítem"
            ariaLabelMenuOpen="Cerrar menú de inventario"
            filterToggle={
              <button
                type="button"
                className="btn-catalog-dock-tool btn-catalog-dock-tool--search"
                onClick={openSearchPopup}
                aria-label="Buscar por nombre o ID"
                title="Buscar"
              >
                <span className="icon-mobile-search" aria-hidden />
              </button>
            }
          >
            <FloatingGearFabDockAdd
              title="Nuevo ítem"
              ariaLabel="Nuevo ítem"
              onClick={openCreate}
            />
            <SectionSummaryDeck
              section="inventory"
              items={inventorySummaryItems}
              loading={loading}
            />
          </FloatingGearFab>
        )}

        {catError && (
          <p className="banner-warn" role="status">
            Categorías: {catError}
          </p>
        )}
        {lotIndexError && (
          <p className="banner-warn" role="status">
            Respaldo de lotes (mapa código → compra): no se cargó ({lotIndexError}
            ). Si el API ya envía <code className="mono">purchaseLot</code> en
            cada ítem, la vista sigue funcionando; si no, recarga la página.
          </p>
        )}
        {dupCount > 0 ? (
          <p className="banner-warn inventory-dup-banner" role="status">
            Hay {dupCount} insumo{dupCount === 1 ? '' : 's'} repetido
            {dupCount === 1 ? '' : 's'} por compras anteriores.{' '}
            <button
              type="button"
              className="btn-secondary btn-compact"
              disabled={dupBusy}
              onClick={() => {
                if (
                  !window.confirm(
                    'Se van a unir los insumos con el mismo nombre y unidad. El stock se suma en uno solo.',
                  )
                ) {
                  return
                }
                setDupBusy(true)
                setDupMsg(null)
                void mergeInventoryDuplicates(baseUrl)
                  .then((res) => {
                    setDupMsg(
                      `Se unieron ${res.mergedGroups} grupos y se archivaron ${res.archivedItems} repetidos.`,
                    )
                    setDupCount(0)
                    setListNonce((n) => n + 1)
                    refreshDuplicates()
                  })
                  .catch((e: Error) => setDupMsg(e.message))
                  .finally(() => setDupBusy(false))
              }}
            >
              {dupBusy ? 'Uniendo…' : 'Unir repetidos'}
            </button>
          </p>
        ) : null}
        {dupMsg ? (
          <p className="muted small" role="status">
            {dupMsg}
          </p>
        ) : null}
        {listError && (
          <p className="error" role="alert">
            {listError}
          </p>
        )}
        {loading && list.length === 0 && (
          <p className="vos-save-status" role="status">
            <span className="vos-spinner" aria-hidden />
            Cargando inventario…
          </p>
        )}

        {visibleList.length > 0 && isCompactStock && stockView === 'table' && (
          <div className="inventory-stock-table-wrap">
            <table className="inventory-stock-table">
              <thead>
                <tr>
                  <th className="col-name">Ítem</th>
                  <th className="num col-qty">Cant.</th>
                  <th className="col-more" aria-label="Detalles" />
                </tr>
              </thead>
              <tbody>
                {visibleList.map((r) => {
                  const low = lowStockIds.has(r.id)
                  const available = isAvailable(r.quantity)
                  const expiry = expiryTone(r.expiresAt, r.shelfLifeDays)
                  const saving = rowSavingId === r.id
                  const expanded = Boolean(expandedStockIds[r.id])
                  const status = saving
                    ? 'Guardando'
                    : expiry === 'expired'
                      ? 'Vencido'
                      : expiry === 'soon'
                        ? 'Por vencer'
                        : available
                          ? 'Disponible'
                          : 'En cero'
                  return (
                    <Fragment key={r.id}>
                    <tr
                      data-stock-id={r.id}
                      className={`${selectedId === r.id ? 'is-active' : ''}${
                        expiry === 'expired' || low ? ' is-warn' : ''
                      }${saving ? ' is-saving' : ''}${expanded ? ' is-expanded' : ''}`}
                      aria-busy={saving}
                    >
                      <td className="col-name">
                        <button
                          type="button"
                          className="inventory-stock-table__name"
                          onClick={() => void openEdit(r)}
                        >
                          {r.name}
                        </button>
                        <span className="inventory-stock-table__meta">
                          <span
                            className={`inventory-stock-table__dot${
                              saving
                                ? ' is-saving'
                                : expiry === 'expired' || expiry === 'soon' || low
                                  ? ' is-warn'
                                  : available
                                    ? ' is-ok'
                                    : ' is-zero'
                            }`}
                            title={status}
                            aria-label={status}
                          />
                          ID {publicIdOf(r.id)}
                        </span>
                      </td>
                      <td className="num col-qty">
                        <input
                          className="inventory-qty-input mono"
                          inputMode="decimal"
                          aria-label={`Cantidad de ${r.name}`}
                          disabled={saving}
                          value={qtyEdits[r.id] ?? formatStockQty(r)}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => {
                            const value = e.target.value
                            setQtyEdits((prev) => ({
                              ...prev,
                              [r.id]: value,
                            }))
                            const pending = qtySaveTimers.current[r.id]
                            if (pending) window.clearTimeout(pending)
                            qtySaveTimers.current[r.id] = window.setTimeout(() => {
                              commitQuantity(r, value)
                            }, 450)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur()
                          }}
                          onBlur={(e) => {
                            commitQuantity(r, e.currentTarget.value)
                          }}
                        />
                      </td>
                      <td className="col-more">
                        <button
                          type="button"
                          className="inventory-stock-card__expand"
                          aria-expanded={expanded}
                          aria-label={
                            expanded
                              ? `Ocultar detalles de ${r.name}`
                              : `Ver más detalles de ${r.name}`
                          }
                          onClick={() =>
                            setExpandedStockIds((prev) => ({
                              ...prev,
                              [r.id]: !prev[r.id],
                            }))
                          }
                        >
                          <ChevronDown
                            className="h-4 w-4"
                            strokeWidth={2.2}
                            aria-hidden
                          />
                        </button>
                      </td>
                    </tr>
                    {expanded ? (
                      <tr className="inventory-stock-table__details">
                        <td colSpan={3}>
                          <p className="inventory-stock-card__details muted">
                            {inventoryCategoryLabel(r.category?.name)}
                            {r.bottleMl != null ? ` · ${r.bottleMl} ml` : ''}
                            {` · ${status}`}
                          </p>
                          <div className="inventory-stock-table__detail-fields">
                            <input
                              className={`inventory-expiry-input${
                                expiry === 'expired'
                                  ? ' inventory-expiry-input--expired'
                                  : expiry === 'soon'
                                    ? ' inventory-expiry-input--soon'
                                    : ''
                              }`}
                              type="date"
                              aria-label={`Fecha de vencimiento de ${r.name}`}
                              disabled={saving}
                              value={
                                expiryEdits[r.id] ?? r.expiresAt?.slice(0, 10) ?? ''
                              }
                              onChange={(e) => {
                                const next = e.target.value.trim()
                                setExpiryEdits((prev) => ({
                                  ...prev,
                                  [r.id]: next,
                                }))
                                const current = r.expiresAt?.slice(0, 10) ?? ''
                                if (next === current) return
                                void patchInventoryRow(r, {
                                  expiresAt: next || null,
                                })
                              }}
                            />
                            <input
                              className="inventory-shelf-input mono"
                              inputMode="numeric"
                              aria-label={`Límite de vida útil de ${r.name}`}
                              disabled={saving}
                              placeholder="—"
                              value={
                                shelfLifeEdits[r.id] ??
                                (r.shelfLifeDays != null
                                  ? String(r.shelfLifeDays)
                                  : '')
                              }
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) => {
                                const value = e.target.value
                                setShelfLifeEdits((prev) => ({
                                  ...prev,
                                  [r.id]: value,
                                }))
                                queueShelfLifeSave(r, value)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur()
                              }}
                              onBlur={(e) => {
                                const pending = shelfLifeSaveTimers.current[r.id]
                                if (pending) window.clearTimeout(pending)
                                commitShelfLife(r, e.currentTarget.value)
                              }}
                            />
                            <em
                              className={`inventory-stock-card__hint${
                                expiry === 'expired' || expiry === 'soon'
                                  ? ' is-warn'
                                  : ''
                              }`}
                            >
                              {expiryHint(expiryEdits[r.id] ?? r.expiresAt)}
                            </em>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {visibleList.length > 0 && stockView === 'cards' && (
          <div className="inventory-stock-cards">
            {visibleList.map((r) => {
              const low = lowStockIds.has(r.id)
              const available = isAvailable(r.quantity)
              const expiry = expiryTone(r.expiresAt, r.shelfLifeDays)
              const expanded = Boolean(expandedStockIds[r.id])
              return (
                <article
                  key={r.id}
                  data-stock-id={r.id}
                  className={`inventory-stock-card${
                    selectedId === r.id ? ' is-active' : ''
                  }${expiry === 'expired' || low ? ' is-warn' : ''}${
                    rowSavingId === r.id ? ' is-saving' : ''
                  }${expanded ? ' is-expanded' : ''}`}
                  aria-busy={rowSavingId === r.id}
                >
                  <div className="inventory-stock-card__top">
                    <InventoryProductMark
                      name={r.name}
                      category={r.category?.name}
                      size="sm"
                    />
                    <div className="inventory-stock-card__identity">
                      <button
                        type="button"
                        className="table-link inventory-stock-card__name"
                        onClick={() => void openEdit(r)}
                      >
                        {r.name}
                      </button>
                      <p className="inventory-stock-card__meta muted">
                        ID {publicIdOf(r.id)}
                      </p>
                    </div>
                    {rowSavingId === r.id ? (
                      <span className="vos-save-status" role="status">
                        <span className="vos-spinner" aria-hidden />
                        Guardando
                      </span>
                    ) : expiry === 'expired' ? (
                      <span className="badge badge-warn">Vencido</span>
                    ) : expiry === 'soon' ? (
                      <span className="badge badge-warn">Por vencer</span>
                    ) : available ? (
                      <span className="badge badge-ok">Disponible</span>
                    ) : (
                      <span className="badge badge-muted">En cero</span>
                    )}
                    <button
                      type="button"
                      className="inventory-stock-card__expand"
                      aria-expanded={expanded}
                      aria-label={
                        expanded
                          ? `Ocultar detalles de ${r.name}`
                          : `Ver más detalles de ${r.name}`
                      }
                      onClick={() =>
                        setExpandedStockIds((prev) => ({
                          ...prev,
                          [r.id]: !prev[r.id],
                        }))
                      }
                    >
                      <ChevronDown
                        className="h-4 w-4"
                        strokeWidth={2.2}
                        aria-hidden
                      />
                    </button>
                  </div>
                  <div className="inventory-stock-card__fields">
                    <label className="inventory-stock-card__field inventory-stock-card__field--qty">
                      <span className="sr-only">Cantidad</span>
                      <div className="inventory-qty-stepper">
                        <button
                          type="button"
                          className="inventory-qty-stepper__btn"
                          aria-label={`Restar cantidad de ${r.name}`}
                          disabled={
                            rowSavingId === r.id ||
                            num(qtyEdits[r.id] ?? formatStockQty(r)) <= 0
                          }
                          onClick={() => bumpQuantity(r, -1)}
                        >
                          <Minus className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                        </button>
                        <div className="inventory-qty-stepper__value">
                          <input
                            className="inventory-qty-input mono"
                            inputMode="decimal"
                            aria-label={`Cantidad de ${r.name}`}
                            disabled={rowSavingId === r.id}
                            value={qtyEdits[r.id] ?? formatStockQty(r)}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) => {
                              const value = e.target.value
                              setQtyEdits((prev) => ({
                                ...prev,
                                [r.id]: value,
                              }))
                              const pending = qtySaveTimers.current[r.id]
                              if (pending) window.clearTimeout(pending)
                              qtySaveTimers.current[r.id] = window.setTimeout(() => {
                                commitQuantity(r, value)
                              }, 450)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur()
                            }}
                            onBlur={(e) => {
                              commitQuantity(r, e.currentTarget.value)
                            }}
                          />
                          <span className="inventory-qty-stepper__unit">
                            {stockUnitLabel(r)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="inventory-qty-stepper__btn"
                          aria-label={`Sumar cantidad de ${r.name}`}
                          disabled={rowSavingId === r.id}
                          onClick={() => bumpQuantity(r, 1)}
                        >
                          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                        </button>
                      </div>
                    </label>
                    {expanded ? (
                      <>
                        <p className="inventory-stock-card__details muted">
                          {inventoryCategoryLabel(r.category?.name)}
                          {r.bottleMl != null ? ` · ${r.bottleMl} ml` : ''}
                        </p>
                        <label className="inventory-stock-card__field">
                          <span className="sr-only">Vence</span>
                          <input
                            className={`inventory-expiry-input${
                              expiry === 'expired'
                                ? ' inventory-expiry-input--expired'
                                : expiry === 'soon'
                                  ? ' inventory-expiry-input--soon'
                                  : ''
                            }`}
                            type="date"
                            aria-label={`Fecha de vencimiento de ${r.name}`}
                            disabled={rowSavingId === r.id}
                            value={
                              expiryEdits[r.id] ?? r.expiresAt?.slice(0, 10) ?? ''
                            }
                            onChange={(e) => {
                              const next = e.target.value.trim()
                              setExpiryEdits((prev) => ({
                                ...prev,
                                [r.id]: next,
                              }))
                              const current = r.expiresAt?.slice(0, 10) ?? ''
                              if (next === current) return
                              void patchInventoryRow(r, {
                                expiresAt: next || null,
                              })
                            }}
                          />
                        </label>
                        <label className="inventory-stock-card__field">
                          <span className="sr-only">Límite</span>
                          <div className="inventory-shelf-wrap">
                            <input
                              className="inventory-shelf-input mono"
                              inputMode="numeric"
                              aria-label={`Límite de vida útil de ${r.name}`}
                              disabled={rowSavingId === r.id}
                              placeholder="Sin límite"
                              value={
                                shelfLifeEdits[r.id] ??
                                (r.shelfLifeDays != null
                                  ? String(r.shelfLifeDays)
                                  : '')
                              }
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) => {
                                const value = e.target.value
                                setShelfLifeEdits((prev) => ({
                                  ...prev,
                                  [r.id]: value,
                                }))
                                queueShelfLifeSave(r, value)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur()
                              }}
                              onBlur={(e) => {
                                const pending = shelfLifeSaveTimers.current[r.id]
                                if (pending) window.clearTimeout(pending)
                                commitShelfLife(r, e.currentTarget.value)
                              }}
                            />
                            <span className="inventory-shelf-wrap__unit">días</span>
                          </div>
                        </label>
                        <em
                          className={`inventory-stock-card__hint${
                            expiry === 'expired' || expiry === 'soon'
                              ? ' is-warn'
                              : ''
                          }`}
                        >
                          {expiryHint(expiryEdits[r.id] ?? r.expiresAt)}
                        </em>
                      </>
                    ) : null}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {visibleList.length > 0 && !isCompactStock && stockView === 'table' && (
          <div className="data-table-wrap data-table-elevated inventory-table-wrap">
            <table className={`data-table data-table-striped inventory-table${showStats ? ' inventory-table--detail' : ''}`}>
              <thead>
                <tr>
                  <th className="inventory-th-name">Ítem</th>
                  <th className="inventory-th-bottle">Botella</th>
                  <th className="num inventory-th-qty">Cantidad / botellas</th>
                  <th className="inventory-col-unit">Unidad</th>
                  <th className="inventory-th-expiry">Vence / límite</th>
                  <th className="inventory-col-status">Estado</th>
                  <th className="inventory-col-alerts" aria-label="Alertas" />
                  <th className="inventory-col-type">Tipo</th>
                  <th className="inventory-col-category">Categoría</th>
                  {showStats ? (
                    <>
                      <th>Lote</th>
                      <th>Fecha compra</th>
                      <th>Compra en</th>
                      <th className="num">Costo u.</th>
                      <th className="num">Mín.</th>
                      <th className="inventory-th-mov">Movimientos</th>
                    </>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {visibleList.map((r) => {
                  const low = lowStockIds.has(r.id)
                  const available = isAvailable(r.quantity)
                  const expiry = expiryTone(r.expiresAt, r.shelfLifeDays)
                  const lotCode = r.lot?.trim() ?? ''
                  const pl = inventoryResolvedPurchaseLot(r, lotByCode)
                  const lotTitle = inventoryLotDisplayLabel(r)
                  const whereBought =
                    (pl ? displayPurchaseLotSupplier(pl) : '') ||
                    r.supplier?.trim() ||
                    ''
                  return (
                    <tr
                      key={r.id}
                      data-stock-id={r.id}
                      className={rowClass(
                        r.id,
                        selectedId === r.id
                          ? 'row-active'
                          : expiry === 'expired' || low
                            ? 'row-warn'
                            : '',
                      )}
                    >
                      <td className="inventory-td-name">
                        <div className="inventory-name-cell">
                          <InventoryProductMark
                            name={r.name}
                            category={r.category?.name}
                            size="sm"
                          />
                          <div className="inventory-name-cell__text">
                            <button
                              type="button"
                              className="table-link"
                              onClick={() => void openEdit(r)}
                            >
                              {r.name}
                            </button>
                            <span className="inventory-stock-id mono">
                              ID {publicIdOf(r.id)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="inventory-td-bottle">
                        {r.bottleMl != null ? `${r.bottleMl} ml` : '—'}
                      </td>
                      <td className="num inventory-td-qty">
                        <input
                          className="inventory-qty-input mono"
                          inputMode="decimal"
                          aria-label={`Cantidad de ${r.name}`}
                          disabled={rowSavingId === r.id}
                          value={qtyEdits[r.id] ?? formatStockQty(r)}
                          onChange={(e) => {
                            const value = e.target.value
                            setQtyEdits((prev) => ({
                              ...prev,
                              [r.id]: value,
                            }))
                            const pending = qtySaveTimers.current[r.id]
                            if (pending) window.clearTimeout(pending)
                            qtySaveTimers.current[r.id] = window.setTimeout(() => {
                              commitQuantity(r, value)
                            }, 450)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.currentTarget.blur()
                            }
                          }}
                          onBlur={(e) => {
                            commitQuantity(r, e.currentTarget.value)
                          }}
                        />
                      </td>
                      <td className="inventory-col-unit">{r.unit}</td>
                      <td className="inventory-td-expiry">
                        <div className="inventory-expiry-stack">
                        <input
                          className={`inventory-expiry-input${
                            expiry === 'expired'
                              ? ' inventory-expiry-input--expired'
                              : expiry === 'soon'
                                ? ' inventory-expiry-input--soon'
                                : ''
                          }`}
                          type="date"
                          aria-label={`Fecha de vencimiento de ${r.name}`}
                          disabled={rowSavingId === r.id}
                          value={expiryEdits[r.id] ?? r.expiresAt?.slice(0, 10) ?? ''}
                          onChange={(e) => {
                            const next = e.target.value.trim()
                            setExpiryEdits((prev) => ({
                              ...prev,
                              [r.id]: next,
                            }))
                            const current = r.expiresAt?.slice(0, 10) ?? ''
                            if (next === current) return
                            void patchInventoryRow(r, {
                              expiresAt: next || null,
                            })
                          }}
                        />
                        <label className="inventory-shelf-life">
                          <input
                            className="inventory-shelf-input mono"
                            inputMode="numeric"
                            aria-label={`Límite de vida útil de ${r.name}`}
                            disabled={rowSavingId === r.id}
                            placeholder="días"
                            value={
                              shelfLifeEdits[r.id] ??
                              (r.shelfLifeDays != null
                                ? String(r.shelfLifeDays)
                                : '')
                            }
                            onChange={(e) => {
                              const value = e.target.value
                              setShelfLifeEdits((prev) => ({
                                ...prev,
                                [r.id]: value,
                              }))
                              queueShelfLifeSave(r, value)
                            }}
                            onBlur={(e) => {
                              const pending = shelfLifeSaveTimers.current[r.id]
                              if (pending) window.clearTimeout(pending)
                              commitShelfLife(r, e.currentTarget.value)
                            }}
                          />
                          <span>días</span>
                        </label>
                        </div>
                      </td>
                      <td className="inventory-col-status">
                        {rowSavingId === r.id ? (
                          <span className="vos-save-status" role="status">
                            <span className="vos-spinner" aria-hidden />
                            Guardando
                          </span>
                        ) : expiry === 'expired' ? (
                          <span className="badge badge-warn">Vencido</span>
                        ) : available ? (
                          <span className="badge badge-ok">Disponible</span>
                        ) : (
                          <span className="badge badge-muted">En cero</span>
                        )}
                      </td>
                      <td className="inventory-col-alerts">
                        {expiry === 'soon' && (
                          <span className="badge badge-warn">Por vencer</span>
                        )}
                        {low && (
                          <span className="badge badge-warn">Bajo mín.</span>
                        )}
                      </td>
                      <td className="inventory-col-type">
                        <select
                          className="inventory-type-select"
                          aria-label={`Tipo de ${r.name}`}
                          title={inventoryTypeLabel(r.behavior)}
                          disabled={rowSavingId === r.id}
                          value={
                            r.behavior === 'CAPITAL_ASSET'
                              ? 'CAPITAL_ASSET'
                              : 'CONSUMABLE'
                          }
                          onChange={(e) => {
                            const next = e.target.value as
                              | 'CONSUMABLE'
                              | 'CAPITAL_ASSET'
                            if (next === (r.behavior ?? 'CONSUMABLE')) return
                            void patchInventoryRow(r, { behavior: next })
                          }}
                        >
                          <option value="CONSUMABLE">Insumo</option>
                          <option value="CAPITAL_ASSET">Activo</option>
                        </select>
                      </td>
                      <td className="muted inventory-col-category" title={r.category?.name}>
                        {inventoryCategoryLabel(r.category?.name)}
                      </td>
                      {showStats ? (
                        <>
                      <td>
                        {lotCode ? (
                          <a
                            className="table-link inventory-table-lot-cell"
                            href="#/purchases"
                            title={`Abrir Compras (${lotCode})`}
                          >
                            <span className="inventory-table-lot-cell__name">
                              {lotTitle ?? lotCode}
                            </span>
                            {lotTitle && lotTitle !== lotCode ? (
                              <span className="inventory-table-lot-cell__code muted small mono">
                                {lotCode}
                              </span>
                            ) : null}
                          </a>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td className="muted">
                        {pl
                          ? formatPurchaseLotDate(pl.purchaseDate, 'short')
                          : '—'}
                      </td>
                      <td className="muted">
                        {whereBought || '—'}
                      </td>
                      <td className="num mono">{formatCOP(r.unitCost)}</td>
                      <td className="num mono">
                        {r.minStock != null ? String(r.minStock) : '—'}
                      </td>
                      <td className="inventory-td-mov">
                        <MovementSummaryCell st={r.stats?.movements} />
                      </td>
                        </>
                      ) : null}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && visibleList.length > 0 && (
          <div className="pagination-bar">
            <span className="muted">
              {visibleList.length} ítem{visibleList.length !== 1 ? 's' : ''}
            </span>
            {pageDots.length > 1 && (
              <div className="pager-dots" aria-hidden>
                {pageDots.map((p) => (
                  <span
                    key={p}
                    className={`pager-dot${p === page ? ' is-active' : ''}`}
                  />
                ))}
              </div>
            )}
            <div className="pager">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={!meta.hasNextPage || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}

        {!loading && visibleList.length === 0 && !listError && (
          <p className="empty-hint">
            No hay ítems. Crea uno o ajusta los filtros.
          </p>
        )}
      </div>

      {searchPopupOpen &&
        createPortal(
          <div
            className="inventory-search-popup-backdrop"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeSearchPopup()
            }}
          >
            <section
              className="inventory-search-popup"
              role="dialog"
              aria-modal="true"
              aria-labelledby="inventory-search-popup-title"
            >
              <div className="inventory-search-popup__head">
                <h2 id="inventory-search-popup-title">Buscar stock</h2>
                <button
                  type="button"
                  className="inventory-search-popup__close"
                  aria-label="Cerrar búsqueda"
                  onClick={closeSearchPopup}
                >
                  <X className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                </button>
              </div>
              <label className="inventory-stock-search__field">
                <span className="sr-only">Buscar por nombre o ID</span>
                <input
                  ref={nameFilterInputRef}
                  className="inventory-filter__input inventory-stock-search__input"
                  type="search"
                  placeholder="Nombre o ID de 4 dígitos…"
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchResults[0]) {
                      e.preventDefault()
                      revealStockItem(searchResults[0])
                    }
                  }}
                  aria-label="Buscar por nombre o ID"
                  autoComplete="off"
                  enterKeyHint="search"
                />
              </label>
              <div className="inventory-search-popup__results" role="listbox">
                {!nameFilter.trim() ? (
                  <p className="inventory-search-popup__hint">
                    Escribe el nombre o el ID de 4 dígitos.
                  </p>
                ) : searchResults.length === 0 ? (
                  <p className="inventory-search-popup__hint">
                    No hay productos que coincidan con “{nameFilter.trim()}”.
                  </p>
                ) : (
                  searchResults.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      className="inventory-search-popup__item"
                      role="option"
                      onClick={() => revealStockItem(row)}
                    >
                      <InventoryProductMark
                        name={row.name}
                        category={row.category?.name}
                        size="sm"
                      />
                      <span className="inventory-search-popup__identity">
                        <strong>{row.name}</strong>
                        <span className="inventory-stock-id mono">
                          ID {publicIdOf(row.id)}
                        </span>
                      </span>
                      <span className="inventory-search-popup__qty mono">
                        {formatStockQty(row)} {stockUnitLabel(row)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </section>
          </div>,
          document.body,
        )}

      {panelOpen && draft && createPortal(
        <div
          className="modal-backdrop modal-backdrop--config"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) closePanel()
          }}
        >
          <section
            className={panelClass(
              'modal',
              'modal--config',
              !creating && panelTab === 'report'
                ? 'modal--config-xl'
                : 'modal--config-lg',
              !creating && panelTab === 'report' ? 'modal--inventory-report' : '',
            )}
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-editor-title"
          >
            <header className="modal-head modal-head--config">
              <div className="inventory-modal-title">
                {!creating ? (
                  <InventoryProductMark
                    name={draft.name}
                    category={
                      categories.find((c) => c.id === draft.categoryId)?.name
                    }
                  />
                ) : null}
                <div>
                <h2 id="inventory-editor-title">
                  {creating
                    ? 'Nuevo ítem'
                    : draft.name.trim() || 'Informe del producto'}
                </h2>
                {!creating && selectedId ? (
                  <p className="inventory-stock-id mono">
                    ID {publicIdOf(selectedId)}
                  </p>
                ) : null}
                {!creating ? (
                  <div className="inv-report-tabs view-toggle" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={panelTab === 'report'}
                      className={panelTab === 'report' ? 'active' : ''}
                      onClick={() => setPanelTab('report')}
                    >
                      Informe
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={panelTab === 'edit'}
                      className={panelTab === 'edit' ? 'active' : ''}
                      onClick={() => setPanelTab('edit')}
                    >
                      Editar ficha
                    </button>
                  </div>
                ) : null}
                </div>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={closePanel}
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>
            <div className="modal-body modal-body--config">
            {!creating && panelTab === 'report' ? (
              <InventoryProductReportView
                report={productReport}
                loading={reportLoading}
                error={reportError}
                days={reportDays}
                onDaysChange={(next) => {
                  setReportDays(next)
                  if (selectedId) void loadProductReport(selectedId, next)
                }}
              />
            ) : (
            <>
            <label className="field">
              <span>Nombre</span>
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Categoría</span>
              <select
                value={draft.categoryId}
                onChange={(e) =>
                  setDraft({ ...draft, categoryId: e.target.value })
                }
              >
                {categories.length === 0 && (
                  <option value="">— Sin categorías —</option>
                )}
                {categories.map((c) => (
                  <option key={c.id} value={c.id} title={c.name}>
                    {inventoryCategoryLabel(c.name)}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Tipo</span>
              <select
                value={draft.behavior}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    behavior: e.target.value as Draft['behavior'],
                  })
                }
              >
                <option value="CONSUMABLE">Insumo (se consume)</option>
                <option value="CAPITAL_ASSET">Activo (equipo / utensilio)</option>
              </select>
            </label>

            <div className="field-row-2">
              <label className="field">
                <span>Cantidad en stock</span>
                <input
                  inputMode="decimal"
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft({ ...draft, quantity: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Unidad</span>
                <input
                  value={draft.unit}
                  onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                  placeholder="kg, L, unidad…"
                />
              </label>
            </div>

            <label className="field">
              <span>Tamaño de botella (ml)</span>
              <input
                inputMode="numeric"
                value={draft.bottleMl}
                onChange={(e) => setDraft({ ...draft, bottleMl: e.target.value })}
                placeholder="375, 700, 750, 1000…"
              />
            </label>

            <label className="field">
              <span>Costo unitario (COP)</span>
              <input
                inputMode="decimal"
                value={draft.unitCost}
                onChange={(e) =>
                  setDraft({ ...draft, unitCost: e.target.value })
                }
              />
            </label>

            <label className="field">
              <span>Proveedor / notas</span>
              <input
                value={draft.supplier}
                onChange={(e) =>
                  setDraft({ ...draft, supplier: e.target.value })
                }
              />
            </label>

            <label className="field">
              <span>Lote (código)</span>
              <input
                value={draft.lot}
                onChange={(e) => setDraft({ ...draft, lot: e.target.value })}
              />
            </label>

            {!creating && draft.lot.trim() && draftMatchedLot && (
              <div className="panel-lot-meta muted">
                <div>
                  <strong>Fecha de compra (lote):</strong>{' '}
                  {formatPurchaseLotDate(draftMatchedLot.purchaseDate, 'short')}
                </div>
                <div>
                  <strong>Compra en (lote):</strong>{' '}
                  {displayPurchaseLotSupplier(draftMatchedLot) || '—'}
                </div>
              </div>
            )}
            {!creating &&
              draft.lot.trim() &&
              lotByCode &&
              !draftMatchedLot && (
                <p className="muted panel-lot-meta">
                  No hay compra con ese código en los datos cargados. Al guardar,
                  el backend puede crear un registro mínimo de lote si hace falta
                  para enlazar el inventario.
                </p>
              )}

            <div className="field-row-2">
              <label className="field">
                <span>Fecha de vencimiento</span>
                <input
                  type="date"
                  value={draft.expiresAt}
                  onChange={(e) =>
                    setDraft({ ...draft, expiresAt: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Límite de vida útil (días)</span>
                <input
                  inputMode="numeric"
                  value={draft.shelfLifeDays}
                  onChange={(e) =>
                    setDraft({ ...draft, shelfLifeDays: e.target.value })
                  }
                  placeholder="Ej. 7"
                />
              </label>
            </div>
            {draft.shelfLifeDays.trim() ? (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  const days = Number(draft.shelfLifeDays)
                  if (!Number.isFinite(days) || days < 1) return
                  setDraft({
                    ...draft,
                    expiresAt: addDays(bogotaToday(), Math.round(days)),
                  })
                }}
              >
                Usar el límite desde hoy
              </button>
            ) : null}

            <label className="field">
              <span>Stock mínimo (alerta)</span>
              <input
                inputMode="decimal"
                value={draft.minStock}
                onChange={(e) =>
                  setDraft({ ...draft, minStock: e.target.value })
                }
                placeholder="Opcional"
              />
            </label>

            {!creating && selectedId ? (
              <div className="field">
                <span>Merma y conteo físico</span>
                <div className="cash-close-arqueo__grid">
                  <label className="field">
                    <span>Merma ({draft.unit || 'und'})</span>
                    <input
                      inputMode="decimal"
                      value={wasteQty}
                      onChange={(e) => setWasteQty(e.target.value)}
                      placeholder="Cantidad perdida"
                    />
                  </label>
                  <label className="field">
                    <span>Motivo</span>
                    <input
                      value={wasteNote}
                      onChange={(e) => setWasteNote(e.target.value)}
                      placeholder="Vencido, derrame, error"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  disabled={saving}
                  onClick={() => {
                    void (async () => {
                      const qty = Number(wasteQty.replace(',', '.'))
                      if (!selectedId || !Number.isFinite(qty) || qty <= 0) {
                        setSaveError('Indicá cuánto se perdió.')
                        return
                      }
                      setSaving(true)
                      setSaveError(null)
                      try {
                        const updated = await recordInventoryWaste(baseUrl, selectedId, {
                          quantity: qty,
                          note: wasteNote.trim() || undefined,
                          asBottles: draft.unit.trim() === 'botella',
                        })
                        setSelectedRowFull(updated)
                        setDraft((d) =>
                          d ? { ...d, quantity: String(updated.quantity) } : d,
                        )
                        setWasteQty('')
                        setWasteNote('')
                        await loadProductReport(selectedId, reportDays)
                        const res = await fetchInventoryItems(baseUrl, {
                          page,
                          limit: LIMIT,
                          ...inventoryListQuery,
                        })
                        setList(res.data)
                        setMeta(res.meta)
                      } catch (e) {
                        setSaveError((e as Error).message)
                      } finally {
                        setSaving(false)
                      }
                    })()
                  }}
                >
                  Registrar merma
                </button>
                <label className="field">
                  <span>Conteo físico ({draft.unit || 'und'})</span>
                  <input
                    inputMode="decimal"
                    value={countQty}
                    onChange={(e) => setCountQty(e.target.value)}
                    placeholder="Lo que hay ahora"
                  />
                </label>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  disabled={saving}
                  onClick={() => {
                    void (async () => {
                      const qty = Number(countQty.replace(',', '.'))
                      if (!selectedId || !Number.isFinite(qty) || qty < 0) {
                        setSaveError('Indicá la cantidad contada.')
                        return
                      }
                      setSaving(true)
                      setSaveError(null)
                      try {
                        const updated = await recordInventoryCount(baseUrl, selectedId, {
                          quantity: qty,
                          asBottles: draft.unit.trim() === 'botella',
                        })
                        setSelectedRowFull(updated)
                        setDraft((d) =>
                          d ? { ...d, quantity: String(updated.quantity) } : d,
                        )
                        setCountQty('')
                        await loadProductReport(selectedId, reportDays)
                        const res = await fetchInventoryItems(baseUrl, {
                          page,
                          limit: LIMIT,
                          ...inventoryListQuery,
                        })
                        setList(res.data)
                        setMeta(res.meta)
                      } catch (e) {
                        setSaveError((e as Error).message)
                      } finally {
                        setSaving(false)
                      }
                    })()
                  }}
                >
                  Guardar conteo
                </button>
              </div>
            ) : null}

            {!creating ? (
              <>
                <div className="field">
                  <span>Último cambio en sistema (solo lectura)</span>
                  <p className="mono muted small">
                    {formatSystemDateTime(selectedRowFull?.updatedAt)}
                  </p>
                </div>
                <label className="field">
                  <span>Revisión / trazabilidad</span>
                  <input
                    type="datetime-local"
                    value={draft.traceModifiedLocal}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        traceModifiedLocal: e.target.value,
                      })
                    }
                  />
                  <p className="muted small">
                    Se guarda al pulsar Guardar; vacío envía{' '}
                    <span className="mono">traceModifiedAt: null</span>.
                  </p>
                </label>
                <div className="field">
                  <button
                    type="button"
                    className="btn-secondary btn-compact"
                    disabled={saving}
                    onClick={() => {
                      void (async () => {
                        if (!selectedId) return
                        setSaving(true)
                        setSaveError(null)
                        try {
                          const updated = await updateInventoryItem(
                            baseUrl,
                            selectedId,
                            { traceModifiedAt: null },
                          )
                          setSelectedRowFull(updated)
                          setDraft((d) =>
                            d ? { ...d, traceModifiedLocal: '' } : d,
                          )
                          const res = await fetchInventoryItems(baseUrl, {
                            page,
                            limit: LIMIT,
                            ...inventoryListQuery,
                          })
                          setList(res.data)
                          setMeta(res.meta)
                          refreshLotIndex()
                        } catch (e) {
                          setSaveError((e as Error).message)
                        } finally {
                          setSaving(false)
                        }
                      })()
                    }}
                  >
                    Quitar marca de revisión
                  </button>
                </div>
              </>
            ) : null}

            </>
            )}

            {saveError && (
              <p className="error" role="alert">
                {saveError}
              </p>
            )}
            </div>
            <footer className="modal-foot modal-foot--config">
              <button
                type="button"
                className="btn-secondary"
                disabled={saving}
                onClick={closePanel}
              >
                {!creating && panelTab === 'report' ? 'Cerrar' : 'Cancelar'}
              </button>
              {!creating && panelTab === 'edit' && (
                <button
                  type="button"
                  className="btn-danger"
                  disabled={saving}
                  onClick={() => void remove()}
                >
                  Archivar
                </button>
              )}
              {!creating && panelTab === 'report' ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={saving}
                  onClick={() => setPanelTab('edit')}
                >
                  Editar ficha
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={saving || categories.length === 0}
                  onClick={() => void save()}
                >
                  {saving ? 'Guardando…' : 'Guardar'}
                </button>
              )}
            </footer>
          </section>
        </div>,
        document.body,
      )}

      <ViewBootSplash
        ready={!loading || list.length > 0}
        label="Cargando inventario…"
      />
    </div>
  )
}
