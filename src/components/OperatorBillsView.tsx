import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createBill,
  deleteBill,
  fetchBills,
  payBill,
  type BillKind,
  type BillRow,
} from '../api'
import { PurchaseReceiptCapture } from './PurchaseReceiptCapture'

const KIND_LABEL: Record<BillKind, string> = {
  AGUA: 'Agua',
  ENERGIA: 'Energía',
  INTERNET: 'Internet',
  ARRIENDO: 'Arriendo',
  GAS: 'Gas',
  ASEO: 'Aseo',
  OTHER: 'Otro',
}

const PAY_METHODS = ['Efectivo', 'Nequi', 'Transferencia', 'Tarjeta']

function currentMonth(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
  })
    .format(new Date())
    .slice(0, 7)
}

function formatCOP(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)
}

function parseMoney(raw: string): number {
  const n = Number(String(raw).replace(/[^\d]/g, ''))
  return Number.isFinite(n) ? n : 0
}

type Props = { baseUrl: string }

export function OperatorBillsView({ baseUrl }: Props) {
  const [month, setMonth] = useState(currentMonth)
  const [status, setStatus] = useState<'' | 'PENDING' | 'PAID'>('')
  const [rows, setRows] = useState<BillRow[]>([])
  const [pendingCOP, setPendingCOP] = useState(0)
  const [paidCOP, setPaidCOP] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [kind, setKind] = useState<BillKind>('AGUA')
  const [vendor, setVendor] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Efectivo')
  const [paidNow, setPaidNow] = useState(true)
  const [notes, setNotes] = useState('')
  const [receipt, setReceipt] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchBills(baseUrl, {
        expenseMonth: month,
        status: status || undefined,
      })
      setRows(res.data)
      setPendingCOP(res.totals.pendingCOP)
      setPaidCOP(res.totals.paidCOP)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los recibos')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [baseUrl, month, status])

  useEffect(() => {
    void load()
  }, [load])

  const pendingCount = useMemo(
    () => rows.filter((r) => r.paymentStatus === 'PENDING').length,
    [rows],
  )

  const submit = async () => {
    const amountCOP = parseMoney(amount)
    if (amountCOP <= 0) {
      setError('Indicá el valor del recibo.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await createBill(baseUrl, {
        kind,
        amountCOP,
        expenseMonth: month,
        vendor: vendor.trim() || undefined,
        dueDate: dueDate || undefined,
        paymentMethod,
        paymentStatus: paidNow ? 'PAID' : 'PENDING',
        notes: notes.trim() || undefined,
        receiptImageDataUrl: receipt?.trim() || undefined,
      })
      setAmount('')
      setVendor('')
      setDueDate('')
      setNotes('')
      setReceipt(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el recibo')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="operator-bills page-pane">
      <header className="operator-bills__head">
        <div>
          <h1 className="page-title">Recibos y pagos</h1>
          <p className="muted">
            Registrá el recibo, marcá si ya se pagó y adjuntá la foto. Los pagos
            entran al cálculo de Finanzas.
          </p>
        </div>
        <div className="operator-bills__kpis">
          <article>
            <span>Pendiente</span>
            <strong>{formatCOP(pendingCOP)}</strong>
          </article>
          <article>
            <span>Pagado</span>
            <strong>{formatCOP(paidCOP)}</strong>
          </article>
        </div>
      </header>

      <section className="operator-bills__form" aria-label="Registrar recibo">
        <h2>Nuevo recibo</h2>
        <div className="operator-bills__grid">
          <label className="field-stack">
            <span>Mes</span>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
          <label className="field-stack">
            <span>Tipo</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as BillKind)}>
              {(Object.keys(KIND_LABEL) as BillKind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-stack">
            <span>Proveedor o empresa</span>
            <input
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="EPM, Acueducto, arrendador…"
            />
          </label>
          <label className="field-stack">
            <span>Valor (COP)</span>
            <input
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
          </label>
          <label className="field-stack">
            <span>Vence</span>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
          <label className="field-stack">
            <span>Medio de pago</span>
            <select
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
        </div>
        <label className="operator-bills__check">
          <input
            type="checkbox"
            checked={paidNow}
            onChange={(e) => setPaidNow(e.target.checked)}
          />
          Ya está pagado
        </label>
        <label className="field-stack">
          <span>Notas</span>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Número de factura, periodo…"
          />
        </label>
        <PurchaseReceiptCapture receiptDataUrl={receipt} onReceiptChange={setReceipt} />
        <button
          type="button"
          className="btn-primary"
          disabled={saving}
          onClick={() => void submit()}
        >
          {saving ? 'Guardando…' : 'Guardar recibo'}
        </button>
      </section>

      <section className="operator-bills__list" aria-label="Recibos del mes">
        <div className="operator-bills__list-head">
          <h2>Recibos de {month}</h2>
          <label className="field-stack">
            <span>Estado</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as '' | 'PENDING' | 'PAID')}
            >
              <option value="">Todos</option>
              <option value="PENDING">Pendientes</option>
              <option value="PAID">Pagados</option>
            </select>
          </label>
        </div>
        {pendingCount > 0 ? (
          <p className="banner-warn" role="status">
            Hay {pendingCount} recibo{pendingCount === 1 ? '' : 's'} pendiente
            {pendingCount === 1 ? '' : 's'} de pago.
          </p>
        ) : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        {loading ? <p className="muted">Cargando recibos…</p> : null}
        {!loading && rows.length === 0 ? (
          <p className="muted">Todavía no hay recibos en este mes.</p>
        ) : null}
        <div className="data-table-wrap">
          <table className="data-table data-table-striped">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Proveedor</th>
                <th className="num">Valor</th>
                <th>Vence</th>
                <th>Estado</th>
                <th>Pago</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{KIND_LABEL[row.kind]}</td>
                  <td>{row.vendor || '—'}</td>
                  <td className="num mono">{formatCOP(row.amountCOP)}</td>
                  <td>{row.dueDate || '—'}</td>
                  <td>{row.paymentStatus === 'PAID' ? 'Pagado' : 'Pendiente'}</td>
                  <td>{row.paymentMethod || '—'}</td>
                  <td className="operator-bills__actions">
                    {row.paymentStatus === 'PENDING' ? (
                      <button
                        type="button"
                        className="btn-secondary btn-compact"
                        onClick={() =>
                          void payBill(baseUrl, row.id, paymentMethod).then(load)
                        }
                      >
                        Marcar pagado
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn-secondary btn-compact"
                      onClick={() => {
                        if (window.confirm('¿Eliminar este recibo?')) {
                          void deleteBill(baseUrl, row.id).then(load)
                        }
                      }}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
