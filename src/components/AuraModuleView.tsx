import { AuraChatWidget } from './AuraChatWidget'
import './AuraModuleView.css'

type Props = {
  baseUrl: string
}

/** Módulo a pantalla completa de Aura (además del flotante). */
export function AuraModuleView({ baseUrl }: Props) {
  return (
    <div className="aura-module">
      <header className="aura-module__hero">
        <p className="aura-module__kicker">01 · Aura</p>
        <h1 className="aura-module__title">Aura</h1>
        <p className="aura-module__lead">
          Tu agente. En silencio hasta que vos hables. También podés llamar.
        </p>
      </header>
      <AuraChatWidget
        baseUrl={baseUrl}
        open
        onOpenChange={() => undefined}
        embedded
        hideFab
      />
    </div>
  )
}
