import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createPurchaseLot,
  fetchInventoryItems,
  fetchPurchaseSuppliers,
  type CreatePurchaseLotPayload,
  type InventoryRow,
} from '../api'
import { invalidateCalendarNamespace } from '../lib/calendarCache'
import { formatPurchaseCOP } from '../lib/purchaseLotUi'
import { PurchaseReceiptCapture } from './PurchaseReceiptCapture'

type LineDraft = {
  key: string
  lineName: string
  inventoryItemId: string
  quantity: string
  unit: string
  unitCost: string
  lineTotal: string
  lineTotalManual: boolean
  expiresAt: string
}

function newLineKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function emptyLine(): LineDraft {
  return {
    key: newLineKey(),
    lineName: '',
    inventoryItemId: '',
    quantity: '1',
    unit: 'und',
    unitCost: '',
    lineTotal: '',
    lineTotalManual: false,
    expiresAt: '',
  }
}

function todayInputValue(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
  }).format(new Date())
}

function parseNum(v: string): number {
  const n = parseFloat(v.replace(',', '.').trim())
  return Number.isFinite(n) ? n : NaN
}

function lineImporte(row: LineDraft): number {
  if (row.lineTotalManual) {
    const manual = parseNum(row.lineTotal)
    if (Number.isFinite(manual) && manual >= 0) return Math.round(manual)
  }
  const q = parseNum(row.quantity)
  const c = parseNum(row.unitCost)
  if (!Number.isFinite(q) || !Number.isFinite(c) || q <= 0 || c < 0) return 0
  return Math.round(q * c)
}

const PAY_METHODS = ['Efectivo', 'Nequi', 'Transferencia', 'Tarjeta']

type Props = {
  baseUrl: string
  initialDate?: string
  onClose: () => void
  onCreated: (lotId: string) => void
}

