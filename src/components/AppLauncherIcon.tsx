import type { ReactNode } from 'react'
import type { NavGroupId } from '../navTypes'

export type LauncherIconView =
  | 'products'
  | 'recipes'
  | 'inventory'
  | 'sales'
  | 'pos'
  | 'shop'
  | 'cash-close'
  | 'purchases'
  | 'tasks'
  | 'projects'
  | 'staff'
  | 'analytics'
  | 'metas'
  | 'costs'
  | 'gastos'
  | 'explorer'
  | 'home'
  | 'booking'
  | 'settings'
  | 'customers'
  | 'services'
  | 'aura'
  | 'notes'
  | 'relations'
  | 'time'

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.55,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function Glyph({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      {children}
    </svg>
  )
}

export function AppLauncherIcon({
  view,
  className = 'app-launcher-tile__glyph',
}: {
  view: LauncherIconView
  className?: string
}) {
  const c = className
  switch (view) {
    case 'home':
      return (
        <Glyph className={c}>
          <path
            d="M4.2 10.6 12 4.2l7.8 6.4V19.4A1.4 1.4 0 0 1 18.4 20.8h-4.2v-5.4H9.8v5.4H5.6A1.4 1.4 0 0 1 4.2 19.4v-8.8Z"
            fill="currentColor"
            fillOpacity="0.16"
            {...stroke}
          />
        </Glyph>
      )
    case 'products':
      return (
        <Glyph className={c}>
          <path
            d="M7.2 9.2h7.4c.4 2.8-.2 5.6-1.8 7.2H9c-1.6-1.6-2.2-4.4-1.8-7.2Z"
            fill="currentColor"
            fillOpacity="0.16"
            {...stroke}
          />
          <path d="M14.6 10.4h1.7a2.1 2.1 0 0 1 0 4.2h-1.3" {...stroke} />
          <path d="M8.4 18.6h6.2" {...stroke} />
          <path d="M9.4 6.2c.3-.8.3-1.5 0-2.2M12 6.4c.3-.8.3-1.6 0-2.4" {...stroke} />
        </Glyph>
      )
    case 'recipes':
      return (
        <Glyph className={c}>
          <path
            d="M5.2 5.4A1.6 1.6 0 0 1 6.8 3.8h10.4A1.6 1.6 0 0 1 18.8 5.4v13.2A1.6 1.6 0 0 1 17.2 20.2H6.8A1.6 1.6 0 0 1 5.2 18.6V5.4Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M8.4 8.2h7.2M8.4 11.4h5.4" {...stroke} />
          <path
            d="M9.2 16.6c.8-1.5 1.8-2.2 2.8-2.2s2 .7 2.8 2.2"
            {...stroke}
          />
        </Glyph>
      )
    case 'inventory':
      return (
        <Glyph className={c}>
          <path
            d="M12 3.4 20.2 8v8L12 20.6 3.8 16V8L12 3.4Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M12 12.1 20.2 8M12 12.1 3.8 8M12 12.1v8.5" {...stroke} />
        </Glyph>
      )
    case 'sales':
      return (
        <Glyph className={c}>
          <path
            d="M7.2 8.4h12.2l-1.3 8.1H8.6L7.2 8.4Z"
            fill="currentColor"
            fillOpacity="0.16"
            {...stroke}
          />
          <path d="M7.2 8.4 6.1 4.2H3.4" {...stroke} />
          <circle cx="9.4" cy="19.2" r="1.25" fill="currentColor" />
          <circle cx="16.8" cy="19.2" r="1.25" fill="currentColor" />
        </Glyph>
      )
    case 'pos':
      return (
        <Glyph className={c}>
          <rect
            x="3.4"
            y="3.8"
            width="17.2"
            height="12.4"
            rx="2"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M7 8h4.2M7 11.2h10" {...stroke} />
          <path d="M8.2 19.4h7.6M12 16.2v3.2" {...stroke} />
        </Glyph>
      )
    case 'shop':
      return (
        <Glyph className={c}>
          <path
            d="M4.4 9.2h15.2l-1.1 9.4H5.5L4.4 9.2Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M6.2 9.2 7.4 4.8h9.2l1.2 4.4" {...stroke} />
          <path d="M9.2 13.2v4.2M14.8 13.2v4.2" {...stroke} />
        </Glyph>
      )
    case 'cash-close':
      return (
        <Glyph className={c}>
          <rect
            x="3.4"
            y="7.2"
            width="17.2"
            height="11.4"
            rx="2"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M8.2 7.2V5.6A1.8 1.8 0 0 1 10 3.8h4a1.8 1.8 0 0 1 1.8 1.8v1.6" {...stroke} />
          <circle cx="12" cy="12.8" r="2.15" {...stroke} />
        </Glyph>
      )
    case 'purchases':
      return (
        <Glyph className={c}>
          <path
            d="M6.2 8.6h11.6l-.9 10.2H7.1L6.2 8.6Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M9 8.6V7.1A3 3 0 0 1 12 4.1a3 3 0 0 1 3 3v1.5" {...stroke} />
        </Glyph>
      )
    case 'tasks':
      return (
        <Glyph className={c}>
          <rect
            x="4.2"
            y="3.8"
            width="15.6"
            height="16.4"
            rx="2.2"
            fill="currentColor"
            fillOpacity="0.12"
            {...stroke}
          />
          <path d="m7.4 8.4 1.2 1.2 2.2-2.4M12.2 8.6h4.2" {...stroke} />
          <path d="m7.4 13.2 1.2 1.2 2.2-2.4M12.2 13.4h4.2" {...stroke} />
          <path d="M7.6 17.6h8.6" {...stroke} />
        </Glyph>
      )
    case 'projects':
      return (
        <Glyph className={c}>
          <path
            d="M4.2 8.2h15.6v10.2H4.2V8.2Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M8.2 8.2 9.4 4.8h5.2l1.2 3.4" {...stroke} />
          <path d="M8 12.4h8M8 15.6h5.2" {...stroke} />
        </Glyph>
      )
    case 'staff':
      return (
        <Glyph className={c}>
          <circle cx="12" cy="8.1" r="3.15" fill="currentColor" fillOpacity="0.16" {...stroke} />
          <path
            d="M5.4 19.4c.4-3.1 3.1-4.8 6.6-4.8s6.2 1.7 6.6 4.8"
            fill="currentColor"
            fillOpacity="0.12"
            {...stroke}
          />
        </Glyph>
      )
    case 'analytics':
      return (
        <Glyph className={c}>
          <path d="M4.2 18.6h15.6" {...stroke} />
          <path d="M7.2 18.6V11" {...stroke} />
          <path d="M12 18.6V7.4" {...stroke} />
          <path d="M16.8 18.6v-5.4" {...stroke} />
          <path
            d="M6.2 10.2 12 6.2l4.8 3.4"
            fill="currentColor"
            fillOpacity="0.12"
            {...stroke}
          />
        </Glyph>
      )
    case 'metas':
      return (
        <Glyph className={c}>
          <circle cx="12" cy="12" r="7.4" fill="currentColor" fillOpacity="0.1" {...stroke} />
          <circle cx="12" cy="12" r="4.1" {...stroke} />
          <circle cx="12" cy="12" r="1.35" fill="currentColor" />
        </Glyph>
      )
    case 'costs':
      return (
        <Glyph className={c}>
          <rect
            x="4.2"
            y="5.2"
            width="15.6"
            height="13.6"
            rx="2"
            fill="currentColor"
            fillOpacity="0.12"
            {...stroke}
          />
          <path d="M8 9.4h8M8 12.4h5.4M8 15.4h6.6" {...stroke} />
        </Glyph>
      )
    case 'gastos':
      return (
        <Glyph className={c}>
          <path
            d="M7.2 3.8h9.6v16.4l-1.6-1.1-1.6 1.1-1.6-1.1-1.6 1.1-1.6-1.1-1.6 1.1V3.8Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M9.4 8.2h5.2M9.4 11.4h5.2M9.4 14.6h3.4" {...stroke} />
        </Glyph>
      )
    case 'explorer':
      return (
        <Glyph className={c}>
          <ellipse cx="12" cy="6.4" rx="6.6" ry="2.6" fill="currentColor" fillOpacity="0.14" {...stroke} />
          <path d="M5.4 6.4v4.6c0 1.5 3 2.7 6.6 2.7s6.6-1.2 6.6-2.7V6.4" {...stroke} />
          <path d="M5.4 11v4.6c0 1.5 3 2.7 6.6 2.7s6.6-1.2 6.6-2.7V11" {...stroke} />
        </Glyph>
      )
    case 'booking':
      return (
        <Glyph className={c}>
          <rect
            x="4.2"
            y="5.4"
            width="15.6"
            height="14.2"
            rx="2"
            fill="currentColor"
            fillOpacity="0.12"
            {...stroke}
          />
          <path d="M8 3.8v3.2M16 3.8v3.2M4.2 9.4h15.6" {...stroke} />
          <rect x="8" y="12.2" width="3.2" height="3.2" rx="0.6" fill="currentColor" fillOpacity="0.2" {...stroke} />
        </Glyph>
      )
    case 'settings':
      return (
        <Glyph className={c}>
          <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.16" {...stroke} />
          <path
            d="M12 3.8v2.1M12 18.1v2.1M4.9 7.1l1.8 1.1M17.3 15.8l1.8 1.1M4.9 16.9l1.8-1.1M17.3 8.2l1.8-1.1"
            {...stroke}
          />
        </Glyph>
      )
    case 'customers':
      return (
        <Glyph className={c}>
          <circle cx="12" cy="8.2" r="3" fill="currentColor" fillOpacity="0.16" {...stroke} />
          <path d="M5.6 19.2c.7-3 3-4.7 6.4-4.7s5.7 1.7 6.4 4.7" {...stroke} />
        </Glyph>
      )
    case 'services':
      return (
        <Glyph className={c}>
          <path d="M7 6.2h10M7 10.4h10M7 14.6h6" {...stroke} />
          <circle cx="17.2" cy="17.2" r="2.4" fill="currentColor" fillOpacity="0.16" {...stroke} />
        </Glyph>
      )
    case 'aura':
      return (
        <svg className={c} viewBox="0 0 64 64" fill="none" aria-hidden>
          <rect x="16" y="22" width="32" height="26" rx="8" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="26" cy="34" r="4" fill="currentColor" />
          <circle cx="38" cy="34" r="4" fill="currentColor" />
          <path d="M28 42h8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M32 12v10M22 16h20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="10" r="3" fill="currentColor" />
        </svg>
      )
    case 'notes':
      return (
        <Glyph className={c}>
          <path
            d="M6.2 3.8h8.8L18.6 7.4v12.8H6.2V3.8Z"
            fill="currentColor"
            fillOpacity="0.14"
            {...stroke}
          />
          <path d="M15 3.8v3.6h3.6" {...stroke} />
          <path d="M8.6 11.2h7M8.6 14.4h7M8.6 17.6h4.4" {...stroke} />
        </Glyph>
      )
    case 'relations':
      return (
        <Glyph className={c}>
          <circle cx="9" cy="8.6" r="2.5" fill="currentColor" fillOpacity="0.16" {...stroke} />
          <circle cx="16" cy="9.2" r="2.1" {...stroke} />
          <path d="M4.8 18.6c.7-2.7 2.6-4.2 5.2-4.2 2.7 0 4.6 1.5 5.2 4.2" {...stroke} />
          <path d="M14.4 14.8c1.6.2 2.9 1.3 3.4 3.3" {...stroke} />
        </Glyph>
      )
    case 'time':
      return (
        <Glyph className={c}>
          <circle cx="12" cy="13" r="7" fill="currentColor" fillOpacity="0.12" {...stroke} />
          <path d="M12 9.4V13l2.5 1.7" {...stroke} />
          <path d="M9.2 3.8h5.6" {...stroke} />
        </Glyph>
      )
    default:
      return null
  }
}

export const LAUNCHER_GROUP_CLASS: Record<NavGroupId, string> = {
  catalog: 'app-launcher-tile--catalog',
  stock: 'app-launcher-tile--stock',
  purchases: 'app-launcher-tile--purchases',
  sales: 'app-launcher-tile--sales',
  tasks: 'app-launcher-tile--tasks',
  projects: 'app-launcher-tile--projects',
  staff: 'app-launcher-tile--staff',
  finance: 'app-launcher-tile--finance',
  data: 'app-launcher-tile--data',
  booking: 'app-launcher-tile--booking',
  aura: 'app-launcher-tile--aura',
  notes: 'app-launcher-tile--notes',
  relations: 'app-launcher-tile--relations',
  time: 'app-launcher-tile--time',
}
