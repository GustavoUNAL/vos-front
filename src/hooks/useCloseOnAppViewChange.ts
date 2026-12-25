import { useEffect } from 'react'

export const APP_VIEW_CHANGE_EVENT = 'vos:app-view'

export function useCloseOnAppViewChange(onClose: () => void) {
  useEffect(() => {
    const handler = () => onClose()
    window.addEventListener(APP_VIEW_CHANGE_EVENT, handler)
    return () => window.removeEventListener(APP_VIEW_CHANGE_EVENT, handler)
  }, [onClose])
}
