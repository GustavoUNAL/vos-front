import { PLATFORM_MODE } from '../appScope'
import { isPersonalLifeCompany } from '../api'
import { BRAND_NAME } from '../lib/brand'
import { displayCompanyName } from '../lib/displayLabels'
import { isBookingLedCompany } from '../lib/permissions'
import { greetUser, namedCopy } from '../lib/userIdentity'
import { buildLauncherApps } from '../lib/appLauncher'
import { AppLauncherIcon, LAUNCHER_GROUP_CLASS } from './AppLauncherIcon'
import { mobileViewClass } from './mobile/mobileView'
import { type CSSProperties, useEffect } from 'react'
import { useSessionUser } from '../hooks/useSessionUser'
import { CompanyJournal } from './CompanyJournal'
import { prefetchLauncherIdle, prefetchLauncherView } from '../lib/modulePrefetch'

export function OdooHomeScreen({
  onOpenApp,
  user = null,
  canViewFinance = false,
  canViewTasks = false,
  companyName,
  baseUrl,
}: {
  onOpenApp: (view: string) => void
  user?: import('../api').AuthUser | null
  canViewFinance?: boolean
  canViewTasks?: boolean
  companyName?: string | null
  baseUrl?: string
}) {
  const sessionUser = useSessionUser()
  const who = user ?? sessionUser
  const personal = isPersonalLifeCompany(who)
  const apps = buildLauncherApps({ user: who, canViewFinance, canViewTasks })
  const hello = greetUser(who?.name)
  const company = displayCompanyName(companyName ?? who?.companyName)

  const appViewsKey = apps.map((app) => app.view).join('|')
  useEffect(() => {
    if (!baseUrl) return
    prefetchLauncherIdle(
      baseUrl,
      appViewsKey
        .split('|')
        .filter((view) =>
          ['products', 'recipes', 'inventory', 'sales', 'pos', 'purchases'].includes(
            view,
          ),
        ),
    )
  }, [baseUrl, appViewsKey])

  return (
    <div className={mobileViewClass('home', 'odoo-home')}>
      <header className="odoo-home__hero">
        <p className="odoo-home__brand muted small">
          {company ? `${BRAND_NAME} · ${company}` : BRAND_NAME}
        </p>
        <h1 className="odoo-home__title">{hello}</h1>
        <p className="odoo-home__lead muted">
          {namedCopy(
            who?.name,
            isBookingLedCompany(who)
              ? '{name}, las reservas llegan por el enlace público. Atienda, marque el servicio como terminado y revíselo en el cierre del día.'
              : personal
                ? '{name}, tu vida privada: gastos, relaciones, proyectos y tiempo.'
                : PLATFORM_MODE
                  ? 'Elige un módulo o atiende lo que pide el día.'
                  : '{name}, este es su espacio de trabajo.',
            isBookingLedCompany(who)
              ? 'Las reservas llegan por el enlace público. Atienda, marque el servicio como terminado y revíselo en el cierre del día.'
              : personal
                ? 'Tu vida privada: gastos, relaciones, proyectos y tiempo.'
                : PLATFORM_MODE
                  ? 'Elige un módulo o atiende lo que pide el día.'
                  : 'Su espacio de trabajo.',
          )}
        </p>
      </header>
      <div className={`odoo-home__workspace${personal ? ' odoo-home__workspace--centered' : ''}`}>
        <section
          className={`odoo-home__modules${personal ? ' odoo-home__modules--sequence' : ''}`}
          aria-label={personal ? 'Secuencia del día' : 'Módulos'}
        >
          <h2 className="odoo-home__section">
            {personal ? 'Secuencia del día' : 'Módulos'}
          </h2>
          {personal ? (
            <p className="odoo-home__sequence-hint muted">
              01 Aura → 02 Notas → 03 Pendientes → 04 Agenda → 05 Proyectos → 06 Gastos → 07 Relaciones → 08 Tiempo
            </p>
          ) : null}
          <ul className="odoo-home__grid">
        {apps.map((app, index) => {
          const step = personal ? String(index + 1).padStart(2, '0') : null
          return (
          <li
            key={app.view}
            className="odoo-home__cell"
            style={{ '--launcher-i': index } as CSSProperties}
          >
            <button
              type="button"
              className={`odoo-app-tile odoo-app-tile--home ${LAUNCHER_GROUP_CLASS[app.group]}`}
              onPointerEnter={() => {
                if (baseUrl) prefetchLauncherView(baseUrl, app.view)
              }}
              onFocus={() => {
                if (baseUrl) prefetchLauncherView(baseUrl, app.view)
              }}
              onClick={() => onOpenApp(app.view)}
            >
              <span className="odoo-app-tile__icon" aria-hidden>
                <AppLauncherIcon view={app.view} />
              </span>
              <span className="odoo-app-tile__label">
                {step ? (
                  <span className="odoo-app-tile__step">{step}</span>
                ) : null}
                {app.label}
              </span>
            </button>
          </li>
          )
        })}
          </ul>
        </section>
        {baseUrl && !personal ? <CompanyJournal baseUrl={baseUrl} /> : null}
      </div>
    </div>
  )
}
