import { formatSystemDateTime, type InventoryProductReport } from '../api'
import { InventoryProductMark } from './inventory/InventoryProductMark'

function fmtQty(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return n % 1 === 0 ? String(n) : n.toFixed(2).replace(/\.?0+$/, '')
}

function fmtCOP(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)
}

function fmtDay(day: string): string {
  const d = new Date(`${day}T12:00:00-05:00`)
  if (Number.isNaN(d.getTime())) return day
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
  }).format(d)
}

function fmtExpiry(day: string | null): string {
  if (!day) return 'Sin fecha'
  const d = new Date(`${day}T12:00:00-05:00`)
  if (Number.isNaN(d.getTime())) return day
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

const MOVE_LABEL: Record<string, string> = {
  PURCHASE: 'Compra',
  SALE: 'Venta / receta',
  WASTE: 'Merma',
  ADJUSTMENT: 'Ajuste',
  COUNT: 'Conteo',
}

function TrendChart({
  points,
}: {
  points: InventoryProductReport['trend']
}) {
  const w = 640
  const h = 168
  const padX = 18
  const padY = 18
  const values = points.map((p) => p.quantity)
  const min = Math.min(...values, 0)
  const max = Math.max(...values, 1)
  const span = Math.max(max - min, 1)
  const innerW = w - padX * 2
  const innerH = h - padY * 2
  const coords = points.map((p, i) => {
    const x =
      points.length <= 1
        ? padX + innerW / 2
        : padX + (i / (points.length - 1)) * innerW
    const y = padY + (1 - (p.quantity - min) / span) * innerH
    return { x, y, ...p }
  })
  const line = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ')
  const last = coords[coords.length - 1]
  const first = coords[0]
  const area =
    first && last
      ? `${line} L${last.x.toFixed(1)} ${(h - padY).toFixed(1)} L${first.x.toFixed(1)} ${(h - padY).toFixed(1)} Z`
      : ''
  const maxFlow = Math.max(...points.map((p) => Math.max(p.inQty, p.outQty)), 0)
  const hasFlow = maxFlow > 0

  return (
    <div className="inv-report-chart">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Tendencia de cantidad en stock"
      >
        <defs>
          <linearGradient id="inv-report-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            x1={padX}
            x2={w - padX}
            y1={padY + innerH * t}
            y2={padY + innerH * t}
            className="inv-report-chart__grid"
          />
        ))}
        {area ? (
          <path d={area} fill="url(#inv-report-fill)" className="inv-report-chart__area" />
        ) : null}
        {line ? (
          <path
            d={line}
            fill="none"
            className="inv-report-chart__line"
            strokeWidth="2.4"
          />
        ) : null}
        {last ? (
          <circle
            cx={last.x}
            cy={last.y}
            r="4.2"
            className="inv-report-chart__dot"
          />
        ) : null}
      </svg>
      {hasFlow ? (
        <div className="inv-report-flow" aria-hidden="true">
          {points.map((p) => (
            <span key={p.day} className="inv-report-flow__day" title={fmtDay(p.day)}>
              <i
                className="inv-report-flow__in"
                style={{ height: `${Math.max(8, (p.inQty / maxFlow) * 100)}%` }}
              />
              <i
                className="inv-report-flow__out"
                style={{ height: `${Math.max(8, (p.outQty / maxFlow) * 100)}%` }}
              />
            </span>
          ))}
        </div>
      ) : null}
      <div className="inv-report-chart__axis">
        <span>{points[0] ? fmtDay(points[0].day) : ''}</span>
        <span>{points[points.length - 1] ? fmtDay(points[points.length - 1].day) : ''}</span>
      </div>
    </div>
  )
}

