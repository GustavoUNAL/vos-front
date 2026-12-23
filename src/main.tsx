import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { NavigationProvider } from './NavigationContext'
import './index.css'
import './styles/vos-ui.css'
import './styles/entity-actions.css'
import './styles/mobile-views.css'
import './styles/desktop-header.css'
import './styles/desktop-views.css'
import './styles/landing-mobile.css'
import App from './App.tsx'
import { PublicShopApp } from './shop/PublicShopApp'
import { isPublicShopRoute } from './shop/shopApi'
import { PUBLIC_SHOP_ENABLED } from './shop/publicShopEnabled'
import { PublicShopDisabled } from './shop/PublicShopDisabled'
import { isNarinoPublicRoute } from './shop/narinoSlug'
import { PublicBookingApp } from './booking/PublicBookingApp'
import { isPublicBookingRoute } from './booking/bookingApi'
import { Capacitor } from '@capacitor/core'
import { startNativeShell } from './lib/nativeShell'
import { consumeNativeHandoff } from './lib/nativeHandoff'

const NarinoStore = lazy(() =>
  import('./shop/narino/NarinoStore').then((mod) => ({ default: mod.NarinoStore })),
)

/**
 * Google Identity Services trata 127.0.0.1 y localhost como orígenes distintos.
 * El cliente OAuth de VOS autoriza localhost → unificar para evitar origin_mismatch.
 */
if (
  typeof window !== 'undefined' &&
  window.location.hostname === '127.0.0.1' &&
  !Capacitor.isNativePlatform()
) {
  const next = new URL(window.location.href)
  next.hostname = 'localhost'
  window.location.replace(next.toString())
}

/** Sesión inyectada desde VOS IA iOS nativo (antes de montar React). */
consumeNativeHandoff()

function RootApp() {
  if (isPublicShopRoute() || isNarinoPublicRoute()) {
    if (!PUBLIC_SHOP_ENABLED) {
      return <PublicShopDisabled />
    }
    if (isNarinoPublicRoute()) {
      return (
        <Suspense fallback={null}>
          <NarinoStore />
        </Suspense>
      )
    }
    return <PublicShopApp />
  }
  if (isPublicBookingRoute()) {
    return <PublicBookingApp />
  }
  return (
    <NavigationProvider>
      <App />
    </NavigationProvider>
  )
}

startNativeShell()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootApp />
  </StrictMode>,
)

if ('serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
