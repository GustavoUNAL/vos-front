import { useEffect, useState, type FormEvent } from 'react'
import {
  createPersonalMoney,
  deletePersonalMoney,
  fetchPersonalMoney,
  type PersonalMoneyKind,
  type PersonalMoneyList,
} from '../api'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { ViewBootSplash } from './DataLoadingSplash'
import './PersonalModule.css'

function formatCOP(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function PersonalMoneyView({ baseUrl }: { baseUrl: string }) {
  const [data, setData] = useState<PersonalMoneyList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [kind, setKind] = useState<PersonalMoneyKind>('EXPENSE')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('comida')
  const [note, setNote] = useState('')
  const [occurredOn, setOccurredOn] = useState(today)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      setData(await fetchPersonalMoney(baseUrl))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los gastos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [baseUrl])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const amountCOP = Number(String(amount).replace(/[^\d.]/g, ''))
    if (!Number.isFinite(amountCOP) || amountCOP <= 0) {
      setError('Indicá un monto válido.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await createPersonalMoney(baseUrl, {
        kind,
        amountCOP,
        category: category.trim() || 'general',
        note: note.trim() || undefined,
        occurredOn,
      })
      setAmount('')
      setNote('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  if (loading && !data) {
    return <ViewBootSplash ready={false} label="Cargando tus gastos…" />
  }

  return (
    <div className="personal-module">
      <header className="personal-module__hero">
        <p className="personal-module__kicker">06 · Gastos</p>
        <h1 className="personal-module__title">Gastos</h1>
        <p className="personal-module__lead">
          Tu dinero personal: ingresos, gastos y lo que queda. Solo vos lo ves.
        </p>
      </header>

      {data ? (
        <div className="personal-module__kpis">
          <div className="personal-module__kpi">
            <strong>{formatCOP(data.summary.incomeCOP)}</strong>
            <span>Ingresos</span>
          </div>
          <div className="personal-module__kpi">
            <strong>{formatCOP(data.summary.expenseCOP)}</strong>
            <span>Gastos</span>
          </div>
          <div className="personal-module__kpi">
            <strong>{formatCOP(data.summary.balanceCOP)}</strong>
            <span>Balance</span>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="vos-alert vos-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <form className="personal-module__form" onSubmit={handleSubmit}>
        <div className="personal-module__row">
          <Label>
            <span>Tipo</span>
            <select
              className="personal-module__select"
              value={kind}
              onChange={(e) => setKind(e.target.value as PersonalMoneyKind)}
            >
              <option value="EXPENSE">Gasto</option>
              <option value="INCOME">Ingreso</option>
            </select>
          </Label>
          <Label>
            <span>Monto COP</span>
            <Input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="25000"
              required
            />
          </Label>
        </div>
        <div className="personal-module__row">
          <Label>
            <span>Categoría</span>
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="comida, transporte, casa"
            />
          </Label>
          <Label>
            <span>Fecha</span>
            <Input
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              required
            />
          </Label>
        </div>
        <Label>
          <span>Nota</span>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Qué fue"
          />
        </Label>
        <div className="personal-module__actions">
          <Button type="submit" disabled={saving}>
            {saving ? 'Guardando…' : 'Registrar'}
          </Button>
        </div>
      </form>

      {!data?.entries.length ? (
        <p className="muted">Todavía no hay movimientos.</p>
      ) : (
        <ul className="personal-module__list">
          {data.entries.map((entry) => (
            <li key={entry.id} className="personal-module__card">
              <div className="personal-module__card-top">
                <div>
                  <h3>
                    {entry.kind === 'EXPENSE' ? 'Gasto' : 'Ingreso'} ·{' '}
                    {formatCOP(entry.amountCOP)}
                  </h3>
                  <p className="personal-module__meta">
                    {entry.occurredOn} · {entry.category}
                    {entry.note ? ` · ${entry.note}` : ''}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    void deletePersonalMoney(baseUrl, entry.id)
                      .then(() => load())
                      .catch((err) =>
                        setError(err instanceof Error ? err.message : 'No se pudo borrar'),
                      )
                  }}
                >
                  Borrar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
