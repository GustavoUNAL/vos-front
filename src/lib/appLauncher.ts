import { PLATFORM_MODE, SALES_FLOOR_ONLY } from '../appScope'
import type { AuthUser } from '../api'
import type { LauncherIconView } from '../components/AppLauncherIcon'
import type { NavGroupId } from '../navTypes'
import { activeBusinessType, canAccessView, canViewFinance, canViewProjects, canViewTasks, companyToolLabel, hasBookingModule, isBookingLedCompany } from './permissions'

export type LauncherApp = {
  view: LauncherIconView
  label: string
  group: NavGroupId
}

export function buildLauncherApps(options?: {
  user?: AuthUser | null
  canViewTasks?: boolean
  canViewFinance?: boolean
}): LauncherApp[] {
  if (SALES_FLOOR_ONLY) {
    return [
      { view: 'products', label: 'Productos', group: 'catalog' },
      { view: 'sales', label: 'Ventas', group: 'sales' },
    ]
  }

  if (PLATFORM_MODE) {
    const user = options?.user ?? null
    if (isBookingLedCompany(user)) {
      const apps: LauncherApp[] = [
        { view: 'booking', label: 'Agenda', group: 'booking' },
        { view: 'settings', label: 'Enlace público', group: 'booking' },
        { view: 'customers', label: 'Clientes', group: 'booking' },
        { view: 'services', label: 'Servicios', group: 'booking' },
        { view: 'cash-close', label: 'Cierre del día', group: 'sales' },
      ]
      if (options?.canViewFinance ?? canViewFinance(user)) {
        apps.push({ view: 'analytics', label: 'Finanzas', group: 'finance' })
      }
      return apps.filter((app) => canAccessView(user, app.view))
    }
    if (activeBusinessType(user) === 'personal' || user?.companyId === 'seed-main') {
      const apps: LauncherApp[] = [
        { view: 'aura', label: 'Aura', group: 'aura' },
        { view: 'notes', label: 'Notas', group: 'notes' },
        { view: 'tasks', label: 'Pendientes', group: 'tasks' },
        { view: 'booking', label: 'Agenda', group: 'booking' },
        { view: 'projects', label: 'Proyectos', group: 'projects' },
        { view: 'gastos', label: 'Gastos', group: 'finance' },
        { view: 'relations', label: 'Relaciones', group: 'relations' },
        { view: 'time', label: 'Tiempo', group: 'time' },
      ]
      return apps
        .filter((app) => canAccessView(user, app.view))
        .map((app) => ({
          ...app,
          label: companyToolLabel(user, app.view, app.label),
        }))
    }
    const apps: LauncherApp[] = [
      { view: 'products', label: 'Catálogo', group: 'catalog' },
      { view: 'recipes', label: 'Recetas', group: 'stock' },
      { view: 'inventory', label: 'Stock', group: 'stock' },
      { view: 'sales', label: 'Ventas', group: 'sales' },
      { view: 'pos', label: 'Punto de venta', group: 'sales' },
      { view: 'shop', label: 'Tienda', group: 'sales' },
      { view: 'cash-close', label: 'Cierre del día', group: 'sales' },
      { view: 'purchases', label: 'Compras', group: 'purchases' },
      { view: 'gastos', label: 'Recibos', group: 'finance' },
      { view: 'staff', label: 'Personal', group: 'staff' },
    ]
    if (options?.canViewTasks ?? canViewTasks(user)) {
      apps.push({ view: 'tasks', label: 'Tareas', group: 'tasks' })
    }
    if (canViewProjects(user)) {
      apps.push({ view: 'projects', label: 'Proyectos', group: 'projects' })
    }
    if (hasBookingModule(user)) {
      apps.push({ view: 'booking', label: 'Agenda de citas', group: 'booking' })
    }
    if (options?.canViewFinance ?? canViewFinance(user)) {
      apps.push({ view: 'analytics', label: 'Finanzas', group: 'finance' })
      apps.push({ view: 'metas', label: 'Plan financiero', group: 'finance' })
    }
    if (user) {
      return apps
        .filter((app) => canAccessView(user, app.view))
        .map((app) => ({ ...app, label: companyToolLabel(user, app.view, app.label) }))
    }
    return apps
  }

  return [
    { view: 'products', label: 'Productos', group: 'catalog' },
    { view: 'recipes', label: 'Recetas', group: 'stock' },
    { view: 'inventory', label: 'Inventario', group: 'stock' },
    { view: 'purchases', label: 'Compras', group: 'stock' },
    { view: 'sales', label: 'Ventas', group: 'sales' },
    { view: 'pos', label: 'Punto de venta', group: 'sales' },
    { view: 'costs', label: 'Costos', group: 'finance' },
    { view: 'gastos', label: 'Gastos', group: 'finance' },
    { view: 'explorer', label: 'Base de datos', group: 'data' },
  ]
}
