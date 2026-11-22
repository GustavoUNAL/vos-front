import { Capacitor } from '@capacitor/core'

/** Barra de estado y splash solo dentro de la app iOS. En el navegador no hace nada. */
export function startNativeShell(): void {
  if (!Capacitor.isNativePlatform()) return

  void import('@capacitor/status-bar')
    .then(async ({ StatusBar, Style }) => {
      const dark = document.documentElement.dataset.theme !== 'light'
      await StatusBar.setOverlaysWebView({ overlay: true })
      await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light })
      await StatusBar.setBackgroundColor({ color: dark ? '#0e1014' : '#f4f5f7' })
    })
    .catch(() => undefined)

  void import('@capacitor/splash-screen')
    .then(({ SplashScreen }) => SplashScreen.hide())
    .catch(() => undefined)
}
