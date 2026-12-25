import '../platform-admin.css'

type Props = {
  onReturn: () => void
  /** Variante más compacta para header móvil */
  compact?: boolean
}

export function PlatformPanelIcon({
  className = 'platform-admin-return__glyph',
}: {
  className?: string
}) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.4" y="3.4" width="7.4" height="7.4" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.55" />
      <rect x="13.2" y="3.4" width="7.4" height="7.4" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.55" />
      <rect x="3.4" y="13.2" width="7.4" height="7.4" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.55" />
      <rect x="13.2" y="13.2" width="7.4" height="7.4" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.55" />
    </svg>
  )
}

/** Control sutil para volver al menú de plataforma (integrado en el header). */
export function PlatformAdminBar({ onReturn, compact = false }: Props) {
  return (
    <button
      type="button"
      className={`platform-admin-return${compact ? ' platform-admin-return--compact' : ''}`}
      onClick={onReturn}
      title="Volver al menú principal de plataforma"
      aria-label="Volver al menú principal de plataforma"
    >
      <span className="platform-admin-return__mark" aria-hidden>
        <PlatformPanelIcon />
      </span>
      <span className="platform-admin-return__label">
        {compact ? 'Panel' : 'Menú plataforma'}
      </span>
    </button>
  )
}
