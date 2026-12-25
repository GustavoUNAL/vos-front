import { type CSSProperties, useEffect } from 'react'
import { buildLauncherApps } from '../lib/appLauncher'
import { namedCopy } from '../lib/userIdentity'
import { prefetchLauncherView } from '../lib/modulePrefetch'
import { AppLauncherIcon, LAUNCHER_GROUP_CLASS } from './AppLauncherIcon'

export function AppMenuOverlay({
  open,
  onClose,
  onOpenApp,
  user = null,
  canViewFinance = false,
  canViewTasks = false,
  baseUrl,
}: {
  open: boolean
  onClose: () => void
  onOpenApp: (view: string) => void
  user?: import('../api').AuthUser | null
  canViewFinance?: boolean
  canViewTasks?: boolean
  baseUrl?: string
}) {
  const apps = buildLauncherApps({ user, canViewFinance, canViewTasks })

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="odoo-app-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de aplicaciones"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="odoo-app-menu__panel">
        <header className="odoo-app-menu__head">
          <h2 className="odoo-app-menu__title">
            {namedCopy(user?.name, 'Sus aplicaciones, {name}', 'Aplicaciones')}
          </h2>
          <button
            type="button"
            className="odoo-app-menu__close btn-secondary btn-compact"
            onClick={onClose}
            aria-label="Cerrar menú"
          >
            Cerrar
          </button>
        </header>
        <ul className="odoo-app-menu__grid">
          {apps.map((app, index) => (
            <li
              key={app.view}
              className="odoo-app-menu__cell"
              style={{ '--launcher-i': index } as CSSProperties}
            >
              <button
                type="button"
                className={`odoo-app-tile ${LAUNCHER_GROUP_CLASS[app.group]}`}
                onPointerEnter={() => {
                  if (baseUrl) prefetchLauncherView(baseUrl, app.view)
                }}
                onFocus={() => {
                  if (baseUrl) prefetchLauncherView(baseUrl, app.view)
                }}
                onClick={() => {
                  onOpenApp(app.view)
                  onClose()
                }}
              >
                <span className="odoo-app-tile__icon" aria-hidden>
                  <AppLauncherIcon view={app.view} />
                </span>
                <span className="odoo-app-tile__label">{app.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
