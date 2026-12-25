import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  Wallet,
  X,
} from 'lucide-react'
import { fetchOperationsDay, type OperationsDay } from '../api'
import { formatCOP } from '../lib/money'
import { VosMark } from './VosMark'

const KIND_LABEL: Record<OperationsDay['events'][number]['kind'], string> = {
  sale: 'Venta',
  purchase: 'Compra',
  waste: 'Merma',
  count: 'Conteo',
  adjustment: 'Ajuste',
  shift: 'Turno',
  cash: 'Caja',
}

const PULSE_MODE_KEY = 'vos-ops-pulse-mode'
type PulseMode = 'open' | 'min' | 'closed'

function readPulseMode(): PulseMode {
  try {
    const stored = localStorage.getItem(PULSE_MODE_KEY)
    if (stored === 'min' || stored === 'closed' || stored === 'open') return stored
  } catch {
    /* el navegador puede bloquear el almacenamiento */
  }
  return 'open'
}

function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso))
}

function formatDayLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  if (!year || !month || !day) return dateKey
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(Date.UTC(year, month - 1, day, 17)))
}

function alertTarget(code: string): string | null {
  if (code === 'no-sales') return 'pos'
  if (code === 'missing-count' || code === 'cash-variance') return 'cash-close'
  if (code.startsWith('discount-')) return 'sales'
  if (
    code === 'low-stock' ||
    code === 'negative-stock' ||
    code === 'placeholder-stock'
  ) {
    return 'inventory'
  }
  if (code === 'missing-utilities') return 'gastos'
  return null
}

function alertAction(code: string): string {
  if (code === 'no-sales') return 'Abrir punto de venta'
  if (code === 'missing-count' || code === 'cash-variance') return 'Ir a caja'
  if (code.startsWith('discount-')) return 'Ver ventas'
  if (
    code === 'low-stock' ||
    code === 'negative-stock' ||
    code === 'placeholder-stock'
  ) {
    return 'Ver stock'
  }
  if (code === 'missing-utilities') return 'Cargar gastos'
  return 'Abrir'
}

