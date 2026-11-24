import { useLayoutEffect, useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { getApiBase } from '../../api'
import { isNarinoPath, NARINO_SHOP_SLUG, narinoShopPath } from '../narinoSlug'
import App from '@narino/App'
import { CartProvider } from '@narino/context/CartContext'
import '@narino/styles.css'

type NarinoBridge = {
  slug: string
  apiBase: string
}

declare global {
  interface Window {
    __NARINO_VOS__?: NarinoBridge
  }
}

function publishBridge() {
  window.__NARINO_VOS__ = {
    slug: NARINO_SHOP_SLUG,
    apiBase: getApiBase(),
  }
  document.documentElement.classList.add('narino-store')
}

export function NarinoStore() {
  const [booting, setBooting] = useState(() => !isNarinoPath())
  if (isNarinoPath()) publishBridge()

  useLayoutEffect(() => {
    if (!isNarinoPath()) {
      const hash = window.location.hash.replace(/^#/, '')
      const marker = narinoShopPath()
      const rest = hash.startsWith(marker) ? hash.slice(marker.length) : ''
      window.location.replace(`${marker}${rest}`)
      return
    }
    publishBridge()
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    const previousIcon = icon?.getAttribute('href') ?? ''
    if (icon) icon.href = '/narino-favicon.svg'
    const previousTitle = document.title
    if (!document.title.toLowerCase().includes('nariño')) {
      document.title = 'Café mi Nariño Bonito'
    }
    setBooting(false)
    return () => {
      document.documentElement.classList.remove('narino-store')
      if (icon && previousIcon) icon.href = previousIcon
      document.title = previousTitle
    }
  }, [])

  if (booting || !isNarinoPath()) return null

  return (
    <BrowserRouter basename={narinoShopPath()}>
      <CartProvider>
        <App />
      </CartProvider>
    </BrowserRouter>
  )
}
