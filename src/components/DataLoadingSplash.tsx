import { useInitialViewLoad } from '../hooks/useViewBootSplash'
import { VosMark } from './VosMark'

type Props = {
  visible: boolean
  progress: number
  label?: string
}

/** Splash de arranque: se muestra hasta que `ready` sea true (primera carga de la vista). */
export function ViewBootSplash({
  ready,
  label = 'Abriendo el módulo…',
}: {
  ready: boolean
  label?: string
}) {
  const { visible, progress } = useInitialViewLoad(ready)
  return <DataLoadingSplash visible={visible} progress={progress} label={label} />
}

export function DataLoadingSplash({
  visible,
  label = 'Abriendo el módulo…',
}: Props) {
  if (!visible) return null

  return (
    <div
      className="data-loading-splash"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="data-loading-splash__card data-loading-splash__card--slim data-loading-splash__card--brand-only">
        <VosMark />
        <p className="data-loading-splash__label">{label}</p>
      </div>
    </div>
  )
}