export function CreateDailyPurchaseModal({
  baseUrl,
  initialDate,
  onClose,
  onCreated,
}: Props) {
  const [purchaseDate, setPurchaseDate] = useState(
    initialDate?.trim() || todayInputValue(),
  )
  const [supplier, setSupplier] = useState('')
  const [suppliers, setSuppliers] = useState<string[]>([])
  const [inventory, setInventory] = useState<InventoryRow[]>([])
  const [notes, setNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Efectivo')
  const [paidNow, setPaidNow] = useState(true)
  const [receiptImageDataUrl, setReceiptImageDataUrl] = useState<string | null>(null)
  const [lines, setLines] = useState<LineDraft[]>(() => [emptyLine()])
  const [totalValue, setTotalValue] = useState('')
  const [totalManual, setTotalManual] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      fetchPurchaseSuppliers(baseUrl).catch(() => ({ suppliers: [] as string[] })),
      (async () => {
        const all: InventoryRow[] = []
        for (let page = 1; page <= 8; page++) {
          const res = await fetchInventoryItems(baseUrl, { page, limit: 100 })
          all.push(...(res.data ?? []))
          if (!res.meta?.hasNextPage) break
        }
        return all
      })().catch(() => [] as InventoryRow[]),
    ]).then(([sup, inv]) => {
      if (cancelled) return
      setSuppliers(sup.suppliers ?? [])
      setInventory(inv)
    })
    return () => {
      cancelled = true
    }
  }, [baseUrl])

  const linesSubtotal = useMemo(
    () => lines.reduce((acc, row) => acc + lineImporte(row), 0),
    [lines],
  )

  const displayTotal = useMemo(() => {
    if (totalManual) {
      const manual = parseNum(totalValue)
      if (Number.isFinite(manual) && manual >= 0) return Math.round(manual)
    }
    return linesSubtotal
  }, [linesSubtotal, totalManual, totalValue])

  const updateLine = useCallback(
    (key: string, patch: Partial<LineDraft>) => {
      setLines((prev) =>
        prev.map((row) => (row.key === key ? { ...row, ...patch } : row)),
      )
    },
    [],
  )

  const applyInventoryMatch = useCallback(
    (key: string, name: string) => {
      const match = inventory.find(
        (item) => item.name.trim().toLowerCase() === name.trim().toLowerCase(),
      )
      if (!match) {
        updateLine(key, { lineName: name, inventoryItemId: '' })
        return
      }
      updateLine(key, {
        lineName: match.name,
        inventoryItemId: match.id,
        unit: match.unit || 'und',
        unitCost: match.unitCost != null ? String(match.unitCost) : '',
        expiresAt: match.expiresAt?.slice(0, 10) ?? '',
      })
    },
    [inventory, updateLine],
  )

  const submit = useCallback(async () => {
    setError(null)
    const validLines: NonNullable<CreatePurchaseLotPayload['lines']> = []

    for (const row of lines) {
      const lineName = row.lineName.trim()
      const quantityPurchased = parseNum(row.quantity)
      const unit = row.unit.trim() || 'und'
      const importe = lineImporte(row)

      if (!lineName) continue
      if (!Number.isFinite(quantityPurchased) || quantityPurchased <= 0) continue
      if (importe <= 0) continue

      const purchaseUnitCostCOP = Math.round(
        parseNum(row.unitCost) >= 0
          ? parseNum(row.unitCost)
          : Math.round(importe / quantityPurchased),
      )

      const payload: NonNullable<CreatePurchaseLotPayload['lines']>[number] = {
        lineName,
        quantityPurchased,
        unit,
        purchaseUnitCostCOP,
      }
      if (row.inventoryItemId) payload.inventoryItemId = row.inventoryItemId
      if (row.expiresAt.trim()) payload.expiresAt = row.expiresAt.trim()
      if (row.lineTotalManual || importe !== Math.round(quantityPurchased * purchaseUnitCostCOP)) {
        payload.lineTotalCOP = importe
      }
      validLines.push(payload)
    }

    if (validLines.length === 0) {
      setError('Agregá al menos una línea con nombre, cantidad y valor de compra.')
      return
    }

    if (displayTotal <= 0) {
      setError('Indicá el valor total de la compra (por línea o en el total).')
      return
    }

    setSaving(true)
    try {
      const lot = await createPurchaseLot(baseUrl, {
        purchaseDate,
        supplier: supplier.trim() || undefined,
        notes: notes.trim() || undefined,
        lines: validLines,
        totalValue: displayTotal,
        receiptImageDataUrl: receiptImageDataUrl?.trim() || undefined,
        paymentMethod,
        paymentStatus: paidNow ? 'PAID' : 'PENDING',
      })
      invalidateCalendarNamespace('purchases')
      onCreated(lot.id)
      onClose()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }, [
    baseUrl,
    displayTotal,
    lines,
    notes,
    onClose,
    onCreated,
    paidNow,
    paymentMethod,
    purchaseDate,
    receiptImageDataUrl,
    supplier,
  ])

  return (
    <div
      className="modal-backdrop modal-backdrop--product-submodal modal-backdrop--config"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section
        className="modal modal--config modal--config-xl modal--product-submodal modal--daily-purchase"
        role="dialog"
        aria-modal="true"
        aria-labelledby="daily-purchase-title"
      >
        <header className="modal-head modal-head--config modal-head--product-submodal">
          <div className="modal-head-title product-submodal-head__copy">
            <h2 id="daily-purchase-title">Registrar compra del día</h2>
            <p className="product-submodal-head__product muted small">
              Elegí el insumo existente para sumar stock, o escribí uno nuevo.
            </p>
          </div>
          <button
            type="button"
            className="product-editor-close"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <span aria-hidden>×</span>
          </button>
        </header>

        <div className="modal-body modal-body--config modal-body--product-submodal">
          <div className="daily-purchase-form">
            <div className="product-editor-grid-2">
              <label className="inventory-filter">
                <span className="inventory-filter__label">Fecha de compra</span>
                <input
                  className="inventory-filter__input"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                />
              </label>
              <label className="inventory-filter">
                <span className="inventory-filter__label">Proveedor</span>
                <input
                  className="inventory-filter__input"
                  list="daily-purchase-suppliers"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="Elegí o escribí el proveedor"
                />
                <datalist id="daily-purchase-suppliers">
                  {suppliers.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </label>
            </div>
            <div className="product-editor-grid-2">
              <label className="inventory-filter">
                <span className="inventory-filter__label">Medio de pago</span>
                <select
                  className="inventory-filter__input"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {PAY_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="inventory-filter daily-purchase-paid">
                <span className="inventory-filter__label">Pago</span>
                <span className="daily-purchase-paid__row">
                  <input
                    type="checkbox"
                    checked={paidNow}
                    onChange={(e) => setPaidNow(e.target.checked)}
                  />
                  Ya se pagó esta compra
                </span>
              </label>
            </div>
            <label className="inventory-filter">
              <span className="inventory-filter__label">Notas</span>
              <textarea
                className="input-cell product-editor-description-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Referencia de factura, observaciones…"
              />
            </label>

            <PurchaseReceiptCapture
              receiptDataUrl={receiptImageDataUrl}
              onReceiptChange={setReceiptImageDataUrl}
            />

            <div className="daily-purchase-lines">
              <div className="daily-purchase-lines__head">
                <h3 className="daily-purchase-lines__title">Líneas de compra</h3>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={() => setLines((prev) => [...prev, emptyLine()])}
                >
                  + Línea
                </button>
              </div>
              <div className="daily-purchase-line daily-purchase-line--head" aria-hidden>
                <span>Producto</span>
                <span>Cant.</span>
                <span>Unidad</span>
                <span>Costo u.</span>
                <span>Importe</span>
                <span>Vence</span>
                <span />
              </div>
              <datalist id="daily-purchase-inventory">
                {inventory.map((item) => (
                  <option key={item.id} value={item.name} />
                ))}
              </datalist>
              {lines.map((row) => (
                <div key={row.key} className="daily-purchase-line">
                  <input
                    className="input-cell"
                    list="daily-purchase-inventory"
                    value={row.lineName}
                    onChange={(e) => applyInventoryMatch(row.key, e.target.value)}
                    placeholder="Buscá el insumo"
                    aria-label="Nombre de línea"
                  />
                  <input
                    className="input-cell mono"
                    inputMode="decimal"
                    value={row.quantity}
                    onChange={(e) => {
                      const quantity = e.target.value
                      const patch: Partial<LineDraft> = { quantity }
                      if (!row.lineTotalManual) {
                        const q = parseNum(quantity)
                        const c = parseNum(row.unitCost)
                        if (Number.isFinite(q) && Number.isFinite(c) && q > 0 && c >= 0) {
                          patch.lineTotal = String(Math.round(q * c))
                        }
                      }
                      updateLine(row.key, patch)
                    }}
                    placeholder="Cant."
                    aria-label="Cantidad"
                  />
                  <input
                    className="input-cell"
                    value={row.unit}
                    onChange={(e) => updateLine(row.key, { unit: e.target.value })}
                    placeholder="und"
                    aria-label="Unidad"
                  />
                  <input
                    className="input-cell mono"
                    inputMode="decimal"
                    value={row.unitCost}
                    onChange={(e) => {
                      const unitCost = e.target.value
                      const patch: Partial<LineDraft> = { unitCost }
                      if (!row.lineTotalManual) {
                        const q = parseNum(row.quantity)
                        const c = parseNum(unitCost)
                        if (Number.isFinite(q) && Number.isFinite(c) && q > 0 && c >= 0) {
                          patch.lineTotal = String(Math.round(q * c))
                        }
                      }
                      updateLine(row.key, patch)
                    }}
                    placeholder="COP"
                    aria-label="Costo unitario COP"
                  />
                  <input
                    className="input-cell mono"
                    inputMode="decimal"
                    value={row.lineTotal}
                    onChange={(e) =>
                      updateLine(row.key, {
                        lineTotal: e.target.value,
                        lineTotalManual: true,
                      })
                    }
                    placeholder={String(lineImporte({ ...row, lineTotalManual: false }))}
                    aria-label="Importe de línea COP"
                  />
                  <input
                    className="input-cell"
                    type="date"
                    value={row.expiresAt}
                    onChange={(e) =>
                      updateLine(row.key, { expiresAt: e.target.value })
                    }
                    aria-label="Fecha de vencimiento"
                  />
                  {lines.length > 1 ? (
                    <button
                      type="button"
                      className="btn-secondary btn-compact daily-purchase-line__remove"
                      onClick={() =>
                        setLines((prev) => prev.filter((r) => r.key !== row.key))
                      }
                      aria-label="Quitar línea"
                    >
                      ×
                    </button>
                  ) : (
                    <span className="daily-purchase-line__remove-spacer" aria-hidden />
                  )}
                </div>
              ))}
            </div>

            <div className="daily-purchase-total-block">
              <div className="daily-purchase-total-block__row">
                <span className="muted small">Subtotal líneas</span>
                <strong className="mono">{formatPurchaseCOP(linesSubtotal)}</strong>
              </div>
              <label className="daily-purchase-total-block__field">
                <span className="inventory-filter__label">Valor total de la compra (COP)</span>
                <input
                  className="input-cell mono daily-purchase-total-block__input"
                  inputMode="decimal"
                  value={totalManual ? totalValue : String(displayTotal)}
                  onChange={(e) => {
                    setTotalManual(true)
                    setTotalValue(e.target.value)
                  }}
                  onFocus={() => {
                    if (!totalManual) {
                      setTotalManual(true)
                      setTotalValue(String(displayTotal))
                    }
                  }}
                  aria-label="Valor total de la compra"
                />
              </label>
              <p className="muted small daily-purchase-total-block__hint">
                Si el producto ya existe, la compra suma unidades al mismo insumo.
              </p>
            </div>

            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <footer className="product-editor-footer modal-footer--config product-submodal-footer product-submodal-footer--advanced">
          <button
            type="button"
            className="product-editor-btn product-editor-btn--secondary"
            disabled={saving}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="product-editor-btn product-editor-btn--primary"
            disabled={saving}
            onClick={() => void submit()}
          >
            {saving ? 'Guardando…' : 'Registrar compra'}
          </button>
        </footer>
      </section>
    </div>
  )
}