export function InventoryProductReportView({
  report,
  loading,
  error,
  days,
  onDaysChange,
}: {
  report: InventoryProductReport | null
  loading: boolean
  error: string | null
  days: number
  onDaysChange: (days: number) => void
}) {
  if (loading && !report) {
    return (
      <div className="inv-report inv-report--loading" aria-busy="true">
        <p className="muted">Armando el informe del producto…</p>
      </div>
    )
  }

  if (error && !report) {
    return (
      <div className="inv-report">
        <p className="error" role="alert">
          {error}
        </p>
      </div>
    )
  }

  if (!report) return null

  const { snapshot, period, trend, recentMoves, recipes, item } = report
  const statusLabel = snapshot.depleted
    ? 'Agotado'
    : snapshot.belowMinimum
      ? 'Bajo mínimo'
      : 'Disponible'
  const statusTone = snapshot.depleted
    ? 'bad'
    : snapshot.belowMinimum
      ? 'warn'
      : 'ok'
  const expiryLabel =
    snapshot.expiryStatus === 'expired'
      ? 'Vencido'
      : snapshot.expiryStatus === 'soon'
        ? 'Por vencer'
        : snapshot.expiresAt
          ? 'Vigente'
          : 'Sin vencimiento'
  const coverLabel =
    snapshot.daysCover == null
      ? period.outQty > 0
        ? 'Sin saldo para cubrir consumo'
        : 'Sin consumo reciente'
      : `${fmtQty(snapshot.daysCover)} días`

  return (
    <div className="inv-report">
      <section className="inv-report-hero">
        <div className="inv-report-hero__identity">
          <InventoryProductMark
            name={item.name}
            category={item.category?.name}
            size="lg"
          />
        <div>
          <p className="inv-report-kicker">Informe del producto</p>
          <p className="inv-report-qty">
            <strong>{fmtQty(snapshot.bottleCount ?? snapshot.quantity)}</strong>
            <span>
              {snapshot.bottleMl
                ? `botella${(snapshot.bottleCount ?? snapshot.quantity) === 1 ? '' : 's'}`
                : snapshot.unit}
            </span>
          </p>
          {snapshot.bottleMl ? (
            <p className="muted small">
              Botella de {fmtQty(snapshot.bottleMl)} ml
            </p>
          ) : null}
          {snapshot.shelfLifeDays ? (
            <p className="muted small">
              Límite de vida útil: {snapshot.shelfLifeDays} días
            </p>
          ) : null}
          <p className="muted small">
            {item.category?.name
              ? item.category.name.replace(/^INVENTORY::/, '').trim()
              : 'Sin categoría'}
            {item.lot ? ` · Lote ${item.lot}` : ''}
          </p>
        </div>
        </div>
        <div className="inv-report-pills">
          <span className={`inv-report-pill inv-report-pill--${statusTone}`}>
            {statusLabel}
          </span>
          <span
            className={`inv-report-pill inv-report-pill--${
              snapshot.expiryStatus === 'expired'
                ? 'bad'
                : snapshot.expiryStatus === 'soon'
                  ? 'warn'
                  : 'ok'
            }`}
          >
            {expiryLabel}
          </span>
        </div>
      </section>

      <section className="inv-report-kpis" aria-label="Indicadores del producto">
        <article>
          <span>Valor en stock</span>
          <strong>{fmtCOP(snapshot.stockValue)}</strong>
        </article>
        <article>
          <span>Costo unitario</span>
          <strong>{fmtCOP(snapshot.unitCost)}</strong>
        </article>
        <article>
          <span>Stock mínimo</span>
          <strong>
            {snapshot.minStock == null
              ? '—'
              : `${fmtQty(snapshot.minStock)} ${snapshot.unit}`}
          </strong>
        </article>
        <article>
          <span>Vence</span>
          <strong>{fmtExpiry(snapshot.expiresAt)}</strong>
        </article>
        <article>
          <span>Cobertura</span>
          <strong>{coverLabel}</strong>
        </article>
        <article>
          <span>Uso diario</span>
          <strong>
            {period.outQty > 0
              ? `${fmtQty(snapshot.dailyUse)} ${snapshot.unit}`
              : '—'}
          </strong>
        </article>
      </section>

      <section className="inv-report-panel">
        <header className="inv-report-panel__head">
          <div>
            <h3>Tendencia de cantidad</h3>
            <p className="muted small">
              Saldo al cierre de cada día, con entradas y salidas.
            </p>
          </div>
          <div className="view-toggle" role="group" aria-label="Rango de tendencia">
            {[7, 14, 30].map((n) => (
              <button
                key={n}
                type="button"
                className={days === n ? 'active' : ''}
                onClick={() => onDaysChange(n)}
              >
                {n} días
              </button>
            ))}
          </div>
        </header>
        <TrendChart points={trend} />
        <dl className="inv-report-period">
          <div>
            <dt>Entradas</dt>
            <dd className="mono">{fmtQty(period.inQty)}</dd>
          </div>
          <div>
            <dt>Salidas</dt>
            <dd className="mono">{fmtQty(period.outQty)}</dd>
          </div>
          <div>
            <dt>Ventas / receta</dt>
            <dd className="mono">{fmtQty(period.consumedViaSales)}</dd>
          </div>
          <div>
            <dt>Mermas</dt>
            <dd className="mono">{fmtQty(period.waste)}</dd>
          </div>
        </dl>
      </section>

      <div className="inv-report-split">
        <section className="inv-report-panel">
          <header className="inv-report-panel__head">
            <h3>Últimos movimientos</h3>
          </header>
          {recentMoves.length === 0 ? (
            <p className="muted small">
              Todavía no hay compras, ventas ni mermas de este producto. Cuando
              registres movimiento, aquí verás el historial.
            </p>
          ) : (
            <ul className="inv-report-moves">
              {recentMoves.map((move) => {
                const inbound = move.quantity >= 0
                return (
                  <li key={move.id}>
                    <div>
                      <strong>{MOVE_LABEL[move.type] ?? move.type}</strong>
                      <span className="muted small">
                        {formatSystemDateTime(move.createdAt)}
                        {move.note ? ` · ${move.note}` : ''}
                      </span>
                    </div>
                    <div className="inv-report-moves__qty">
                      <span className={inbound ? 'is-in' : 'is-out'}>
                        {inbound ? '+' : ''}
                        {fmtQty(move.quantity)} {move.unit}
                      </span>
                      {move.qtyAfter != null ? (
                        <span className="muted small">
                          queda {fmtQty(move.qtyAfter)}
                        </span>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="inv-report-panel">
          <header className="inv-report-panel__head">
            <h3>Se usa en</h3>
          </header>
          {recipes.length === 0 ? (
            <p className="muted small">
              Este producto todavía no está en ninguna receta.
            </p>
          ) : (
            <ul className="inv-report-recipes">
              {recipes.map((recipe) => (
                <li key={`${recipe.productId}-${recipe.unit}`}>
                  <strong>{recipe.productName}</strong>
                  <span className="mono muted">
                    {fmtQty(recipe.quantity)} {recipe.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {item.stats?.movements ? (
            <dl className="inv-report-lifetime">
              <div>
                <dt>Entradas históricas</dt>
                <dd className="mono">{fmtQty(item.stats.movements.received)}</dd>
              </div>
              <div>
                <dt>Consumo histórico</dt>
                <dd className="mono">
                  {fmtQty(item.stats.movements.consumedTotal)}
                </dd>
              </div>
            </dl>
          ) : null}
        </section>
      </div>
    </div>
  )
}