export function OperationsPulse({
  baseUrl,
  onOpenApp,
  companyName,
}: {
  baseUrl: string
  onOpenApp: (view: string) => void
  companyName?: string | null
}) {
  const [day, setDay] = useState<OperationsDay | null>(null)
  const [hidden, setHidden] = useState(false)
  const [mode, setMode] = useState<PulseMode>(readPulseMode)

  function setPulseMode(next: PulseMode) {
    setMode(next)
    try {
      localStorage.setItem(PULSE_MODE_KEY, next)
    } catch {
      /* seguir en memoria si no se puede guardar */
    }
  }

  useEffect(() => {
    let cancelled = false
    void fetchOperationsDay(baseUrl)
      .then((data) => {
        if (!cancelled) setDay(data)
      })
      .catch(() => {
        if (!cancelled) setHidden(true)
      })
    return () => {
      cancelled = true
    }
  }, [baseUrl])

  if (hidden) return null

  const place = companyName?.trim()
  const title = place ? `Hoy en ${place}` : 'Hoy en el local'

  if (!day) {
    return (
      <section className="ops-pulse ops-pulse--loading" aria-label={title} aria-busy="true">
        <VosMark size="sm" />
        <span>Leyendo el día…</span>
      </section>
    )
  }

  const noticeCount = day.alerts.length
  const eventCount = day.events.length
  const calm = noticeCount === 0 && eventCount === 0
  const meta = calm
    ? `${formatDayLabel(day.date)} · día en calma`
    : eventCount > 0
      ? `${formatDayLabel(day.date)} · ${noticeCount} aviso${noticeCount === 1 ? '' : 's'} · ${eventCount} movimiento${eventCount === 1 ? '' : 's'}`
      : `${formatDayLabel(day.date)} · ${noticeCount} aviso${noticeCount === 1 ? '' : 's'}`

  if (mode === 'closed') {
    return (
      <button
        type="button"
        className="ops-pulse ops-pulse--closed"
        onClick={() => setPulseMode('open')}
      >
        <span className="ops-pulse__closed-copy">
          <span className="ops-pulse__kicker">Hoy</span>
          <span>{title}</span>
        </span>
        <span className="ops-pulse__count">
          {noticeCount > 0 ? `${noticeCount} avisos` : 'Ver el día'}
        </span>
      </button>
    )
  }

  const collapsed = mode === 'min'

  return (
    <section
      className={`ops-pulse${collapsed ? ' ops-pulse--min' : ''}`}
      aria-label={title}
    >
      <div className="ops-pulse__head">
        <div className="ops-pulse__identity">
          <p className="ops-pulse__kicker">Resumen del día</p>
          <h2>{title}</h2>
          <p className="ops-pulse__meta">{meta}</p>
        </div>
        <div className="ops-pulse__actions">
          <button
            type="button"
            className="ops-pulse__icon-btn"
            onClick={() => onOpenApp('cash-close')}
            aria-label="Ver caja"
            title="Ver caja"
          >
            <Wallet className="h-4 w-4" strokeWidth={2} aria-hidden />
          </button>
          <button
            type="button"
            className="ops-pulse__icon-btn"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Mostrar el día' : 'Minimizar'}
            title={collapsed ? 'Mostrar' : 'Minimizar'}
            onClick={() => setPulseMode(collapsed ? 'open' : 'min')}
          >
            {collapsed ? (
              <ChevronDown className="h-4 w-4" strokeWidth={2} aria-hidden />
            ) : (
              <ChevronUp className="h-4 w-4" strokeWidth={2} aria-hidden />
            )}
          </button>
          <button
            type="button"
            className="ops-pulse__icon-btn"
            onClick={() => setPulseMode('closed')}
            aria-label="Cerrar resumen del día"
            title="Cerrar"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>
      {collapsed ? null : calm ? (
        <p className="ops-pulse__calm">
          <CircleCheck className="h-4 w-4" strokeWidth={2} aria-hidden />
          No hay avisos ni movimientos por ahora.
        </p>
      ) : (
        <>
          {day.alerts.length > 0 ? (
            <ul className="ops-pulse__alerts">
              {day.alerts.map((alert) => {
                const target = alertTarget(alert.code)
                const body = (
                  <>
                    <span
                      className={`ops-pulse__alert-icon ops-pulse__alert-icon--${alert.severity}`}
                      aria-hidden
                    >
                      <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </span>
                    <span className="ops-pulse__alert-copy">
                      <strong>{alert.title}</strong>
                      <span>{alert.detail}</span>
                      {target ? (
                        <em>{alertAction(alert.code)}</em>
                      ) : null}
                    </span>
                    {target ? (
                      <ChevronRight className="ops-pulse__alert-go h-4 w-4" strokeWidth={2} aria-hidden />
                    ) : null}
                  </>
                )
                return (
                  <li key={alert.code}>
                    {target ? (
                      <button
                        type="button"
                        className={`ops-pulse__alert ops-pulse__alert--${alert.severity}`}
                        onClick={() => onOpenApp(target)}
                      >
                        {body}
                      </button>
                    ) : (
                      <div className={`ops-pulse__alert ops-pulse__alert--${alert.severity}`}>
                        {body}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : null}
          {day.events.length > 0 ? (
            <ol className="ops-pulse__events">
              {day.events.slice(0, 4).map((event) => (
                <li key={`${event.kind}-${event.at}-${event.title}`}>
                  <span className="ops-pulse__time mono">{formatWhen(event.at)}</span>
                  <span className="ops-pulse__kind">{KIND_LABEL[event.kind]}</span>
                  <span className="ops-pulse__title">
                    {event.title}
                    {event.actor ? ` · ${event.actor}` : ''}
                    {event.detail ? ` · ${event.detail}` : ''}
                  </span>
                  <span className="ops-pulse__amount mono">
                    {event.amountCOP != null ? formatCOP(event.amountCOP) : ''}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
          {day.events.length > 4 ? (
            <button
              type="button"
              className="ops-pulse__more"
              onClick={() => onOpenApp('cash-close')}
            >
              Ver los {day.events.length} movimientos en caja
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}
