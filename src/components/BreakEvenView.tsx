import { useCallback, useEffect, useState } from 'react'
import {
  fetchBreakEvenPlan,
  fetchStockCapacity,
  type BreakEvenPlan,
  type BreakEvenProductPlan,
  type StockCapacityPlan,
  type StockCapacityProduct,
} from '../api'
import { formatCOP } from '../lib/money'
import { ViewBootSplash } from './DataLoadingSplash'
import { mobileViewClass } from './mobile/mobileView'

function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number)
  return new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Bogota',
  }).format(new Date(`${year}-${String(month).padStart(2, '0')}-01T12:00:00-05:00`))
}

function productTitle(kind: BreakEvenProductPlan['kind']): string {
  return kind === 'perro' ? 'Perros grandes' : 'Hervidos'
}

function progressLabel(sold: number, target: number): string {
  if (target <= 0) return 'Sin meta'
  const pct = Math.min(100, Math.round((sold / target) * 100))
  return `${sold} de ${target} · ${pct}%`
}

function scrollToPlanSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function formatQty(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return value.toLocaleString('es-CO', { maximumFractionDigits: 4 })
}

function CapacityCard({ product }: { product: StockCapacityProduct }) {
  if (product.missingRecipe) {
    return (
      <article className="break-even__capacity-card">
        <h3>{product.productName}</h3>
        <p className="muted">Todavía no tiene receta, así que no se puede calcular.</p>
      </article>
    )
  }

  const limitText =
    product.limitingNames.length > 0
      ? `Lo limita ${product.limitingNames.slice(0, 3).join(', ')}${
          product.limitingNames.length > 3
            ? ` y ${product.limitingNames.length - 3} más`
            : ''
        }.`
      : 'Hay stock para armarlos.'

  return (
    <article className="break-even__capacity-card">
      <p className="break-even__kicker">Con el stock de hoy</p>
      <h3>{product.productName}</h3>
      <p className="break-even__capacity-hero">
        <strong>{product.possibleUnits}</strong>
        <span>perros alcanzan</span>
      </p>
      <p className="muted">{limitText}</p>
      <div className="finance-analytics__kpi-grid">
        <article className="finance-analytics__kpi">
          <span className="finance-analytics__kpi-label">Venta posible</span>
          <strong>{formatCOP(product.potentialSalesCOP)}</strong>
        </article>
        <article className="finance-analytics__kpi">
          <span className="finance-analytics__kpi-label">Precio</span>
          <strong>{formatCOP(product.salePriceCOP)}</strong>
        </article>
      </div>
      <div className="data-table-wrap data-table-elevated">
        <table className="data-table data-table-striped">
          <thead>
            <tr>
              <th>Insumo</th>
              <th className="num">Hay</th>
              <th className="num">Por perro</th>
              <th className="num">Alcanzan</th>
            </tr>
          </thead>
          <tbody>
            {product.ingredients.map((row) => (
              <tr
                key={row.inventoryItemId}
                className={row.limiting ? 'break-even__limit-row' : undefined}
              >
                <td>{row.name}</td>
                <td className="num mono">
                  {formatQty(row.stock)} {row.unit}
                </td>
                <td className="num mono">
                  {formatQty(row.needPerUnit)} {row.unit}
                </td>
                <td className="num mono">{row.possibleUnits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  )
}

function ProductPlan({
  index,
  product,
}: {
  index: number
  product: BreakEvenProductPlan
}) {
  const title = productTitle(product.kind)
  return (
    <section className="break-even__card" id={`plan-${product.kind}`}>
      <header className="break-even__card-head">
        <div>
          <p className="break-even__kicker">Paso {index}</p>
          <h2>{title}</h2>
          <p className="muted">
            {product.productName} · venta {formatCOP(product.salePriceCOP)}
          </p>
        </div>
        <div className="break-even__targets">
          <div>
            <span>Para cubrir el mes</span>
            <strong>{product.breakEvenMonth}</strong>
            <small>{product.breakEvenDay} al día</small>
          </div>
          <div>
            <span>Para buena utilidad</span>
            <strong>{product.profitMonth}</strong>
            <small>{product.profitDay} al día</small>
          </div>
        </div>
      </header>

      <div className="finance-analytics__kpi-grid">
        <article className="finance-analytics__kpi">
          <span className="finance-analytics__kpi-label">Costo de producción</span>
          <strong>{formatCOP(product.productionCOP)}</strong>
        </article>
        <article className="finance-analytics__kpi">
          <span className="finance-analytics__kpi-label">Costo variable</span>
          <strong>{formatCOP(product.variableCOP)}</strong>
        </article>
        <article className="finance-analytics__kpi">
          <span className="finance-analytics__kpi-label">Deja cada unidad</span>
          <strong>{formatCOP(product.contributionCOP)}</strong>
        </article>
        <article className="finance-analytics__kpi">
          <span className="finance-analytics__kpi-label">Avance de buena utilidad</span>
          <strong>
            {progressLabel(product.soldThisMonth, product.profitMonth)}
          </strong>
        </article>
      </div>

      <div className="data-table-wrap data-table-elevated">
        <table className="data-table data-table-striped">
          <thead>
            <tr>
              <th>Costo de una unidad</th>
              <th className="num">Cant.</th>
              <th>Unidad</th>
              <th className="num">Costo</th>
            </tr>
          </thead>
          <tbody>
            {product.lines.map((line) => (
              <tr key={`${product.productId}-${line.name}`}>
                <td>{line.name}</td>
                <td className="num mono">{line.quantity ?? '—'}</td>
                <td className="muted">{line.unit}</td>
                <td className="num mono">{formatCOP(line.lineTotalCOP)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {product.optimization ? (
        <div className="break-even__optimize">
          <h3>Optimización de {title.toLowerCase()}</h3>
          <p>
            El costo puede bajar a {formatCOP(product.optimization.productionCOP)}.
            Con eso, la buena utilidad pide {product.optimization.profitMonth}{' '}
            unidades al mes.
          </p>
          <ul>
            {product.optimization.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <ul className="break-even__notes">
        {product.assumptions.map((note) => (
          <li key={note}>{note}</li>
        ))}
        <li>Vendidos el mes pasado: {product.soldLastMonth}.</li>
      </ul>
    </section>
  )
}

export function BreakEvenView({
  baseUrl,
  embedded = false,
}: {
  baseUrl: string
  embedded?: boolean
}) {
  const [data, setData] = useState<BreakEvenPlan | null>(null)
  const [capacity, setCapacity] = useState<StockCapacityPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [plan, stock] = await Promise.all([
        fetchBreakEvenPlan(baseUrl),
        fetchStockCapacity(baseUrl),
      ])
      setData(plan)
      setCapacity(stock)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el plan financiero')
      setData(null)
      setCapacity(null)
    } finally {
      setLoading(false)
    }
  }, [baseUrl])

  useEffect(() => {
    void load()
  }, [load])

  if (loading && !data && !capacity) {
    return (
      <div className={embedded ? 'break-even' : mobileViewClass('finance', 'finance-analytics break-even page-pane')}>
        <ViewBootSplash ready={false} label="Cargando plan financiero…" />
      </div>
    )
  }

  const dogs = data?.products.find((product) => product.kind === 'perro')
  const hervidos = data?.products.find((product) => product.kind === 'hervido')

  return (
    <div className={embedded ? 'break-even' : mobileViewClass('finance', 'finance-analytics break-even page-pane')}>
      <header className="finance-analytics__head">
        <div>
          {embedded ? (
            <h2 className="finance-analytics__title">Plan financiero</h2>
          ) : (
            <h1 className="finance-analytics__title">Plan financiero</h1>
          )}
          <p className="finance-analytics__lead muted">
            Cuántos perros alcanzan con el stock de hoy y cuántos hay que vender
            para pagar mano de obra y servicios. Visible para dueños y
            administración.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => void load()}>
          Actualizar
        </button>
      </header>

      {error ? <p className="form-error">{error}</p> : null}

      {capacity ? (
        <section className="break-even__summary" id="plan-stock">
          <p className="break-even__kicker">Análisis de stock</p>
          <h2>Cuántos perros alcanzan</h2>
          <p>
            El cálculo usa la receta y lo que hay ahora en inventario. Cada
            cifra asume que todo el stock se usa solo en ese producto.
          </p>
          <div className="break-even__capacity-grid">
            {capacity.products.map((product) => (
              <CapacityCard key={product.productId} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      {data ? (
        <>
          <nav className="break-even__toc" aria-label="Contenido del plan">
            <button type="button" onClick={() => scrollToPlanSection('plan-stock')}>
              Stock de perros
            </button>
            <button type="button" onClick={() => scrollToPlanSection('plan-objetivo')}>
              1. Objetivo
            </button>
            <button type="button" onClick={() => scrollToPlanSection('plan-costos')}>
              2. Costos del mes
            </button>
            <button type="button" onClick={() => scrollToPlanSection('plan-metas')}>
              3. Metas de venta
            </button>
            {dogs ? (
              <button type="button" onClick={() => scrollToPlanSection('plan-perro')}>
                4. Perros
              </button>
            ) : null}
            {hervidos ? (
              <button type="button" onClick={() => scrollToPlanSection('plan-hervido')}>
                5. Hervidos
              </button>
            ) : null}
            <button type="button" onClick={() => scrollToPlanSection('plan-lectura')}>
              6. Cómo leer el plan
            </button>
            <button type="button" onClick={() => scrollToPlanSection('plan-pendientes')}>
              7. Pendientes
            </button>
          </nav>

          <section className="break-even__summary" id="plan-objetivo">
            <p className="break-even__kicker">Paso 1</p>
            <h2>Objetivo</h2>
            <p>
              Cubrir los costos fijos de {monthLabel(data.monthKey)} y dejar una
              buena utilidad de {formatCOP(data.costs.profitTargetCOP)}, que es el{' '}
              {Math.round(data.assumptions.profitRate * 100)}% de esos costos.
            </p>
            <div className="finance-analytics__kpi-grid">
              <article className="finance-analytics__kpi">
                <span className="finance-analytics__kpi-label">Costos fijos</span>
                <strong>{formatCOP(data.costs.fixedCOP)}</strong>
              </article>
              <article className="finance-analytics__kpi">
                <span className="finance-analytics__kpi-label">Buena utilidad</span>
                <strong>{formatCOP(data.costs.profitTargetCOP)}</strong>
              </article>
              <article className="finance-analytics__kpi">
                <span className="finance-analytics__kpi-label">Días de venta</span>
                <strong>
                  {data.assumptions.openDays}
                  <small className="muted"> base {monthLabel(data.basisMonth)}</small>
                </strong>
              </article>
              <article className="finance-analytics__kpi">
                <span className="finance-analytics__kpi-label">Turno</span>
                <strong>
                  {data.assumptions.shiftHours} h
                  <small className="muted">
                    {' '}
                    a {formatCOP(data.assumptions.hourlyRateCOP)}
                  </small>
                </strong>
              </article>
            </div>
          </section>

          <section className="break-even__summary" id="plan-costos">
            <p className="break-even__kicker">Paso 2</p>
            <h2>Costos del mes</h2>
            <p>
              Mano de obra{' '}
              {data.assumptions.laborSource === 'turnos'
                ? 'tomada de los turnos registrados'
                : 'estimada con el turno diario'}
              . El arriendo y la administración quedan fuera de este plan.
            </p>
            <div className="data-table-wrap data-table-elevated">
              <table className="data-table data-table-striped">
                <thead>
                  <tr>
                    <th>Concepto</th>
                    <th className="num">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Mano de obra</td>
                    <td className="num mono">{formatCOP(data.costs.laborCOP)}</td>
                  </tr>
                  <tr>
                    <td>Agua</td>
                    <td className="num mono">{formatCOP(data.costs.aguaCOP)}</td>
                  </tr>
                  <tr>
                    <td>Internet</td>
                    <td className="num mono">{formatCOP(data.costs.internetCOP)}</td>
                  </tr>
                  <tr>
                    <td>Energía</td>
                    <td className="num mono">
                      {data.costs.missingEnergy
                        ? 'Sin recibo'
                        : formatCOP(data.costs.energiaCOP)}
                    </td>
                  </tr>
                  {data.costs.otherCOP > 0 ? (
                    <tr>
                      <td>Otros servicios</td>
                      <td className="num mono">{formatCOP(data.costs.otherCOP)}</td>
                    </tr>
                  ) : null}
                  <tr>
                    <td>
                      <strong>Total fijo del mes</strong>
                    </td>
                    <td className="num mono">
                      <strong>{formatCOP(data.costs.fixedCOP)}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {data.costs.utilitySources.length > 0 ? (
              <ul className="break-even__notes">
                {data.costs.utilitySources.map((source) => (
                  <li key={source}>{source}</li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="break-even__summary" id="plan-metas">
            <p className="break-even__kicker">Paso 3</p>
            <h2>Metas de venta</h2>
            <p>
              Cada meta asume que ese producto cubre solo el mes. Si se venden
              ambos, se reparte el esfuerzo entre perros y hervidos.
            </p>
            <div className="data-table-wrap data-table-elevated">
              <table className="data-table data-table-striped">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="num">Cubrir el mes</th>
                    <th className="num">Buena utilidad</th>
                    <th className="num">Este mes</th>
                    <th className="num">Mes pasado</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((product) => (
                    <tr key={product.productId}>
                      <td>{productTitle(product.kind)}</td>
                      <td className="num mono">
                        {product.breakEvenMonth}
                        <small className="muted"> · {product.breakEvenDay}/día</small>
                      </td>
                      <td className="num mono">
                        {product.profitMonth}
                        <small className="muted"> · {product.profitDay}/día</small>
                      </td>
                      <td className="num mono">{product.soldThisMonth}</td>
                      <td className="num mono">{product.soldLastMonth}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {data.products.map((product, index) => (
            <ProductPlan
              key={product.productId}
              index={index + 4}
              product={product}
            />
          ))}

          <section className="break-even__summary" id="plan-lectura">
            <p className="break-even__kicker">Paso 6</p>
            <h2>Cómo leer el plan</h2>
            <ul className="break-even__notes">
              <li>
                El costo de producción incluye ingredientes, servicios de la
                receta y la mano de obra de preparación.
              </li>
              <li>
                El costo variable deja fuera esa mano de obra, porque el turno
                del mes ya está en los costos fijos.
              </li>
              <li>
                Lo que deja cada unidad es el precio de venta menos el costo
                variable.
              </li>
              <li>
                La meta diaria usa {data.assumptions.openDays} días de venta del
                mes base {monthLabel(data.basisMonth)}.
              </li>
              <li>El kWh se calcula a {formatCOP(data.assumptions.kwhCOP)}.</li>
            </ul>
          </section>

          <section className="break-even__summary" id="plan-pendientes">
            <p className="break-even__kicker">Paso 7</p>
            <h2>Pendientes</h2>
            <ul className="break-even__notes">
              {data.costs.missingEnergy ? (
                <li>
                  Falta cargar el recibo de energía. Cuando entre, suben los
                  costos fijos y las metas.
                </li>
              ) : (
                <li>El recibo de energía ya está en el plan.</li>
              )}
              <li>El arriendo no entra en este plan.</li>
              <li>La administración del 30% no entra en estos costos.</li>
              {data.currentSaleDays > 0 ? (
                <li>
                  Este mes van {data.currentSaleDays} días con venta registrados.
                </li>
              ) : (
                <li>Este mes todavía no hay días de venta registrados.</li>
              )}
            </ul>
          </section>
        </>
      ) : null}
    </div>
  )
}
