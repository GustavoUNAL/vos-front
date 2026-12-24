import { useState } from 'react'
import { formatPosOrderCode } from '../../lib/orderCode'
import type { CategoryRef, ProductRow } from '../../../api'
import type { PosOrder } from '../../types'
import { PosMoney } from '../ui/PosMoney'
import { PosOrderProductsSection } from './PosOrderProductsSection'

function formatOrderTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('es-CO', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d)
}

type ProductPick = { id: string; name: string; price: number }

type Props = {
  order: PosOrder
  tableName: string
  totalCOP: number
  grossTotalCOP: number
  discountCOP: number
  mesa: string
  catalogProducts: ProductRow[]
  catalogCategories: CategoryRef[]
  catalogLoading?: boolean
  topProductIds?: string[]
  unitsSoldByProductId?: Map<string, number>
  highlightId?: string | null
  extraChargeBusy?: boolean
  extraChargeError?: string | null
  onMesa: (value: string) => void
  onOpenPayment: () => void
  onAddProduct: (product: ProductPick) => void
  onAddExtraCharge: (payload: {
    amountCOP: number
    reason: string
  }) => boolean | Promise<boolean>
  onQty: (lineId: string, qty: number) => void
  onLinePrice: (lineId: string, unitPrice: number) => void
  onLineNotes: (lineId: string, notes: string) => void
  onRemove: (lineId: string) => void
  paymentBusy?: boolean
}

export function PosOrderComanda({
  order,
  tableName,
  totalCOP,
  grossTotalCOP,
  discountCOP,
  mesa,
  catalogProducts,
  catalogCategories,
  catalogLoading,
  topProductIds,
  unitsSoldByProductId,
  highlightId,
  extraChargeBusy = false,
  extraChargeError = null,
  onMesa,
  onOpenPayment,
  onAddProduct,
  onAddExtraCharge,
  onQty,
  onLinePrice,
  onLineNotes,
  onRemove,
  paymentBusy = false,
}: Props) {
  const refCode = formatPosOrderCode(order)
  const isEmpty = order.lines.length === 0
  const [catalogActive, setCatalogActive] = useState(true)

  return (
    <article
      className={`pos-order-comanda${catalogActive ? ' pos-order-comanda--building' : ''}`}
      aria-label="Comanda del pedido"
    >
      <header className="pos-order-comanda__top">
        <div className="pos-order-comanda__title-row">
          <h2 className="pos-order-comanda__table-name">{tableName}</h2>
          <time className="pos-order-comanda__time" dateTime={order.openedAt}>
            {formatOrderTime(order.openedAt)}
          </time>
        </div>
        <label className="pos-order-comanda__client-field">
          <span className="pos-order-comanda__client-label">Cliente</span>
          <input
            className="pos-order-comanda__name-inline"
            value={mesa}
            onChange={(e) => onMesa(e.target.value)}
            placeholder="Nombre del cliente"
            aria-label="Nombre del cliente"
          />
        </label>
        <span className="pos-order-comanda__ref mono" title="Referencia del pedido">
          {refCode}
        </span>
      </header>

      <div
        className={`pos-order-comanda__body${catalogActive ? ' pos-order-comanda__body--picking' : ''}`}
      >
        <PosOrderProductsSection
          lines={order.lines}
          totalCOP={totalCOP}
          products={catalogProducts}
          categories={catalogCategories}
          topProductIds={topProductIds}
          unitsSoldByProductId={unitsSoldByProductId}
          highlightId={highlightId}
          catalogLoading={catalogLoading}
          extraChargeBusy={extraChargeBusy}
          extraChargeError={extraChargeError}
          paymentBusy={paymentBusy}
          onPickerActiveChange={setCatalogActive}
          onOpenPayment={onOpenPayment}
          onAdd={onAddProduct}
          onAddExtraCharge={onAddExtraCharge}
          onQty={onQty}
          onPrice={onLinePrice}
          onNotes={onLineNotes}
          onRemove={onRemove}
        />
      </div>

      {!isEmpty && !catalogActive ? (
        <footer className="pos-order-comanda__footer">
          <div className="pos-order-comanda__totals">
            <div className="pos-order-comanda__total-row pos-order-comanda__total-row--muted">
              <span>Subtotal</span>
              <PosMoney value={grossTotalCOP} />
            </div>
            <div
              className={`pos-order-comanda__total-row pos-order-comanda__total-row--discount${discountCOP <= 0 ? ' pos-order-comanda__total-row--zero' : ''}`}
            >
              <span>Descuento</span>
              <PosMoney value={-discountCOP} className="pos-order-comanda__discount" />
            </div>
            <div className="pos-order-comanda__total-row">
              <span>Total</span>
              <PosMoney value={totalCOP} className="pos-totals__total" />
            </div>
          </div>

          <button
            type="button"
            className="pos-btn pos-btn--primary pos-btn--block pos-btn--xl"
            disabled={paymentBusy}
            onClick={onOpenPayment}
          >
            Cobrar
          </button>
        </footer>
      ) : null}
    </article>
  )
}
