import { AppLauncherIcon, type LauncherIconView } from '../AppLauncherIcon'

export type MobileModuleIconId =
  | 'home'
  | 'menu'
  | 'products'
  | 'recipes'
  | 'inventory'
  | 'sales'
  | 'cash-close'
  | 'pos'
  | 'shop'
  | 'purchases'
  | 'staff'
  | 'analytics'
  | 'tasks'
  | 'projects'
  | 'costs'
  | 'gastos'
  | 'explorer'
  | 'assistant'
  | 'booking'

const VIEW_BY_ID: Partial<Record<MobileModuleIconId, LauncherIconView>> = {
  home: 'home',
  menu: 'home',
  products: 'products',
  recipes: 'recipes',
  inventory: 'inventory',
  sales: 'sales',
  'cash-close': 'cash-close',
  pos: 'pos',
  shop: 'shop',
  purchases: 'purchases',
  staff: 'staff',
  analytics: 'analytics',
  tasks: 'tasks',
  projects: 'projects',
  costs: 'costs',
  gastos: 'gastos',
  explorer: 'explorer',
  booking: 'booking',
}

export function MobileModuleIcon({
  id,
  className = 'h-[1.35rem] w-[1.35rem]',
}: {
  id: MobileModuleIconId
  className?: string
}) {
  if (id === 'assistant') {
    return <AppLauncherIcon view="aura" className={className} />
  }
  const view = VIEW_BY_ID[id]
  if (!view) return null
  return <AppLauncherIcon view={view} className={className} />
}
